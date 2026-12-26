import { pick, type Engine, type Rng } from '../domain/deal';
import type { Condition, Kind, Level, Options } from '../domain/types';
import { loadSet, type Champion, type SetData, type Trait } from './tftData';

// Dos condiciones con la misma etiqueta se pisan y no salen juntas.
const TOP = 'g:puesto', XP = 'g:nivel', GOLD = 'g:oro', SHOP = 'g:tienda', AUGMENT = 'g:aumento', ITEMS = 'g:objetos', BARE = 'g:sin-objetos';

const RULES: { level: Level; title: string; detail: string; needs?: string[] }[] = [
  { level: 1, title: 'Sin rerolls en la fase 2', detail: 'No actualices la tienda hasta que empiece la 3-1.', needs: [SHOP] },
  { level: 1, title: 'Compra todo el primer turno', detail: 'En la 2-1 gasta todo tu oro en campeones.' },
  { level: 1, title: 'Primer aumento a ciegas', detail: 'Elige el aumento del medio sin cambiar ninguno.', needs: [AUGMENT] },
  { level: 2, title: 'Aumentos sin cambiar', detail: 'No uses ningún reroll de aumentos en toda la partida.', needs: [AUGMENT] },
  { level: 2, title: 'Ahorrador', detail: 'Llega a 50 de oro antes de que empiece la fase 4.', needs: [GOLD] },
  { level: 2, title: 'Seis atributos', detail: 'Termina con 6 atributos activos o más a la vez.' },
  { level: 2, title: 'Carry al frente', detail: 'Tu carry empieza cada combate en la primera fila.' },
  { level: 2, title: 'Sin espiar', detail: 'No mires el tablero de ningún rival en toda la partida.' },
  { level: 2, title: 'Las sobras', detail: 'En cada carrusel llévate al campeón de menor coste que quede.' },
  { level: 3, title: 'Racha perdida', detail: 'Pierde todos los combates contra jugadores de la fase 2.' },
  { level: 3, title: 'Nivel congelado', detail: 'No pases de nivel 7 en toda la partida.', needs: [XP] },
  { level: 3, title: 'Todo a mano', detail: 'Nunca actualices la tienda pagando oro.', needs: [SHOP] },
  { level: 3, title: 'Forja cerrada', detail: 'No completes ningún objeto antes de la 4-1.', needs: [BARE] },
  { level: 3, title: 'Banca corta', detail: 'Nunca tengas más de 3 campeones en la banca.' },
  { level: 3, title: 'Top 4 obligatorio', detail: 'Termina entre los 4 primeros.', needs: [TOP] },
  { level: 4, title: 'Sin ahorros', detail: 'Empieza cada ronda con menos de 10 de oro desde la 3-1.', needs: [GOLD] },
  { level: 4, title: 'Nada se vende', detail: 'No vendas ningún campeón en toda la partida.' },
  { level: 4, title: 'Sin comprar experiencia', detail: 'Sube solo con la experiencia que dan las rondas.', needs: [XP] },
  { level: 4, title: 'Top 2 o nada', detail: 'Termina primero o segundo.', needs: [TOP] },
  { level: 4, title: 'Al borde', detail: 'Baja de 20 de vida y aun así termina entre los 4 primeros.', needs: [TOP] },
  { level: 4, title: 'Banca vacía', detail: 'Empieza cada combate sin campeones en la banca desde la 3-1.' },
];

const GLOBALS: Condition[] = ([
  ['Coste 5 a 3 estrellas', 'Pon un campeón de coste 5 a 3 estrellas en tu tablero.', ['cost:5']],
  ['Dos de coste 4 a 3 estrellas', 'Ten a la vez 2 campeones de coste 4 a 3 estrellas.', ['cost:4']],
  ['Invicto', 'Queda primero sin perder ningún combate contra otro jugador.', [TOP]],
  ['Intocable', 'Queda primero con 90 de vida o más.', [TOP]],
  ['A puño limpio', 'Queda primero sin equipar ningún objeto en toda la partida.', [TOP, BARE], [ITEMS]],
  ['Todos a 3 estrellas', 'Termina con 7 campeones o más a 3 estrellas.', []],
  ['Nivel 10 exprés', 'Llega a nivel 10 antes de la 5-5.', [], [XP]],
  ['Prismático y campeón', 'Activa un atributo en su nivel prismático y queda primero.', [TOP]],
  ['Coleccionista', 'Termina con 12 atributos activos a la vez.', []],
  ['Quince seguidas', 'Gana 15 combates seguidos.', []],
  ['Millonario', 'Queda primero con 100 de oro guardados.', [TOP, GOLD]],
  ['Sin tocar la tienda', 'Queda primero sin pagar ni una actualización de la tienda.', [TOP, SHOP]],
  ['Resurrección', 'Baja a 5 de vida o menos y aun así queda primero.', [TOP]],
  ['El pequeño gigante', 'Queda primero y que quien más daño haga en tu equipo sea un campeón de coste 1.', [TOP, 'cost:1']],
] as [string, string, string[], string[]?][]).map(([title, detail, needs, bans = []]) => ({
  kind: 'global', level: 5, icon: '', title, detail, needs, bans,
}));

const cost = (n: number) => `cost:${n}`;
const label = (t: Trait, n: number) => (t.stars ? `${t.name} de ${n} estrellas` : `${n} ${t.name}`);

function traitSteps(data: SetData, level: Level) {
  return data.traits
    .filter((t) => !t.unique)
    .flatMap((t) => t.steps.filter((s) => s.level === level && (s.n > 1 || t.stars)).map((s) => ({ t, n: s.n })));
}

/** En Locura, un umbral difícil trae además una exigencia. */
const TWISTS: { fits: (t: Trait, n: number) => boolean; title: string; detail: string; needs?: string[] }[] = [
  { fits: () => true, title: 'y top 4', detail: 'Termina entre los 4 primeros con el atributo activo.', needs: [TOP] },
  { fits: (t, n) => !t.stars && n <= t.champions.length, title: 'sin emblemas', detail: 'Solo cuentan campeones que ya traen el atributo.' },
  { fits: (t, n) => !t.stars && n <= 5, title: 'a 2 estrellas', detail: 'Todos los campeones que cuenten tienen que estar a 2 estrellas o más.' },
  { fits: (t, n) => !t.stars && n <= 5, title: 'antes de la 5-1', detail: 'Actívalo antes de que empiece la 5-1 y mantenlo hasta el final.' },
];

function makeTrait(data: SetData, level: Level, rng: Rng): Condition | null {
  const twisted = level === 4 && rng() < 0.9;
  const options = traitSteps(data, twisted ? 3 : level);
  if (!options.length) return null;
  const { t, n } = pick(options, rng);
  const base: Condition = {
    kind: 'trait', counts: [n], level, icon: t.icon, needs: [t.id], bans: [],
    title: `Activa ${label(t, n)}`,
    detail: t.stars
      ? `Suma ${n} niveles de estrella entre tus campeones de ${t.name} en el tablero final.`
      : `${n} campeones de ${t.name} en el tablero final. Los emblemas cuentan.`,
  };
  if (!twisted) return base;
  const twist = pick(TWISTS.filter((x) => x.fits(t, n)), rng);
  return { ...base, title: `${base.title} ${twist.title}`, detail: twist.detail, needs: [t.id, ...(twist.needs ?? [])] };
}

function makeDuo(data: SetData, level: Level, rng: Rng): Condition | null {
  if (level === 4) return null;
  // Fácil y media piden el primer escalón de los dos; difícil, el segundo.
  const at = level === 3 ? 1 : 0;
  const small = data.traits.filter((t) => {
    const s = t.steps[at];
    return !t.unique && !t.stars && s && s.n > 1 && (at ? s.n <= 5 && t.champions.length >= s.n : s.n <= 3 && s.level <= level);
  });
  const a = small.length > 1 && pick(small, rng);
  const mates = a ? small.filter((t) => t.id !== a.id && t.steps[at].n + a.steps[at].n <= 8) : [];
  if (!a || !mates.length) return null;
  const b = pick(mates, rng);
  return {
    kind: 'duo', level, icon: a.icon, needs: [a.id, b.id], bans: [], counts: [a.steps[at].n, b.steps[at].n],
    title: `${label(a, a.steps[at].n)} + ${label(b, b.steps[at].n)}`,
    detail: 'Los dos atributos activos a la vez en el tablero final.',
  };
}

const traitIds = (data: SetData, c: Champion) =>
  data.traits.filter((t) => c.traits.includes(t.name)).map((t) => t.id);

function makeUnique(data: SetData, level: Level, rng: Rng): Condition | null {
  const options = data.traits.filter((t) => t.unique && t.steps[0].level === level);
  if (!options.length) return null;
  const t = pick(options, rng);
  const c = t.champions[0];
  return {
    kind: 'unique', level, icon: t.icon, needs: [t.id, c.id, cost(c.cost)], bans: [],
    title: `Juega ${t.name}`,
    detail: `Pon a ${c.name} (coste ${c.cost}) en el tablero final.`,
  };
}

/** Si la mano ya pide un trait, casi siempre sale un campeón que encaje con él. */
function pickChampion(pool: Champion[], data: SetData, hand: Condition[], rng: Rng): Champion | null {
  if (!pool.length) return null;
  const wanted = new Set(hand.flatMap((h) => (h.kind === 'trait' || h.kind === 'duo' ? h.needs : [])));
  const fits = pool.filter((c) => traitIds(data, c).some((id) => wanted.has(id)));
  return pick(fits.length && rng() < 0.75 ? fits : pool, rng);
}

function makeStar(data: SetData, level: Level, hand: Condition[], rng: Rng): Condition | null {
  if (level === 4 && rng() < 0.6) {
    const pool = data.champions.filter((x) => x.cost <= 3);
    const a = pickChampion(pool, data, hand, rng);
    const b = a && pickChampion(pool.filter((x) => x.id !== a.id), data, hand, rng);
    if (!a || !b) return null;
    return {
      kind: 'star', level, icon: a.icon, needs: [a.id, b.id, ...new Set([cost(a.cost), cost(b.cost)])], bans: [],
      title: `${a.name} y ${b.name} a 3 estrellas`,
      detail: `Costes ${a.cost} y ${b.cost}. Los dos tienen que estar en el tablero final.`,
    };
  }
  // coste -> estrellas por dificultad
  const plan: Record<Level, [number, number][]> = {
    1: [[1, 2], [2, 2], [3, 2]],
    2: [[1, 3], [4, 2]],
    3: [[2, 3], [3, 3], [5, 2]],
    4: [[4, 3]],
  };
  const [price, stars] = pick(plan[level], rng);
  const c = pickChampion(data.champions.filter((x) => x.cost === price), data, hand, rng);
  if (!c) return null;
  return {
    kind: 'star', level, icon: c.icon, needs: [c.id, cost(c.cost)], bans: [],
    title: `${c.name} a ${stars} estrellas`,
    detail: `Coste ${c.cost}. Tiene que estar en el tablero final.`,
  };
}

function makeCarry(data: SetData, level: Level, hand: Condition[], rng: Rng): Condition | null {
  const costs: Record<Level, number[]> = { 1: [4], 2: [2, 3, 4], 3: [1, 5], 4: [1, 2, 7] };
  const c = pickChampion(data.champions.filter((x) => costs[level].includes(x.cost)), data, hand, rng);
  if (!c) return null;
  const top = level === 4 && c.cost <= 2;
  return {
    kind: 'carry', level, icon: c.icon, needs: [c.id, cost(c.cost), ITEMS, ...(top ? [TOP] : [])], bans: [],
    title: `${c.name} con 3 objetos${top ? ' y top 4' : ''}`,
    detail: `Coste ${c.cost}. ${top ? 'Termina entre los 4 primeros' : 'Termina la partida'} con 3 objetos completos encima.`,
  };
}

function makeBanTrait(data: SetData, level: Level, rng: Rng): Condition | null {
  // Prohibir solo duele si el trait se juega mucho. Los que tienen muchos campeones
  // baratos cuestan más de esquivar, porque salen desde el principio.
  const common = data.traits.filter((t) => !t.unique && t.steps[0].level === 1 && t.steps[0].n > 1);
  const cheap = (t: Trait) => t.champions.filter((c) => c.cost <= 2).length >= 4;
  if (level === 4) {
    if (common.length < 2) return null;
    const a = pick(common, rng);
    const b = pick(common.filter((t) => t.id !== a.id), rng);
    return {
      kind: 'banTrait', level, icon: a.icon, needs: [], bans: [a.id, b.id],
      title: `Prohibidos ${a.name} y ${b.name}`,
      detail: 'No puedes activar ninguno de los dos en toda la partida.',
    };
  }
  const options = common.filter((t) => (cheap(t) ? 3 : 2) === level);
  if (!options.length) return null;
  const t = pick(options, rng);
  return {
    kind: 'banTrait', level, icon: t.icon, needs: [], bans: [t.id],
    title: `Prohibido ${t.name}`,
    detail: `No puedes activar ${t.name} en ningún momento de la partida.`,
  };
}

function makeBanCost(level: Level, rng: Rng): Condition | null {
  const options: Record<Level, number[][]> = { 1: [[5]], 2: [[5, 7]], 3: [[2], [3], [4]], 4: [[1], [4, 5, 7]] };
  const costs = pick(options[level], rng);
  const what = costs.length > 1 ? `coste ${costs[0]} o más` : `coste ${costs[0]}`;
  return {
    kind: 'banCost', level, icon: '', needs: [], bans: costs.map(cost),
    title: `Nada de ${what}`,
    detail: `No pongas ningún campeón de ${what} en el tablero en toda la partida.`,
  };
}

function makeRule(level: Level, rng: Rng): Condition | null {
  const options = RULES.filter((r) => r.level === level);
  return options.length ? { kind: 'rule', icon: '', needs: [], bans: [], ...pick(options, rng) } : null;
}

function kindsFor(slot: number, o: Options): Kind[] {
  if (slot === 0) return ['trait'];
  const kinds: Kind[] = [];
  const add = (on: boolean, ...k: Kind[]) => on && kinds.push(...k);
  if (slot === 1) add(o.champions, 'star', 'carry');
  else if (slot === 2) { add(o.restrictions, 'banTrait', 'banCost'); add(o.rules, 'rule'); }
  else { add(o.champions, 'star', 'carry'); add(o.restrictions, 'banTrait', 'banCost'); add(o.rules, 'rule'); }
  if (slot !== 2 || !kinds.length) kinds.push('duo', 'unique');
  return kinds;
}

/** ¿Hay `n` campeones de `pool` que, junto a `forced`, no activen nada prohibido? */
function reachable(pool: Champion[], n: number, forced: Champion[], banned: Trait[]): boolean {
  const room = banned.map((b) => b.steps[0].n - 1 - forced.filter((c) => c.traits.includes(b.name)).length);
  if (room.some((r) => r < 0)) return false;
  const go = (i: number, missing: number): boolean => {
    if (missing <= 0) return true;
    if (pool.length - i < missing) return false;
    const hit = banned.map((b) => pool[i].traits.includes(b.name));
    if (hit.every((h, j) => !h || room[j] > 0)) {
      hit.forEach((h, j) => { if (h) room[j]--; });
      const ok = go(i + 1, missing - 1);
      hit.forEach((h, j) => { if (h) room[j]++; });
      if (ok) return true;
    }
    return go(i + 1, missing);
  };
  return go(0, n);
}

function clashes(data: SetData, all: Condition[]): boolean {
  // Lo prohibido vale toda la partida: tiene que poder cumplirse lo demás sin tocarlo.
  const bans = all.flatMap((x) => x.bans);
  if (bans.length) {
    const banned = data.traits.filter((t) => bans.includes(t.id));
    const allowed = (c: Champion) => !bans.includes(cost(c.cost));
    const needs = all.flatMap((x) => x.needs);
    const forced = data.champions.filter((c) => needs.includes(c.id));
    if (!reachable([], 0, forced, banned)) return true;
    for (const h of all) {
      for (const [i, count] of (h.counts ?? []).entries()) {
        const t = data.traits.find((x) => x.id === h.needs[i]);
        if (!t) continue;
        const mine = forced.filter((c) => t.champions.includes(c)).length;
        const n = t.stars ? Math.min(Math.ceil(count / 2), t.champions.length) : count;
        const pool = t.champions.filter((c) => allowed(c) && !forced.includes(c));
        if (!reachable(pool, n - mine, forced, banned)) return true;
      }
    }
  }
  // Con pocos niveles no caben tableros grandes ni costes altos.
  return all.some((x) => x.needs.includes(XP)) && all.some((x) => x.level >= 3 && x.kind !== 'rule' && x.kind !== 'global' && !x.bans.length);
}

function draw(data: SetData, o: Options, slot: number, level: Level, hand: Condition[], rng: Rng): Condition | null {
  const kind = pick(kindsFor(slot, o), rng);
  switch (kind) {
    case 'trait': return makeTrait(data, level, rng);
    case 'duo': return makeDuo(data, level, rng);
    case 'unique': return makeUnique(data, level, rng);
    case 'star': return makeStar(data, level, hand, rng);
    case 'carry': return makeCarry(data, level, hand, rng);
    case 'banTrait': return makeBanTrait(data, level, rng);
    case 'banCost': return makeBanCost(level, rng);
    case 'rule': return makeRule(level, rng);
    default: return null;
  }
}

export const tftEngine = (data: SetData): Engine => ({
  label: `del set ${data.set}`,
  globals: GLOBALS,
  reel: data.traits.map((t) => t.name),
  draw: (o, slot, level, hand, rng) => draw(data, o, slot, level, hand, rng),
  clashes: (all) => clashes(data, all),
});

export const loadTft = () => loadSet().then(tftEngine);
