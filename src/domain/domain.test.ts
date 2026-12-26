import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildSet, type RawSet, type RawStats } from '../data/set';
import { DEFAULTS, dealAll, drawFor, fits } from './deal';
import { cleanCode, newCode, newer, score, seatOf } from './room';
import type { Mode, PlayerDoc, RoomDoc } from './types';

const read = <T,>(f: string) => JSON.parse(readFileSync(`public/data/${f}`, 'utf8')) as T;
const data = buildSet(read<RawSet>('tft-static-es_mx.json'), read<RawStats>('mt-traits.json'));
const rngOf = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const pids = Array.from({ length: 8 }, (_, i) => `p${i}`);

describe('datos', () => {
  it('no repite traits y reconoce los que cuentan estrellas', () => {
    expect(new Set(data.traits.map((t) => t.id)).size).toBe(data.traits.length);
    expect(data.traits.filter((t) => t.stars).map((t) => t.name)).toEqual(['K/DA']);
  });
  it('funciona sin estadísticas', () => {
    const plain = buildSet(read<RawSet>('tft-static-es_mx.json'), null);
    expect(() => dealAll(plain, DEFAULTS, pids, rngOf(1))).not.toThrow();
  });
});

describe('reparto', () => {
  for (const mode of ['chill', 'normal', 'caos'] as Mode[]) {
    it(`${mode}: manos completas, sin contradicciones ni traits principales repetidos`, () => {
      for (let seed = 0; seed < 60; seed++) {
        const hands = Object.values(dealAll(data, { ...DEFAULTS, mode, count: 4 }, pids, rngOf(seed)));
        expect(new Set(hands.map((h) => h[0].needs[0])).size).toBe(8);
        for (const h of hands) {
          expect(h).toHaveLength(4);
          h.forEach((c, i) => expect(fits(c, h.filter((_, j) => j !== i), data), JSON.stringify(h)).toBe(true));
        }
      }
    });
  }
  it('reparte aunque se apaguen todos los tipos extra', () => {
    const o = { ...DEFAULTS, count: 4, champions: false, restrictions: false, rules: false };
    const kinds = new Set(Object.values(dealAll(data, o, pids, rngOf(3))).flat().map((c) => c.kind));
    expect([...kinds].every((k) => ['trait', 'duo', 'unique'].includes(k))).toBe(true);
  });
  it('un cambio nunca devuelve la misma condición', () => {
    const rng = rngOf(9);
    const [hand] = Object.values(dealAll(data, DEFAULTS, ['a'], rng));
    for (let i = 0; i < 100; i++) {
      expect(drawFor(data, DEFAULTS, 0, hand.slice(1), new Set(), rng, hand[0].title).title).not.toBe(hand[0].title);
    }
  });
});

describe('sala', () => {
  const hand = Object.values(dealAll(data, DEFAULTS, ['a'], rngOf(5)))[0];
  const room = { round: 2, hands: { a: hand } } as unknown as RoomDoc;
  const player = { pid: 'a', name: 'A', round: 2, marks: { 0: 'ok', 1: 'fail' }, place: 1, swaps: {}, used: 1 } as unknown as PlayerDoc;

  it('puntúa lo cumplido más el puesto', () => {
    const base = { 1: 2, 2: 3, 3: 5, 4: 8 }[hand[0].level];
    expect(score(seatOf(room, player), true)).toMatchObject({ done: 1, total: 3, points: base + 8 });
    expect(score(seatOf(room, player), false).points).toBe(base);
  });
  it('ignora marcas de la ronda anterior', () => {
    expect(score(seatOf(room, { ...player, round: 1 }), true).points).toBe(0);
  });
  it('resuelve empates de versión igual en todos los navegadores', () => {
    const a = { v: 3, by: 'a' }, b = { v: 3, by: 'b' };
    expect([newer(a, b), newer(b, a), newer({ v: 4, by: 'a' }, b)]).toEqual([false, true, true]);
  });
  it('códigos', () => {
    expect(newCode()).toMatch(/^[A-Z2-9]{6}$/);
    expect(cleanCode(' abc-d2f9')).toBe('ABCD2F');
  });
});
