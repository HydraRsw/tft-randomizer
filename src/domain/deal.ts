import { Memory } from './memory';
import type { Condition, Level, Mode, Options, Tier } from './types';

export type Rng = () => number;
type Weights = [number, number, number, number];

/** Lo que cada juego aporta al sorteo. */
export interface Engine {
  /** Encabezado de la mano de prueba. */
  label: string;
  /** Nombres que pasan rodando durante el sorteo. */
  reel: string[];
  /** Una propuesta para ese hueco, o null si no hay nada de esa dificultad. */
  draw(o: Options, slot: number, level: Level, hand: Condition[], rng: Rng): Condition | null;
  /** Retos imposibles: sale uno por ronda, igual para todos. */
  globals: Condition[];
  /** Reparto de dificultades propio, donde no valga el general. */
  weights?: Partial<Record<Mode, Weights>>;
  /** Incompatibilidades propias del juego. */
  clashes?(all: Condition[]): boolean;
}

export const DEFAULTS: Options = {
  mode: 'normal', count: 3, rerolls: 1, distinct: true,
  champions: true, restrictions: true, rules: true, placement: true, global: true, rounds: 5,
};

/** Peso de cada dificultad (1 a 4) según el modo. */
const WEIGHTS: Record<Mode, Weights> = {
  chill: [7, 3, 0, 0],
  normal: [2, 6, 3, 0],
  caos: [0, 1, 5, 4],
  infierno: [0, 0, 0, 1],
};

export const POINTS: Record<Tier, number> = { 1: 2, 2: 3, 3: 5, 4: 8, 5: 100 };

export const pick = <T,>(xs: readonly T[], rng: Rng): T => xs[Math.floor(rng() * xs.length)];

function pickLevel(engine: Engine, mode: Mode, rng: Rng): Level {
  const w = engine.weights?.[mode] ?? WEIGHTS[mode];
  let r = rng() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < 4; i++) if ((r -= w[i]) < 0) return (i + 1) as Level;
  return 2;
}

const SOLO = new Set(['banTrait', 'banCost', 'carry', 'duo', 'agent', 'weapon', 'banWeapon', 'items']);

/** ¿Se puede cumplir `c` junto con el resto de la mano, sin repetir? */
export function fits(engine: Engine, c: Condition, hand: Condition[]): boolean {
  const all = [...hand, c];
  const needs = all.flatMap((x) => x.needs);
  if (all.flatMap((x) => x.bans).some((b) => needs.includes(b))) return false;
  if (hand.some((h) => h.title === c.title || (h.kind === c.kind && SOLO.has(c.kind)))) return false;
  if (c.needs.some((n) => !/^(cost|mv):/.test(n) && hand.some((h) => h.needs.includes(n)))) return false;
  return !engine.clashes?.(all);
}

export interface Limits {
  /** Condiciones principales que ya tienen otros. */
  taken: Set<string>;
  /** Lo que este jugador no puede usar. */
  locked?: readonly string[];
  /** Título que no debe volver a salir. */
  avoid?: string;
  /** Lo que ya salió en esta y otras partidas. */
  memory?: Memory;
}

/** Si el modo no deja salida, se relaja antes que repetir o contradecir. */
const FALLBACK: Record<Mode, Mode[]> = { chill: ['normal', 'caos'], normal: ['caos'], caos: ['normal'], infierno: ['caos', 'normal'] };

/** Saca una condición para un hueco: de esa dificultad, la que lleve más tiempo sin salir. */
export function drawFor(engine: Engine, o: Options, slot: number, others: Condition[], limits: Limits, rng: Rng = Math.random): Condition {
  const { taken, locked = [], avoid = '', memory } = limits;
  let backup: Condition | null = null;
  for (const mode of [o.mode, ...FALLBACK[o.mode]]) {
    for (let round = 0; round < 12; round++) {
      const level = pickLevel(engine, mode, rng);
      let best: Condition | null = null;
      let bestAge = 0;
      for (let i = 0; i < 80 && bestAge < Infinity; i++) {
        const c = engine.draw(o, slot, level, others, rng);
        if (!c || c.title === avoid || c.needs.some((n) => locked.includes(n)) || !fits(engine, c, others)) continue;
        if (slot === 0 && o.distinct && taken.has(c.needs[0])) { backup ??= c; continue; }
        const age = memory?.age(c) ?? Infinity;
        if (age > bestAge) { best = c; bestAge = age; }
      }
      if (best) { memory?.add(best); return best; }
    }
  }
  if (backup) return backup;
  throw new Error('No hay condiciones posibles con esas opciones.');
}

/** El reto imposible de la ronda: el que lleve más tiempo sin salir. */
export function drawGlobal(engine: Engine, rng: Rng = Math.random, memory = new Memory()): Condition {
  const ages = engine.globals.map((c) => memory.age(c));
  const best = Math.max(...ages);
  const c = pick(engine.globals.filter((_, i) => ages[i] === best), rng);
  memory.add(c);
  return c;
}

/** Con reto global, este va siempre al final de la mano y no se contradice con el resto. */
export function dealHand(
  engine: Engine, o: Options, limits: Limits, rng: Rng = Math.random, global: Condition | null = null,
): Condition[] {
  const fixed = global ? [global] : [];
  const hand: Condition[] = [];
  for (let slot = 0; slot < o.count; slot++) {
    hand.push(drawFor(engine, o, slot, [...fixed, ...hand], limits, rng));
    if (slot === 0) limits.taken.add(hand[0].needs[0]);
  }
  return [...hand, ...fixed];
}

export function dealAll(
  engine: Engine, o: Options, players: { pid: string; locked?: string[] }[], rng: Rng = Math.random, memory = new Memory(),
) {
  const taken = new Set<string>();
  const global = o.global === false ? null : drawGlobal(engine, rng, memory);
  return Object.fromEntries(players.map((p) => [p.pid, dealHand(engine, o, { taken, locked: p.locked, memory }, rng, global)]));
}
