import { POINTS } from './deal';
import type { Game } from '../games';
import type { Condition, Mark, PlayerDoc, Result, RoomDoc } from './types';

export interface Seat {
  pid: string;
  name: string;
  hand: Condition[];
  marks: Record<number, Mark>;
  place: number | null;
  used: number;
}

/** Junta lo que repartió el anfitrión con los cambios y marcas del jugador. */
export function seatOf(room: RoomDoc, p: PlayerDoc): Seat {
  const live = p.round === room.round;
  const dealt = room.hands[p.pid] ?? [];
  return {
    pid: p.pid,
    name: p.name,
    hand: dealt.map((c, i) => (live && p.swaps[i]) || c),
    marks: live ? p.marks : {},
    place: live ? p.place : null,
    used: live ? p.used : 0,
  };
}

export function score(seat: Seat, placement: boolean, game: Game): Result {
  const ok = seat.hand.filter((_, i) => seat.marks[i] === 'ok');
  const points = ok.reduce((a, c) => a + POINTS[c.level], 0);
  // El imposible suma puntos, pero no cuenta en «3 de 3 cumplidas».
  const base = (list: Condition[]) => list.filter((c) => c.kind !== 'global').length;
  return {
    pid: seat.pid, name: seat.name, done: base(ok), total: base(seat.hand), bonus: base(ok) < ok.length, place: seat.place,
    note: placement && seat.place ? game.place.text(seat.place) : '',
    points: points + (placement && seat.place ? game.place.points(seat.place) : 0),
  };
}

export function standings(room: RoomDoc) {
  const table = new Map<string, { pid: string; name: string; points: number; done: number; rounds: number }>();
  for (const h of room.history) {
    for (const r of h.results) {
      const row = table.get(r.pid) ?? { pid: r.pid, name: r.name, points: 0, done: 0, rounds: 0 };
      row.name = r.name; row.points += r.points; row.done += r.done; row.rounds += 1;
      table.set(r.pid, row);
    }
  }
  return [...table.values()].sort((a, b) => b.points - a.points || b.done - a.done);
}

/** Gana el documento más nuevo; a igual versión, un criterio fijo para que todos coincidan. */
export const newer = (a: { v: number; by: string }, b: { v: number; by: string } | undefined) =>
  !b || a.v > b.v || (a.v === b.v && a.by > b.by);

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const newCode = () =>
  Array.from(crypto.getRandomValues(new Uint32Array(6)), (n) => ALPHABET[n % ALPHABET.length]).join('');
export const cleanCode = (s: string) =>
  s.toUpperCase().split('').filter((c) => ALPHABET.includes(c)).join('').slice(0, 6);

/**
 * Resultados de la ronda, del primero al último. Quien atrapa la snitch la gana
 * siempre: si sus puntos no alcanzan, se queda con uno más que el siguiente.
 */
export function roundResults(seats: Seat[], placement: boolean, game: Game, catcher?: string): Result[] {
  const all = seats.filter((s) => s.hand.length).map((s) => score(s, placement, game)).sort((a, b) => b.points - a.points || b.done - a.done);
  const hero = all.find((r) => r.pid === catcher);
  if (!hero) return all;
  const rest = all.filter((r) => r !== hero);
  return [{ ...hero, won: true, points: Math.max(hero.points, (rest[0]?.points ?? 0) + 1) }, ...rest];
}

/** Los que van primeros: más de uno si empatan también en condiciones cumplidas. */
export const leaders = <T extends { points: number; done: number }>(table: T[]): T[] =>
  table.filter((r) => r.points === table[0].points && r.done === table[0].done);
