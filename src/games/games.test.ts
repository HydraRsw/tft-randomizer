import { readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEFAULTS, POINTS, dealAll, drawFor, fits } from '../domain/deal';
import { Memory } from '../domain/memory';
import { cleanCode, leaders, newCode, newer, roundResults, score, seatOf } from '../domain/room';
import type { Mode, PlayerDoc, RoomDoc } from '../domain/types';
import { GAMES } from '.';
import { withKeys } from './abilityKeys';
import { FIGHTERS } from './smashFighters';
import { MOVES, challengesOf, fighterChallenges, smashCount, smashEngine } from './smash';
import { tftEngine } from './tft';
import { buildSet, type RawSet, type RawItems, type RawStats } from './tftData';
import { swiftplayEngine, valorantEngine, type ValorantData } from './valorant';
import { CHANGES, SWIFTPLAY } from './swiftplayTexts';
import { GLOBALS, GOALS, LIMITS, RULES, SKILLS } from './valorantTexts';
import { challengesFor } from './weaponChallenges';

const read = <T,>(f: string) => JSON.parse(readFileSync(`public/data/${f}`, 'utf8')) as T;
const data = buildSet(read<RawSet>('tft-static-es_mx.json'), read<RawStats>('mt-traits.json'), read<RawItems>('mt-uip.json'));
const tft = tftEngine(data);
const raw = read<ValorantData>('valorant.json');
const valorant = valorantEngine(raw);
const swift = swiftplayEngine(raw);
const rngOf = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
// Las pruebas de las manos van sin el reto global, que tiene las suyas.
const BASE = { ...DEFAULTS, global: false };
const pids = Array.from({ length: 8 }, (_, i) => ({ pid: `p${i}` }));

describe('datos', () => {
  it('no repite traits y reconoce los que cuentan estrellas', () => {
    expect(new Set(data.traits.map((t) => t.id)).size).toBe(data.traits.length);
    expect(data.traits.filter((t) => t.stars).map((t) => t.name)).toEqual(['K/DA']);
  });
  it('funciona sin estadísticas', () => {
    const plain = buildSet(read<RawSet>('tft-static-es_mx.json'), null);
    expect(() => dealAll(tftEngine(plain), BASE, pids, rngOf(1))).not.toThrow();
  });
});

describe('reparto', () => {
  for (const [name, engine, n] of [['tft', tft, 8], ['valorant', valorant, 10], ['swiftplay', swift, 10], ['smash', smashEngine, 8]] as const) {
    for (const mode of ['chill', 'normal', 'caos', 'infierno'] as Mode[]) {
      it(`${name} ${mode}: manos completas, sin contradicciones ni principales repetidas`, () => {
        const all = Array.from({ length: n }, (_, i) => ({ pid: `p${i}` }));
        for (let seed = 0; seed < 60; seed++) {
          const hands = Object.values(dealAll(engine, { ...BASE, mode, count: 4 }, all, rngOf(seed)));
          expect(new Set(hands.map((h) => h[0].needs[0])).size).toBe(n);
          for (const h of hands) {
            expect(h).toHaveLength(4);
            h.forEach((c, i) => expect(fits(engine, c, h.filter((_, j) => j !== i)), JSON.stringify(h)).toBe(true));
          }
        }
      });
    }
  }
  it('no obliga a activar un trait prohibido', () => {
    const t = (n: string) => data.traits.find((x) => x.name === n)!;
    const want = (n: string, k: number) => ({ kind: 'trait', level: 3, title: n, detail: '', icon: '', needs: [t(n).id], bans: [], counts: [k] }) as const;
    const ban = (n: string) => ({ kind: 'banTrait', level: 2, title: `no ${n}`, detail: '', icon: '', needs: [], bans: [t(n).id] }) as const;
    const c = (x: object) => x as import('../domain/types').Condition;
    // Pentakill tiene 7 campeones y dos son Coloso, que se activa con 2.
    expect(fits(tft, c(ban('Coloso')), [c(want('Pentakill', 7))])).toBe(false);
    expect(fits(tft, c(ban('Coloso')), [c(want('Pentakill', 5))])).toBe(true);
  });
  it('tft: nunca pide de carry ni de MVP a un tanque', () => {
    const tanks = data.champions.filter((c) => c.tank);
    expect(tanks.length).toBeGreaterThan(10);
    expect(tanks.map((c) => c.name)).toContain('Leona');
    expect(data.champions.find((c) => c.name === 'Jinx')!.tank).toBe(false);
    const rng = rngOf(4);
    for (let i = 0; i < 150; i++) for (const c of dealAll(tft, { ...BASE, mode: 'infierno' }, [{ pid: 'a' }], rng).a) {
      if (/^(Relevo|Dupla)|MVP$/.test(c.title)) for (const t of tanks) expect(c.needs).not.toContain(t.id);
    }
  });
  it('tft: las builds usan objetos fabricables, distintos y propios del campeón', () => {
    const rng = rngOf(6);
    const seen = new Set<number>();
    for (const mode of ['chill', 'normal', 'infierno'] as Mode[]) for (let i = 0; i < 250; i++) for (const c of dealAll(tft, { ...BASE, mode }, [{ pid: 'a' }], rng).a) {
      if (c.kind !== 'items') continue;
      seen.add(c.level);
      const names = c.images!.map((x) => x.alt);
      expect(new Set(names).size).toBe(Math.min(c.level, 3));
      for (const n of names) { expect(c.detail).toContain(n); expect(n).not.toMatch(/Emblema|Corona|Guantes de Ladrón|Radiante/); }
    }
    expect([...seen].sort()).toEqual([1, 2, 3, 4]);
  });
  it('tft: lo prohibido lo dice claro y ninguna otra condición pide esas fichas', () => {
    const rng = rngOf(12);
    let n = 0;
    for (const mode of ['normal', 'caos', 'infierno'] as Mode[]) for (let i = 0; i < 300; i++) {
      const hand = dealAll(tft, { ...BASE, mode, count: 4 }, [{ pid: 'a' }], rng).a;
      for (const ban of hand.filter((c) => c.kind === 'banTrait')) {
        n++;
        expect(ban.detail).toMatch(/no puedes meter fichas de .+ ni activar/);
        const banned = data.traits.filter((t) => ban.bans.includes(t.id));
        const asked = hand.flatMap((c) => c.needs).map((x) => x.replace('pronto:', ''));
        for (const t of banned) expect(t.champions.filter((c) => asked.includes(c.id))).toEqual([]);
      }
    }
    expect(n).toBeGreaterThan(50);
  });
  it('tft: las manos caben en un tablero aunque se apague todo', () => {
    const o = { ...BASE, count: 4, champions: false, restrictions: false, rules: false };
    const rng = rngOf(8);
    for (const mode of ['chill', 'normal', 'caos', 'infierno'] as Mode[]) for (let i = 0; i < 40; i++) expect(() => dealAll(tft, { ...o, mode }, pids, rng)).not.toThrow();
  });
  it('tft: en Locura casi todo es dinámico, no solo 3 estrellas', () => {
    for (const mode of ['caos', 'infierno'] as Mode[]) {
      const rng = rngOf(21);
      const memory = new Memory();
      const seconds = Array.from({ length: 40 }, () => Object.values(dealAll(tft, { ...BASE, mode }, pids, rng, memory)).map((h) => h[1])).flat();
      const stars = seconds.filter((c) => /3 estrellas/.test(c.title)).length / seconds.length;
      expect(stars, mode).toBeLessThan(0.2);
      expect(seconds.filter((c) => c.kind === 'feat').length / seconds.length, mode).toBeGreaterThan(0.55);
    }
  });
  it('caos es claramente más difícil que normal', () => {
    for (const engine of [tft, valorant, swift, smashEngine]) {
      const mean = (mode: Mode) => {
        const all = Array.from({ length: 150 }, (_, s) => dealAll(engine, { ...BASE, mode }, [{ pid: 'a' }], rngOf(s)).a.slice(1)).flat();
        return all.reduce((n, x) => n + x.level, 0) / all.length;
      };
      expect(mean('caos')).toBeGreaterThan(mean('normal') + 0.9);
    }
  });
  it('las condiciones de agente y rol existen y cubren a los 30', () => {
    for (const s of SKILLS) expect(raw.agents.some((a) => (s.agent ? a.name === s.agent : a.role === s.role)), s.title).toBe(true);
    for (const a of raw.agents) expect(SKILLS.some((s) => s.agent === a.name), a.name).toBe(true);
    const titles = [...LIMITS, ...GOALS, ...RULES, ...SKILLS].map((x) => x.title);
    expect(new Set(titles).size).toBe(titles.length);
  });
  it('swiftplay: cada ajuste corresponde a un texto y nada pide más de 9 rondas', () => {
    const base = [...LIMITS, ...GOALS, ...RULES, ...SKILLS, ...GLOBALS].map((x) => x.title);
    for (const t of Object.keys(CHANGES)) expect(base, t).toContain(t);
    const all = [...SWIFTPLAY.limits, ...SWIFTPLAY.goals, ...SWIFTPLAY.rules, ...SWIFTPLAY.skills];
    expect(new Set(all.map((x) => x.title)).size).toBe(all.length);
    for (const x of all) for (const [, n] of x.detail.matchAll(/(\d+) rondas/g)) expect(Number(n), x.title).toBeLessThanOrEqual(5);
  });
  it('todo agente y toda arma tienen reto en cada dificultad, sin repetirse', () => {
    for (const texts of [SKILLS, SWIFTPLAY.skills]) {
      for (const a of raw.agents) for (const level of [1, 2, 3, 4]) {
        expect(texts.some((s) => s.level === level && (s.agent === a.name || s.role === a.role)), `${a.name} ${level}`).toBe(true);
      }
    }
    for (const fast of [false, true]) for (const w of raw.weapons) {
      const all = challengesFor(w, fast);
      expect(new Set(all.map((c) => c.level)).size, w.name).toBe(4);
      expect(new Set(all.map((c) => c.title)).size, w.name).toBe(all.length);
    }
  });
  it('no pide un reto con un arma prohibida', () => {
    for (let seed = 0; seed < 300; seed++) {
      for (const h of [dealAll(valorant, { ...BASE, count: 4 }, [{ pid: 'a' }], rngOf(seed)).a]) {
        const gun = h.find((c) => c.kind === 'weapon');
        const ban = h.find((c) => c.kind === 'banWeapon');
        if (gun && ban) expect(ban.bans.some((b) => gun.needs.includes(b))).toBe(false);
      }
    }
  });
  it('caos en valorant trae más Locura que Difícil, e infierno solo Locura', () => {
    for (const engine of [valorant, swift]) {
      const levels = (mode: Mode) => {
        const n = [0, 0, 0, 0];
        const rng = rngOf(11);
        for (let s = 0; s < 400; s++) dealAll(engine, { ...BASE, mode }, [{ pid: 'a' }], rng).a.forEach((c) => n[c.level - 1]++);
        return n;
      };
      const caos = levels('caos');
      expect(caos[3]).toBeGreaterThan(caos[2] * 1.5);
      expect(caos[0] + caos[1]).toBe(0);
      expect(levels('infierno').slice(0, 3)).toEqual([0, 0, 0]);
    }
  });
  it('con memoria no repite retos ni familias en partidas seguidas', () => {
    for (const mode of ['caos', 'infierno'] as Mode[]) {
      const rng = rngOf(7);
      let memory = new Memory();
      const thirds: string[] = [];
      const sound: number[] = [];
      for (let game = 0; game < 12; game++) {
        const five = Array.from({ length: 5 }, (_, i) => ({ pid: `p${i}` }));
        const hands = Object.values(dealAll(valorant, { ...BASE, mode }, five, rng, memory));
        memory = new Memory(JSON.parse(JSON.stringify(memory))); // como al guardar y volver
        hands.forEach((h) => thirds.push(h[2].title));
        if (hands.flat().some((c) => c.needs.includes('g:sonido'))) sound.push(game);
      }
      // 6 partidas de 5 jugadores sin repetir ni una tercera condición.
      expect(new Set(thirds.slice(0, 30)).size, mode).toBe(30);
      for (let i = 1; i < sound.length; i++) expect(sound[i] - sound[i - 1]).toBeGreaterThan(2);
    }
  });
  it('el reto imposible es el mismo para todos, va al final y nunca choca con la mano', () => {
    for (const [engine, n] of [[tft, 8], [valorant, 10], [swift, 10], [smashEngine, 8]] as const) {
      expect(new Set(engine.globals.map((g) => g.title)).size).toBe(engine.globals.length);
      const all = Array.from({ length: n }, (_, i) => ({ pid: `p${i}` }));
      for (const global of engine.globals) for (const mode of ['chill', 'normal', 'caos', 'infierno'] as Mode[]) {
        const hands = Object.values(dealAll({ ...engine, globals: [global] }, { ...DEFAULTS, mode, count: 4 }, all, rngOf(5)));
        for (const h of hands) {
          expect(h).toHaveLength(5);
          expect(h[4]).toBe(global);
          h.forEach((c, i) => expect(fits(engine, c, h.filter((_, j) => j !== i)), JSON.stringify(h)).toBe(true));
        }
      }
    }
  });
  it('los imposibles rotan: no se repite ninguno hasta que salen todos', () => {
    for (const engine of [tft, valorant, swift, smashEngine]) {
      const memory = new Memory();
      const rng = rngOf(3);
      const seen = Array.from({ length: engine.globals.length }, () => dealAll(engine, DEFAULTS, pids, rng, memory).p0.at(-1)!.title);
      expect(new Set(seen).size).toBe(engine.globals.length);
    }
  });
  it('toda habilidad nombrada en un reto de agente lleva su tecla', () => {
    const lines: string[] = [];
    for (const texts of [SKILLS, SWIFTPLAY.skills]) for (const s of texts) {
      for (const a of raw.agents.filter((x) => (s.agent ? x.name === s.agent : x.role === s.role))) {
        const out = withKeys(s.detail, a);
        lines.push(`${a.name}: ${out}`);
        for (const [name, key] of Object.entries(a.keys!)) if (s.agent && new RegExp(`${name}(?! \\(|\\p{L})`, 'u').test(out)) expect.fail(`${out} (${name}=${key})`);
        expect(out).not.toMatch(/\) \(/);
        if (/humo/.test(s.detail) && a.role === 'Controlador') expect(out).toMatch(/\([QE]( o E)?\)/);
      }
    }
    expect(lines).toContain('Sage: Cura a un compañero con Orbe Curativo (E) en 4 rondas.');
    expect(lines).toContain('Viper: Elimina a un rival disparando a través de uno de tus humos (Q o E).');
    if (process.env.VER) writeFileSync('/tmp/k.txt', [...new Set(lines)].join('\n'));
  });
  it('smash: 89 personajes, retos en cada dificultad y más de 1000 condiciones', () => {
    expect(FIGHTERS).toHaveLength(89);
    expect(new Set(FIGHTERS.map((f) => f[0])).size).toBe(89);
    FIGHTERS.forEach(([, name], i) => {
      const { own, trait, all } = fighterChallenges(i);
      const every = [...own, ...trait, ...all];
      expect(new Set(every.map((x) => x.level)).size, name).toBe(4);
      expect(new Set(every.map((x) => x.title)).size, name).toBe(every.length);
      for (const x of every) expect([x.title, x.detail].every(Boolean), `${name} ${x.title}`).toBe(true);
    });
    for (const m of MOVES) expect(new Set(challengesOf(m).map((c) => c.level)).size, m.name).toBeGreaterThanOrEqual(3);
    const n = smashCount();
    if (process.env.VER) writeFileSync('/tmp/n.txt', JSON.stringify(n));
    expect(n.personajes + n.movimientos + n.otras).toBeGreaterThan(1000);
  });
  it('nunca da un agente que el jugador no tiene', () => {
    const free = raw.agents.slice(0, 5).map((a) => a.id);
    const locked = raw.agents.slice(5).map((a) => a.id);
    for (let seed = 0; seed < 50; seed++) {
      expect(free).toContain(dealAll(valorant, BASE, [{ pid: 'a', locked }], rngOf(seed)).a[0].needs[0]);
    }
  });
  it('valorant reparte 4 condiciones aunque solo queden objetivos', () => {
    const o = { ...BASE, count: 4, mode: 'caos' as Mode, champions: false, restrictions: false, rules: false };
    for (let seed = 0; seed < 50; seed++) expect(Object.values(dealAll(valorant, o, pids, rngOf(seed))).every((h) => h.length === 4)).toBe(true);
  });
  it('reparte aunque se apaguen todos los tipos extra', () => {
    const o = { ...BASE, count: 4, champions: false, restrictions: false, rules: false };
    const kinds = new Set(Object.values(dealAll(tft, o, pids, rngOf(3))).flat().map((c) => c.kind));
    expect([...kinds].every((k) => ['trait', 'duo', 'unique', 'feat'].includes(k))).toBe(true);
  });
  it('un cambio nunca devuelve la misma condición', () => {
    const rng = rngOf(9);
    const [hand] = Object.values(dealAll(tft, BASE, [{ pid: 'a' }], rng));
    for (let i = 0; i < 100; i++) {
      expect(drawFor(tft, BASE, 0, hand.slice(1), { taken: new Set(), avoid: hand[0].title }, rng).title).not.toBe(hand[0].title);
    }
  });
});

describe('sala', () => {
  const hand = Object.values(dealAll(tft, BASE, [{ pid: 'a' }], rngOf(5)))[0];
  const room = { round: 2, hands: { a: hand } } as unknown as RoomDoc;
  const player = { pid: 'a', name: 'A', round: 2, marks: { 0: 'ok', 1: 'fail' }, place: 1, swaps: {}, used: 1 } as unknown as PlayerDoc;

  it('puntúa lo cumplido más el puesto', () => {
    const base = POINTS[hand[0].level];
    expect(score(seatOf(room, player), true, GAMES.tft)).toMatchObject({ done: 1, total: 3, points: base + 8 });
    expect(score(seatOf(room, player), false, GAMES.tft).points).toBe(base);
  });
  it('en valorant solo suma ganar', () => {
    const p = (place: number) => score(seatOf(room, { ...player, marks: {}, place }), true, GAMES.valorant).points;
    expect([p(1), p(2)]).toEqual([5, 0]);
  });
  it('el imposible suma 100 y no cuenta como condición normal', () => {
    const h = [...hand, tft.globals[0]];
    const r = { round: 2, hands: { a: h } } as unknown as RoomDoc;
    const won = score(seatOf(r, { ...player, marks: { 3: 'ok' }, place: null }), true, GAMES.tft);
    expect(won).toMatchObject({ points: 100, done: 0, total: 3, bonus: true });
  });
  it('la snitch gana la ronda aunque otro tenga más puntos', () => {
    const h = [...hand, tft.globals[0]];
    const seat = (pid: string, marks: object, place: number) => ({ pid, name: pid, hand: h, marks, place, used: 0 }) as unknown as ReturnType<typeof seatOf>;
    const seats = [seat('a', { 0: 'ok', 1: 'ok', 2: 'ok' }, 1), seat('b', { 3: 'ok' }, 8)];
    const [first, second] = roundResults(seats, true, GAMES.tft, 'b');
    expect([first.pid, first.won, second.pid]).toEqual(['b', true, 'a']);
    expect(first.points).toBeGreaterThan(second.points);
    expect(roundResults(seats, false, GAMES.tft).some((x) => x.won)).toBe(false);
  });
  it('el empate se rompe por condiciones cumplidas', () => {
    const row = (points: number, done: number) => ({ points, done });
    expect(leaders([row(9, 3), row(9, 2)])).toHaveLength(1);
    expect(leaders([row(9, 3), row(9, 3), row(4, 3)])).toHaveLength(2);
  });
  it('ignora marcas de la ronda anterior', () => {
    expect(score(seatOf(room, { ...player, round: 1 }), true, GAMES.tft).points).toBe(0);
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
