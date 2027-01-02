import { pick, type Engine, type Rng } from '../domain/deal';
import type { Condition, Kind, Level, Options } from '../domain/types';
import { FEATS, GOLD, BARE, ITEMS, MANY, RULES, SELL, SHOP, STREAK, TOP, XP } from './tftFeats';
import { loadSet, type Champion, type SetData, type Trait } from './tftData';

const GLOBALS: Condition[] = ([
  ['Coste 5 a 3 estrellas', 'Pon un campeón de coste 5 a 3 estrellas en tu tablero.', ['cost:5']],
  ['Dos de coste 4 a 3 estrellas', 'Ten a la vez 2 campeones de coste 4 a 3 estrellas.', ['cost:4']],
  ['Invicto', 'Queda primero sin perder ningún combate contra otro jugador.', [TOP, STREAK]],
  ['Intocable', 'Queda primero con 90 de vida o más.', [TOP]],
  ['A puño limpio', 'Queda primero sin equipar ningún objeto en toda la partida.', [TOP, BARE], [ITEMS]],
  ['Todos a 3 estrellas', 'Termina con 7 campeones o más a 3 estrellas.', []],
  ['Nivel 10 exprés', 'Llega a nivel 10 antes de la 5-5.', [], [XP]],
  ['Prismático y campeón', 'Activa un atributo en su nivel prismático y queda primero.', [TOP]],
  ['Coleccionista', 'Termina con 12 atributos activos a la vez.', [MANY]],
  ['Quince seguidas', 'Gana 15 combates seguidos.', [STREAK]],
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
  { fits: () => true, title: 'y racha de 4', detail: 'Gana 4 combates seguidos contra jugadores con el atributo activo.', needs: [STREAK] },
  { fits: () => true, title: 'contra el primero', detail: 'Con el atributo activo, derrota a quien vaya primero en ese momento.', needs: ['g:duelo'] },
  { fits: () => true, title: 'con carry de fuera', detail: 'Actívalo en el tablero final, pero tu carry con 3 objetos no puede ser de ese atributo.', needs: [ITEMS] },
  { fits: (t, n) => !t.stars && n <= 6, title: 'de ida y vuelta', detail: 'Actívalo, desactívalo durante una ronda entera y termina con él activo otra vez.' },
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

/** «Yasuo e Illaoi», no «Yasuo y Illaoi». */
const and = (a: string, b: string) => `${a} ${/^H?[ií]/i.test(b) ? 'e' : 'y'} ${b}`;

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
  if (level === 4 && rng() < 0.4) {
    const pool = data.champions.filter((x) => x.cost <= 3);
    const a = pickChampion(pool, data, hand, rng);
    const b = a && pickChampion(pool.filter((x) => x.id !== a.id), data, hand, rng);
    if (!a || !b) return null;
    return {
      kind: 'star', level, icon: a.icon, needs: [a.id, b.id, ...new Set([cost(a.cost), cost(b.cost)])], bans: [],
      title: `${and(a.name, b.name)} a 3 estrellas`,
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

/** Prohibido toda la partida; un cambio de composición lo necesita al principio. */
const never = (t: Trait) => `nunca:${t.id}`;

/** Empieza con un atributo y termina con otro. */
function makePivot(data: SetData, level: Level, rng: Rng): Condition | null {
  const plain = data.traits.filter((t) => !t.unique && !t.stars);
  // El primero tiene que poder salir pronto: con campeones baratos.
  const starts = plain.filter((t) => t.steps[0].n > 1 && t.steps[0].n <= 3 && t.champions.filter((c) => c.cost <= 3).length >= t.steps[0].n);
  const ends = plain.flatMap((t) => t.steps.filter((x) => (level === 4 ? x.n >= 4 && x.n <= 6 : x.n === 3 || x.n === 2) && x.n <= t.champions.length).map((x) => ({ t, n: x.n })));
  if (!starts.length || !ends.length) return null;
  const from = pick(starts, rng);
  const { t: to, n } = pick(ends, rng);
  if (from.id === to.id || !reachable(to.champions, n, [], [from])) return null;
  return {
    kind: 'feat', level, icon: to.icon, counts: [n], needs: [to.id, 'g:h-pivote', 'g:cambio'], bans: [from.id, never(from), SELL],
    title: `De ${from.name} a ${to.name}`,
    detail: `Ten ${label(from, from.steps[0].n)} activo en la fase 3 y termina con ${label(to, n)} y la sinergia ${from.name} apagada.`,
  };
}

/** Un carry barato al principio y otro caro al final. */
function makeRelay(data: SetData, hand: Condition[], rng: Rng): Condition | null {
  const early = data.champions.filter((c) => c.cost <= 2 && !c.tank);
  const late = pickChampion(data.champions.filter((c) => (c.cost === 4 || c.cost === 5) && !c.tank), data, hand, rng);
  if (!early.length || !late) return null;
  const first = pick(early, rng);
  return {
    kind: 'feat', level: 4, icon: late.icon, needs: [late.id, `pronto:${first.id}`, cost(first.cost), cost(late.cost), ITEMS, 'g:h-relevo'], bans: [SELL],
    title: `Relevo: ${first.name} por ${late.name}`,
    detail: `En la fase 3 tu carry es ${first.name}, con 2 objetos o más. Termina con ${late.name} de carry, con 3 objetos.`,
  };
}

/** Que un campeón concreto sea el que más daño hace. */
function makeMvp(data: SetData, level: Level, hand: Condition[], rng: Rng): Condition | null {
  const c = pickChampion(data.champions.filter((x) => (level === 4 ? x.cost <= 2 : x.cost === 3 || x.cost === 4) && !x.tank), data, hand, rng);
  if (!c) return null;
  const n = level === 4 ? 4 : 3;
  return {
    kind: 'feat', level, icon: c.icon, needs: [c.id, cost(c.cost), 'g:h-mvp'], bans: [],
    title: `${c.name}, MVP`,
    detail: `Desde la 4-1, ${c.name} (coste ${c.cost}) es quien más daño hace de tu equipo en ${n} combates contra jugadores.`,
  };
}

/** Un campeón caro mucho antes de lo normal. */
function makeEarly(data: SetData, level: Level, rng: Rng): Condition | null {
  const pool = data.champions.filter((x) => x.cost === (level === 4 ? 5 : 4));
  if (!pool.length) return null;
  const c = pick(pool, rng);
  const when = level === 4 ? '4-5' : '4-1';
  return {
    kind: 'feat', level, icon: c.icon, needs: [`pronto:${c.id}`, cost(c.cost), 'g:h-pronto'], bans: [XP],
    title: `${c.name} antes de la ${when}`,
    detail: `Pon a ${c.name} (coste ${c.cost}) en tu tablero antes de que empiece la ${when} y gana ese combate.`,
  };
}

/** Subir un atributo escalón a escalón durante la partida. */
function makeLadder(data: SetData, rng: Rng): Condition | null {
  const options = data.traits.filter((t) => !t.unique && !t.stars && t.steps.length >= 3 && t.steps[2].n <= Math.min(6, t.champions.length));
  if (!options.length) return null;
  const t = pick(options, rng);
  const [a, b, c] = t.steps.map((x) => x.n);
  return {
    kind: 'feat', level: 4, icon: t.icon, counts: [c], needs: [t.id, 'g:h-escalera'], bans: [],
    title: `Escalera de ${t.name}`,
    detail: `Activa ${a}, ${b} y ${c} ${t.name}, en ese orden y cada uno en una fase distinta.`,
  };
}

/** Dos carries del mismo atributo, los dos cargados de objetos. */
function makeDuoCarry(data: SetData, hand: Condition[], rng: Rng): Condition | null {
  const pool = data.champions.filter((c) => c.cost <= 4 && !c.tank);
  const a = pickChampion(pool, data, hand, rng);
  const mates = a ? pool.filter((c) => c.id !== a.id && c.traits.some((x) => a.traits.includes(x))) : [];
  if (!a || !mates.length) return null;
  const b = pick(mates, rng);
  return {
    kind: 'feat', level: 4, icon: a.icon, needs: [a.id, b.id, ...new Set([cost(a.cost), cost(b.cost)]), ITEMS, TOP, 'g:h-dupla'], bans: [],
    title: `Dupla: ${and(a.name, b.name)}`,
    detail: 'Los dos terminan con 3 objetos completos cada uno, y tú entre los 4 primeros.',
  };
}

/** «A, B y C». */
const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${/^H?[ií]/i.test(xs.at(-1)!) ? 'e' : 'y'} ${xs.at(-1)}`);

/** Un campeón concreto con objetos concretos. */
function makeItems(data: SetData, level: Level, hand: Condition[], rng: Rng): Condition | null {
  const n = Math.min(level, 3);
  const c = pickChampion(data.champions.filter((x) => x.items.length >= 4 && x.cost <= 5 && (level > 1 || x.cost <= 3)), data, hand, rng);
  if (!c) return null;
  // En Locura, la mitad de las veces la build es la de alguien con el papel contrario.
  const odd = level === 4 && rng() < 0.5;
  const model = odd ? pick(data.champions.filter((x) => x.tank !== c.tank && x.items.length >= 4), rng) : c;
  const pool = model.items.filter((i) => !odd || !c.items.slice(0, 6).includes(i)).slice(0, 6);
  if (pool.length < n) return null;
  const build: typeof pool = [];
  while (build.length < n) build.push(pick(pool.filter((i) => !build.includes(i)), rng));
  const top = level === 4 && !odd;
  const names = list(build.map((i) => i.name));
  return {
    kind: 'items', level, icon: c.icon, bans: [], images: build.map((i) => ({ src: i.icon, alt: i.name })),
    needs: [c.id, cost(c.cost), ITEMS, 'g:h-build', ...(top ? [TOP] : [])],
    title: n === 1 ? `${c.name} con ${names}` : `Build ${odd ? 'absurda ' : ''}de ${c.name}`,
    detail: `Termina con ${names} en ${c.name} (coste ${c.cost})${top ? ', entre los 4 primeros' : ''}.`,
  };
}

function makeFeat(data: SetData, level: Level, hand: Condition[], rng: Rng): Condition | null {
  if (level < 3) return null;
  const list = FEATS.filter((f) => f.level === level);
  const made = level === 4
    ? [() => makePivot(data, level, rng), () => makeRelay(data, hand, rng), () => makeMvp(data, level, hand, rng), () => makeEarly(data, level, rng), () => makeLadder(data, rng), () => makeDuoCarry(data, hand, rng)]
    : [() => makePivot(data, level, rng), () => makeMvp(data, level, hand, rng), () => makeEarly(data, level, rng)];
  return rng() < 0.5 ? pick(made, rng)() : { kind: 'feat', icon: '', needs: [], bans: [], ...pick(list, rng) };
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
      kind: 'banTrait', level, icon: a.icon, needs: [never(a), never(b)], bans: [a.id, b.id],
      title: `Prohibidos ${and(a.name, b.name)}`,
      detail: `En toda la partida no puedes meter fichas de ${a.name} ni de ${b.name}, ni activar esas sinergias.`,
    };
  }
  const options = common.filter((t) => (cheap(t) ? 3 : 2) === level);
  if (!options.length) return null;
  const t = pick(options, rng);
  return {
    kind: 'banTrait', level, icon: t.icon, needs: [never(t)], bans: [t.id],
    title: `Prohibido ${t.name}`,
    detail: `En toda la partida no puedes meter fichas de ${t.name} ni activar la sinergia.`,
  };
}

function makeBanCost(level: Level, rng: Rng): Condition | null {
  const options: Record<Level, number[][]> = { 1: [[5]], 2: [[5, 7]], 3: [[2], [3], [4]], 4: [[1], [4, 5, 7]] };
  const costs = pick(options[level], rng);
  const what = costs.length > 1 ? `coste ${costs[0]} o más` : `coste ${costs[0]}`;
  return {
    kind: 'banCost', level, icon: '', needs: [], bans: costs.map(cost),
    title: `Nada de ${what}`,
    detail: `En toda la partida no puedes meter fichas de ${what} en el tablero.`,
  };
}

function makeRule(level: Level, rng: Rng): Condition | null {
  const options = RULES.filter((r) => r.level === level);
  return options.length ? { kind: 'rule', icon: '', needs: [], bans: [], ...pick(options, rng) } : null;
}

function kindsFor(slot: number, level: Level, o: Options): Kind[] {
  if (slot === 0) return ['trait'];
  const kinds: Kind[] = [];
  const dynamic = o.champions || o.rules;
  const add = (on: boolean, ...k: Kind[]) => on && kinds.push(...k);
  if (slot !== 2) {
    add(o.champions, 'star', 'carry', 'items', 'items');
    // En lo difícil manda lo que se hace durante la partida, no solo juntar copias.
    if (level >= 3 && dynamic) kinds.push(...Array<Kind>(level === 4 ? 6 : 4).fill('feat'));
  }
  if (slot >= 2) { add(o.restrictions, 'banTrait', 'banCost'); add(o.rules, 'rule', 'rule'); }
  if (slot !== 2 || !kinds.length) kinds.push('duo');
  // «Juega Country» es poca cosa para lo que vale una condición difícil.
  if (!kinds.some((k) => k !== 'duo')) kinds.push('unique', 'feat');
  else if (slot !== 2 && level <= 2) kinds.push('unique');
  return kinds;
}

/**
 * ¿Hay `n` campeones de `pool` que, junto a `forced`, respeten lo prohibido?
 * De los atributos en `strict` no cabe ni una ficha; de los demás, las que no los activen.
 */
function reachable(pool: Champion[], n: number, forced: Champion[], banned: Trait[], strict: Trait[] = []): boolean {
  const room = banned.map((b) => (strict.includes(b) ? 0 : b.steps[0].n - 1) - forced.filter((c) => c.traits.includes(b.name)).length);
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

/** Cuántos campeones hacen falta, más o menos, para juntar todo lo que pide la mano. */
function boardSize(data: SetData, all: Condition[]): number {
  const needs = all.flatMap((x) => x.needs);
  const board = data.champions.filter((c) => needs.includes(c.id));
  const missing = new Map<string, number>();
  for (const h of all) for (const [i, count] of (h.counts ?? []).entries()) {
    const t = data.traits.find((x) => x.id === h.needs[i]);
    if (t) missing.set(t.name, t.stars ? Math.min(Math.ceil(count / 2), t.champions.length) : count);
  }
  for (const c of board) for (const t of c.traits) if (missing.has(t)) missing.set(t, missing.get(t)! - 1);
  const pool = data.champions.filter((c) => !board.includes(c));
  let size = board.length;
  // Se elige siempre al que más atributos pendientes cubre; lo que falte son emblemas.
  while ([...missing.values()].some((n) => n > 0)) {
    const gain = (c: Champion) => c.traits.filter((t) => (missing.get(t) ?? 0) > 0).length;
    const best = pool.reduce<Champion | null>((a, c) => (gain(c) > (a ? gain(a) : 0) ? c : a), null);
    if (!best) break;
    pool.splice(pool.indexOf(best), 1);
    best.traits.forEach((t) => missing.has(t) && missing.set(t, missing.get(t)! - 1));
    size++;
  }
  return size;
}

function clashes(data: SetData, all: Condition[]): boolean {
  // Nivel 9 es lo más que se puede pedir sin que la mano sea imposible.
  if (boardSize(data, all) > 9) return true;
  // Lo prohibido vale toda la partida: tiene que poder cumplirse lo demás sin tocarlo.
  const bans = all.flatMap((x) => x.bans);
  if (bans.length) {
    const banned = data.traits.filter((t) => bans.includes(t.id));
    const allowed = (c: Champion) => !bans.includes(cost(c.cost));
    const needs = all.flatMap((x) => x.needs);
    const forced = data.champions.filter((c) => needs.includes(c.id));
    const strict = banned.filter((t) => needs.includes(never(t)));
    if (!reachable([], 0, forced, banned, strict)) return true;
    // Lo que solo se juega un rato tampoco puede ser de un atributo prohibido.
    const barred = (c: Champion) => strict.some((t) => c.traits.includes(t.name));
    if (data.champions.some((c) => needs.includes(`pronto:${c.id}`) && barred(c))) return true;
    if (data.traits.some((t) => bans.includes(never(t)) && t.champions.filter((c) => allowed(c) && !barred(c)).length < t.steps[0].n)) return true;
    for (const h of all) {
      for (const [i, count] of (h.counts ?? []).entries()) {
        const t = data.traits.find((x) => x.id === h.needs[i]);
        if (!t) continue;
        const mine = forced.filter((c) => t.champions.includes(c)).length;
        const n = t.stars ? Math.min(Math.ceil(count / 2), t.champions.length) : count;
        const pool = t.champions.filter((c) => allowed(c) && !forced.includes(c));
        if (!reachable(pool, n - mine, forced, banned, strict)) return true;
      }
    }
  }
  // Con pocos niveles no caben tableros grandes ni costes altos.
  return all.some((x) => x.needs.includes(XP)) && all.some((x) => x.level >= 3 && (['trait', 'star', 'carry', 'unique'].includes(x.kind) || !!x.counts));
}

function draw(data: SetData, o: Options, slot: number, level: Level, hand: Condition[], rng: Rng): Condition | null {
  const kind = pick(kindsFor(slot, level, o), rng);
  switch (kind) {
    case 'trait': return makeTrait(data, level, rng);
    case 'duo': return makeDuo(data, level, rng);
    case 'unique': return makeUnique(data, level, rng);
    case 'star': return makeStar(data, level, hand, rng);
    case 'carry': return makeCarry(data, level, hand, rng);
    case 'banTrait': return makeBanTrait(data, level, rng);
    case 'banCost': return makeBanCost(level, rng);
    case 'items': return makeItems(data, level, hand, rng);
    case 'feat': return makeFeat(data, level, hand, rng);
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
