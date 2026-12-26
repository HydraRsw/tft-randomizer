import type { Condition, Level, Mode, Options } from './types';

export type Rng = () => number;

/** Lo que cada juego aporta al sorteo. */
export interface Engine {
  /** Encabezado de la mano de prueba. */
  label: string;
  /** Nombres que pasan rodando durante el sorteo. */
  reel: string[];
  /** Una propuesta para ese hueco, o null si no hay nada de esa dificultad. */
  draw(o: Options, slot: number, hand: Condition[], rng: Rng): Condition | null;
  /** Incompatibilidades propias del juego. */
  clashes?(all: Condition[]): boolean;
}

export const DEFAULTS: Options = {
  mode: 'normal', count: 3, rerolls: 1, distinct: true,
  champions: true, restrictions: true, rules: true, placement: true,
};

/** Peso de cada dificultad (1 a 4) según el modo. */
const WEIGHTS: Record<Mode, [number, number, number, number]> = {
  chill: [7, 3, 0, 0],
  normal: [2, 6, 3, 0],
  caos: [0, 1, 5, 4],
};

export const POINTS: Record<Level, number> = { 1: 2, 2: 3, 3: 5, 4: 8 };

export const pick = <T,>(xs: readonly T[], rng: Rng): T => xs[Math.floor(rng() * xs.length)];

export function pickLevel(mode: Mode, rng: Rng): Level {
  const w = WEIGHTS[mode];
  let r = rng() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < 4; i++) if ((r -= w[i]) < 0) return (i + 1) as Level;
  return 2;
}

const SOLO = new Set(['banTrait', 'banCost', 'carry', 'duo', 'agent', 'weapon', 'banWeapon']);

/** ¿Se puede cumplir `c` junto con el resto de la mano, sin repetir? */
export function fits(engine: Engine, c: Condition, hand: Condition[]): boolean {
  const all = [...hand, c];
  const needs = all.flatMap((x) => x.needs);
  if (all.flatMap((x) => x.bans).some((b) => needs.includes(b))) return false;
  if (hand.some((h) => h.title === c.title || (h.kind === c.kind && SOLO.has(c.kind)))) return false;
  if (c.needs.some((n) => !n.startsWith('cost:') && hand.some((h) => h.needs.includes(n)))) return false;
  return !engine.clashes?.(all);
}

export interface Limits {
  /** Condiciones principales que ya tienen otros. */
  taken: Set<string>;
  /** Lo que este jugador no puede usar. */
  locked?: readonly string[];
  /** Título que no debe volver a salir. */
  avoid?: string;
  /** Falla antes que repetir una condición principal. */
  strict?: boolean;
}

/** Saca una condición nueva para un hueco. */
export function drawFor(engine: Engine, o: Options, slot: number, others: Condition[], limits: Limits, rng: Rng = Math.random): Condition {
  const { taken, locked = [], avoid = '' } = limits;
  let backup: Condition | null = null;
  for (let i = 0; i < 800; i++) {
    // Si el modo no deja salida, relaja la dificultad antes que repetir o contradecir.
    const c = engine.draw(i < 500 ? o : { ...o, mode: 'normal' }, slot, others, rng);
    if (!c || c.title === avoid || c.needs.some((n) => locked.includes(n)) || !fits(engine, c, others)) continue;
    if (slot === 0 && o.distinct && taken.has(c.needs[0])) { backup ??= c; continue; }
    return c;
  }
  if (backup && !limits.strict) return backup;
  throw new Error('No hay condiciones posibles con esas opciones.');
}

/**
 * Cambia un hueco de la mano. Devuelve los huecos nuevos: suele ser uno, pero al
 * cambiar de agente también cambia lo que solo podía cumplir el anterior.
 */
export function swapIn(engine: Engine, o: Options, slot: number, hand: Condition[], limits: Limits, rng: Rng = Math.random): Record<number, Condition> {
  const others = hand.filter((_, j) => j !== slot);
  if (!others.some((c) => c.agents)) return { [slot]: drawFor(engine, o, slot, others, limits, rng) };
  try {
    return { [slot]: drawFor(engine, o, slot, others, { ...limits, strict: true }, rng) };
  } catch { /* ningún otro agente sirve para lo que ya hay en la mano */ }
  const out: Record<number, Condition> = { [slot]: drawFor(engine, o, slot, others.filter((c) => !c.agents), limits, rng) };
  hand.forEach((c, j) => {
    if (j === slot || !c.agents) return;
    const rest = hand.map((x, k) => out[k] ?? (x.agents ? null : x)).filter((x): x is Condition => !!x);
    out[j] = drawFor(engine, o, j, rest, { taken: limits.taken, avoid: c.title }, rng);
  });
  return out;
}

export function dealHand(engine: Engine, o: Options, limits: Limits, rng: Rng = Math.random): Condition[] {
  const hand: Condition[] = [];
  for (let slot = 0; slot < o.count; slot++) {
    hand.push(drawFor(engine, o, slot, hand, limits, rng));
    if (slot === 0) limits.taken.add(hand[0].needs[0]);
  }
  return hand;
}

export function dealAll(engine: Engine, o: Options, players: { pid: string; locked?: string[] }[], rng: Rng = Math.random) {
  const taken = new Set<string>();
  return Object.fromEntries(players.map((p) => [p.pid, dealHand(engine, o, { taken, locked: p.locked }, rng)]));
}
