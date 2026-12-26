import type { Champion, Level, SetData, Trait } from '../data/set';
import type { Condition, Kind, Mode, Options } from './types';

export type Rng = () => number;

export const DEFAULTS: Options = {
  mode: 'normal', count: 3, rerolls: 1, distinct: true,
  champions: true, restrictions: true, rules: true, placement: true,
};

/** Peso de cada dificultad (1 a 4) según el modo. */
const WEIGHTS: Record<Mode, [number, number, number, number]> = {
  chill: [7, 3, 0, 0],
  normal: [2, 6, 3, 0],
  caos: [0, 2, 6, 2],
};

export const POINTS: Record<Level, number> = { 1: 2, 2: 3, 3: 5, 4: 8 };

const RULES: { level: Level; title: string; detail: string }[] = [
  { level: 1, title: 'Sin rerolls en la fase 2', detail: 'No actualices la tienda hasta que empiece la 3-1.' },
  { level: 1, title: 'Compra todo el primer turno', detail: 'En la 2-1 gasta todo tu oro en campeones.' },
  { level: 1, title: 'Primer aumento a ciegas', detail: 'Elige el aumento del medio sin cambiar ninguno.' },
  { level: 2, title: 'Aumentos sin cambiar', detail: 'No uses ningún reroll de aumentos en toda la partida.' },
  { level: 2, title: 'Ahorrador', detail: 'Llega a 50 de oro antes de que empiece la fase 4.' },
  { level: 2, title: 'Seis atributos', detail: 'Termina con 6 atributos activos o más a la vez.' },
  { level: 2, title: 'Carry al frente', detail: 'Tu carry empieza cada combate en la primera fila.' },
  { level: 3, title: 'Racha perdida', detail: 'Pierde todos los combates contra jugadores de la fase 2.' },
  { level: 3, title: 'Nivel congelado', detail: 'No pases de nivel 7 en toda la partida.' },
  { level: 3, title: 'Todo a mano', detail: 'Nunca actualices la tienda pagando oro.' },
  { level: 4, title: 'Sin banca', detail: 'Empieza cada ronda con menos de 10 de oro desde la 3-1.' },
];

const pick = <T,>(xs: readonly T[], rng: Rng): T => xs[Math.floor(rng() * xs.length)];

function pickLevel(mode: Mode, rng: Rng): Level {
  const w = WEIGHTS[mode];
  let r = rng() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < 4; i++) if ((r -= w[i]) < 0) return (i + 1) as Level;
  return 2;
}

const cost = (n: number) => `cost:${n}`;
const label = (t: Trait, n: number) => (t.stars ? `${t.name} de ${n} estrellas` : `${n} ${t.name}`);

function traitSteps(data: SetData, level: Level) {
  return data.traits
    .filter((t) => !t.unique)
    .flatMap((t) => t.steps.filter((s) => s.level === level && (s.n > 1 || t.stars)).map((s) => ({ t, n: s.n })));
}

function makeTrait(data: SetData, level: Level, rng: Rng): Condition | null {
  const options = traitSteps(data, level);
  if (!options.length) return null;
  const { t, n } = pick(options, rng);
  return {
    kind: 'trait', n, level, icon: t.icon, needs: [t.id], bans: [],
    title: `Activa ${label(t, n)}`,
    detail: t.stars
      ? `Suma ${n} niveles de estrella entre tus campeones de ${t.name} en el tablero final.`
      : `${n} campeones de ${t.name} en el tablero final. Los emblemas cuentan.`,
  };
}

function makeDuo(data: SetData, level: Level, rng: Rng): Condition | null {
  if (level > 2) return null;
  const small = data.traits.filter((t) => !t.unique && !t.stars && t.steps[0].n <= 3 && t.steps[0].n > 1 && t.steps[0].level <= level);
  if (small.length < 2) return null;
  const a = pick(small, rng);
  const b = pick(small.filter((t) => t.id !== a.id), rng);
  return {
    kind: 'duo', level, icon: a.icon, needs: [a.id, b.id], bans: [],
    title: `${label(a, a.steps[0].n)} + ${label(b, b.steps[0].n)}`,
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
  const costs: Record<Level, number[]> = { 1: [4], 2: [2, 3, 4], 3: [1, 5], 4: [7] };
  const c = pickChampion(data.champions.filter((x) => costs[level].includes(x.cost)), data, hand, rng);
  if (!c) return null;
  return {
    kind: 'carry', level, icon: c.icon, needs: [c.id, cost(c.cost)], bans: [],
    title: `${c.name} con 3 objetos`,
    detail: `Coste ${c.cost}. Termina la partida con 3 objetos completos encima.`,
  };
}

function makeBanTrait(data: SetData, level: Level, rng: Rng): Condition | null {
  if (level > 2) return null;
  // Prohibir solo duele si el trait se juega mucho.
  const options = data.traits.filter((t) => !t.unique && t.steps[0].level === 1 && t.steps[0].n > 1);
  if (!options.length) return null;
  const t = pick(options, rng);
  return {
    kind: 'banTrait', level, icon: t.icon, needs: [], bans: [t.id],
    title: `Prohibido ${t.name}`,
    detail: `No puedes tener ${t.name} activo en el tablero final.`,
  };
}

function makeBanCost(level: Level, rng: Rng): Condition | null {
  const options: Record<Level, number[]> = { 1: [5], 2: [1, 2], 3: [3, 4], 4: [] };
  if (!options[level].length) return null;
  const n = pick(options[level], rng);
  return {
    kind: 'banCost', level, icon: '', needs: [], bans: [cost(n)],
    title: `Nada de coste ${n}`,
    detail: `Ningún campeón de coste ${n} en el tablero final.`,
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

const SOLO: Kind[] = ['banTrait', 'banCost', 'carry', 'duo'];

/** ¿Se puede cumplir `c` junto con el resto de la mano? */
export function fits(c: Condition, hand: Condition[], data: SetData): boolean {
  const all = [...hand, c];
  const needs = all.flatMap((x) => x.needs);
  const bans = all.flatMap((x) => x.bans);
  if (bans.some((b) => needs.includes(b))) return false;
  if (hand.some((h) => h.title === c.title || (h.kind === c.kind && SOLO.includes(c.kind)))) return false;
  if (c.needs.some((n) => !n.startsWith('cost:') && hand.some((h) => h.needs.includes(n)))) return false;
  // Un coste prohibido no puede dejar sin campeones al trait que se pide.
  const costs = bans.filter((b) => b.startsWith('cost:')).map((b) => Number(b.slice(5)));
  if (costs.length) {
    for (const h of all.filter((x) => x.kind === 'trait' || x.kind === 'duo')) {
      for (const id of h.needs) {
        const t = data.traits.find((x) => x.id === id);
        if (!t) continue;
        const n = h.kind === 'duo' ? t.steps[0].n : h.n ?? 0;
        const left = t.champions.filter((x) => !costs.includes(x.cost)).length;
        if (t.stars ? left * 2 < n : left < n) return false;
      }
    }
  }
  // Congelarse en nivel 7 no es compatible con pedir 7 o más campeones ni costes altos.
  if (all.some((x) => x.title === 'Nivel congelado')
    && all.some((x) => x.level >= 3 && x.kind !== 'rule')) return false;
  return true;
}

function draw(data: SetData, o: Options, slot: number, hand: Condition[], rng: Rng): Condition | null {
  const kind = pick(kindsFor(slot, o), rng);
  const level = pickLevel(o.mode, rng);
  switch (kind) {
    case 'trait': return makeTrait(data, level, rng);
    case 'duo': return makeDuo(data, level, rng);
    case 'unique': return makeUnique(data, level, rng);
    case 'star': return makeStar(data, level, hand, rng);
    case 'carry': return makeCarry(data, level, hand, rng);
    case 'banTrait': return makeBanTrait(data, level, rng);
    case 'banCost': return makeBanCost(level, rng);
    case 'rule': return makeRule(level, rng);
  }
}

/** Saca una condición nueva para un hueco. `taken`: traits principales ya repartidos. */
export function drawFor(
  data: SetData, o: Options, slot: number, others: Condition[], taken: Set<string>, rng: Rng = Math.random, avoid = '',
): Condition {
  let backup: Condition | null = null;
  for (let i = 0; i < 600; i++) {
    // Si el modo no deja salida, relaja la dificultad antes que repetir o contradecir.
    const c = draw(data, i < 400 ? o : { ...o, mode: 'normal' }, slot, others, rng);
    if (!c || c.title === avoid || !fits(c, others, data)) continue;
    if (slot === 0 && o.distinct && taken.has(c.needs[0])) { backup ??= c; continue; }
    return c;
  }
  if (backup) return backup;
  throw new Error('No hay condiciones posibles con esas opciones.');
}

export function dealHand(data: SetData, o: Options, taken: Set<string>, rng: Rng = Math.random): Condition[] {
  const hand: Condition[] = [];
  for (let slot = 0; slot < o.count; slot++) {
    hand.push(drawFor(data, o, slot, hand, taken, rng));
    if (slot === 0) taken.add(hand[0].needs[0]);
  }
  return hand;
}

export function dealAll(data: SetData, o: Options, pids: string[], rng: Rng = Math.random) {
  const taken = new Set<string>();
  return Object.fromEntries(pids.map((pid) => [pid, dealHand(data, o, taken, rng)]));
}
