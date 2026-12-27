import { pick, type Engine, type Rng } from '../domain/deal';
import type { Condition, Kind, Level, Options } from '../domain/types';
import { BY_TRAIT, FIGHTERS, FOR_ALL } from './smashFighters';
import { SMASH_BANS, SMASH_GLOBALS, SMASH_GOALS, SMASH_LIMITS, SMASH_RULES } from './smashTexts';
import type { Text } from './valorantTexts';

const PREFIX = 'smash:';
export const isFighter = (id: string) => id.startsWith(PREFIX);

/** Movimientos que menciona un texto, para que nunca se pida lo que otra condición prohíbe. */
export function movesIn(text: string): string[] {
  const out = new Set<string>();
  const add = (test: RegExp, ...tags: string[]) => { if (test.test(text)) tags.forEach((x) => out.add(`mv:${x}`)); };
  add(/smash(?! Art)/i, 'smash');
  add(/F-smash/i, 'fsmash'); add(/up smash/i, 'usmash'); add(/down smash/i, 'dsmash');
  add(/\b[nfbud]airs?\b|\baerials?\b|spike|\bfloat\b|combo aéreo|footstool/i, 'aerial');
  add(/\bnairs?\b/i, 'nair'); add(/\bfair\b/i, 'fair'); add(/\bbair\b/i, 'bair');
  add(/\bgrabs?\b|throw/i, 'grab');
  add(/\btilts?\b/i, 'tilt'); add(/\bjabs?\b/i, 'jab'); add(/dash attack/i, 'dash');
  add(/\b(side|up|down|neutral) b\b|special|counter|proyectil|command grab|hechizo|Buster Wolf|Power Geyser|Shoryuken|Electric|Arsène|Monado/i, 'special');
  add(/offstage|edgeguard|spike/i, 'offstage');
  add(/\bshields?\b|\bparr(y|ies)\b/i, 'shield');
  return [...out];
}

/** Todo salvo specials: esos cambian tanto entre personajes que van en el reto de cada uno. */
interface Move { name: string; badge: string; group: 'jab' | 'tilt' | 'dash' | 'smash' | 'aerial' | 'throw' | 'ledge' }
export const MOVES: Move[] = [
  { name: 'Jab', badge: 'Jab', group: 'jab' }, { name: 'F-tilt', badge: 'FT', group: 'tilt' }, { name: 'Up tilt', badge: 'UT', group: 'tilt' },
  { name: 'Down tilt', badge: 'DT', group: 'tilt' }, { name: 'Dash attack', badge: 'DA', group: 'dash' }, { name: 'F-smash', badge: 'FS', group: 'smash' },
  { name: 'Up smash', badge: 'US', group: 'smash' }, { name: 'Down smash', badge: 'DS', group: 'smash' }, { name: 'Nair', badge: 'Nair', group: 'aerial' },
  { name: 'Fair', badge: 'Fair', group: 'aerial' }, { name: 'Bair', badge: 'Bair', group: 'aerial' }, { name: 'Uair', badge: 'Uair', group: 'aerial' },
  { name: 'Dair', badge: 'Dair', group: 'aerial' }, { name: 'Forward throw', badge: 'FTh', group: 'throw' }, { name: 'Back throw', badge: 'BTh', group: 'throw' },
  { name: 'Up throw', badge: 'UTh', group: 'throw' }, { name: 'Down throw', badge: 'DTh', group: 'throw' }, { name: 'Ledge attack', badge: 'LA', group: 'ledge' },
];

type Spec = [level: Level, title: string, detail: (m: string) => string];
const CHALLENGES: Record<Move['group'], Spec[]> = {
  jab: [
    [1, '6 veces', (m) => `Conecta 6 ${m}s en la partida.`], [2, 'to combo', (m) => `Conecta un ${m} y sigue con otro golpe, 3 veces.`],
    [2, '12 veces', (m) => `Conecta 12 ${m}s en la partida.`], [3, 'KO', (m) => `Consigue un KO con ${m}.`], [3, 'to KO', (m) => `Consigue un KO justo después de un ${m}.`],
    [4, '2 KOs', (m) => `Consigue 2 KOs con ${m}.`], [4, 'shield break', (m) => `Rompe un shield con ${m}.`],
  ],
  tilt: [
    [1, '5 veces', (m) => `Conecta 5 ${m}s en la partida.`], [1, 'antiaéreo', (m) => `Golpea con ${m} a un rival que cae o salta hacia ti.`], [2, '10 veces', (m) => `Conecta 10 ${m}s en la partida.`],
    [2, 'dos seguidos', (m) => `Conecta 2 ${m}s seguidos en un combo.`], [3, 'KO', (m) => `Consigue un KO con ${m}.`], [3, 'to KO', (m) => `Consigue un KO justo después de un ${m}.`],
    [3, 'ledge trap', (m) => `Golpea con ${m} a un rival que sube del ledge, 2 veces.`], [4, '2 KOs', (m) => `Consigue 2 KOs con ${m}.`], [4, 'KO antes del 100', (m) => `Consigue un KO con ${m} antes del 100 %.`],
  ],
  dash: [
    [1, '4 veces', (m) => `Conecta 4 ${m}s en la partida.`], [2, 'KO', (m) => `Consigue un KO con ${m}.`], [2, 'punish', (m) => `Castiga 3 aterrizajes con ${m}.`],
    [3, 'tech chase', (m) => `Castiga un tech o un roll con ${m}, 2 veces.`], [3, 'KO antes del 120', (m) => `Consigue un KO con ${m} antes del 120 %.`], [4, '2 KOs', (m) => `Consigue 2 KOs con ${m}.`],
  ],
  smash: [
    [1, 'KO', (m) => `Consigue un KO con ${m}.`], [1, '3 veces', (m) => `Conecta 3 ${m}es en la partida.`], [2, '2 KOs', (m) => `Consigue 2 KOs con ${m}.`],
    [2, 'read', (m) => `Adivina un roll, un dodge o un tech y castígalo con ${m}.`], [2, 'KO antes del 90', (m) => `Consigue un KO con ${m} antes del 90 %.`],
    [3, 'cargado', (m) => `Consigue un KO con ${m} cargado del todo.`], [3, 'KO antes del 70', (m) => `Consigue un KO con ${m} antes del 70 %.`], [3, 'ledge trap KO', (m) => `Consigue un KO con ${m} a un rival que sube del ledge.`],
    [4, '3 KOs', (m) => `Consigue 3 KOs con ${m}.`], [4, 'KO antes del 50', (m) => `Consigue un KO con ${m} antes del 50 %.`], [4, 'sin fallar', (m) => `Consigue un KO con ${m} sin haber fallado ninguno en la partida.`],
  ],
  aerial: [
    [1, '5 veces', (m) => `Conecta 5 ${m}s en la partida.`], [1, 'to combo', (m) => `Conecta un ${m} y sigue con otro golpe.`], [2, 'KO', (m) => `Consigue un KO con ${m}.`],
    [2, 'dos seguidos', (m) => `Conecta 2 ${m}s seguidos en un combo.`], [2, 'out of shield', (m) => `Castiga con ${m} saliendo del shield, 3 veces.`], [3, '2 KOs', (m) => `Consigue 2 KOs con ${m}.`],
    [3, 'offstage', (m) => `Consigue un KO offstage con ${m}.`], [3, 'KO antes del 90', (m) => `Consigue un KO con ${m} antes del 90 %.`], [3, 'tres seguidos', (m) => `Conecta 3 ${m}s seguidos en un combo.`],
    [4, '3 KOs', (m) => `Consigue 3 KOs con ${m}.`], [4, 'KO antes del 60', (m) => `Consigue un KO con ${m} antes del 60 %.`], [4, '2 edgeguards', (m) => `Haz 2 edgeguards con ${m} que terminen en KO.`],
  ],
  throw: [
    [1, '3 veces', (m) => `Haz 3 ${m}s en la partida.`], [2, '6 veces', (m) => `Haz 6 ${m}s en la partida.`], [2, 'con pummel', (m) => `Haz al menos 2 pummels antes de cada ${m}, 3 veces.`],
    [3, 'shield grab', (m) => `Haz ${m} después de bloquear con shield, 4 veces.`], [3, 'to KO', (m) => `Consigue un KO justo después de un ${m}.`], [4, 'KO directo', (m) => `Consigue un KO con ${m}.`],
    [4, 'cadena', (m) => `Haz 3 ${m}s a un mismo rival en un solo stock tuyo.`],
  ],
  ledge: [
    [1, '2 veces', (m) => `Conecta 2 ${m}s en la partida.`], [2, '4 veces', (m) => `Conecta 4 ${m}s en la partida.`], [3, 'to KO', (m) => `Conecta un ${m} y consigue el KO con el siguiente golpe.`],
    [4, 'KO', (m) => `Consigue un KO con ${m}.`],
  ],
};

export function challengesOf(m: Move) {
  return CHALLENGES[m.group]
    // Down throw casi nunca hace KO por sí solo.
    .filter(([, title]) => !(m.name === 'Down throw' && title === 'KO directo'))
    .map(([level, title, detail]) => ({ level, title: `${m.name}: ${title}`, detail: detail(m.name.startsWith('F-') ? m.name : m.name.toLowerCase()) }));
}

const parse = (line: string) => {
  const [level, title, detail] = line.split(';');
  return { level: Number(level) as Level, title, detail };
};

export function fighterChallenges(index: number) {
  const [, name, traits, own] = FIGHTERS[index];
  // Little Mac casi no pega en el aire ni sale del escenario.
  const grounded = name === 'Little Mac';
  const ok = (x: { title: string; detail: string }) => !grounded || !movesIn(x.detail).some((t) => t === 'mv:aerial' || t === 'mv:offstage');
  return {
    own: own.map(parse),
    trait: [...traits].flatMap((t) => BY_TRAIT[t]).map(parse).filter(ok),
    all: FOR_ALL.map(parse).filter(ok),
  };
}
const FIGHTER_SETS = FIGHTERS.map((_, i) => fighterChallenges(i));

function makeFighter(level: Level, rng: Rng): Condition | null {
  const i = Math.floor(rng() * FIGHTERS.length);
  const [number, name] = FIGHTERS[i];
  const set = FIGHTER_SETS[i];
  const at = (xs: ReturnType<typeof parse>[]) => xs.filter((x) => x.level === level);
  const r = rng();
  // Primero lo propio, después lo de su tipo y al final lo que vale para cualquiera.
  const pools = [at(set.own), at(set.trait), at(set.all)];
  const pool = [pools[r < 0.5 ? 0 : r < 0.8 ? 1 : 2], ...pools].find((p) => p.length);
  if (!pool) return null;
  const c = pick(pool, rng);
  const pokemon = ['33', '34', '35'].includes(number) ? ' con Pokémon Trainer' : '';
  return {
    kind: 'agent', level, icon: '', badge: number, title: `${name}: ${c.title}`, detail: `Juega ${name}${pokemon}. ${c.detail}`,
    needs: [`${PREFIX}${number}`, ...movesIn(c.detail)], bans: name === 'Little Mac' ? ['mv:aerial', 'mv:offstage'] : [],
  };
}

const ALL_MOVES = MOVES.flatMap((m) => challengesOf(m).map((c): Condition => ({
  kind: 'weapon', icon: '', badge: m.badge, ...c, bans: [],
  needs: [`mov:${m.name}`, ...movesIn(`${m.name} ${c.detail}`)],
})));

const fromText = (kind: Kind, x: Text): Condition => ({
  kind, icon: '', ...x, bans: x.bans ?? [],
  // En lo que se prohíbe, nombrar un movimiento no es pedirlo.
  needs: [...new Set([...(x.needs ?? []), ...(kind === 'goal' || kind === 'rule' ? movesIn(x.detail).filter((m) => !x.bans?.includes(m)) : [])])],
});
const TEXTS: Partial<Record<Kind, Condition[]>> = {
  banWeapon: SMASH_BANS.map((x) => fromText('banWeapon', x)),
  limit: SMASH_LIMITS.map((x) => fromText('limit', x)),
  goal: SMASH_GOALS.map((x) => fromText('goal', x)),
  rule: SMASH_RULES.map((x) => fromText('rule', x)),
};

function kindsFor(slot: number, o: Options): Kind[] {
  if (slot === 0) return ['agent'];
  const moves: Kind[] = o.champions ? ['weapon'] : [];
  const bans: Kind[] = o.restrictions ? ['banWeapon', 'limit'] : [];
  const goals: Kind[] = o.rules ? ['goal', 'rule'] : [];
  const kinds = slot === 1 ? moves : slot === 2 ? [...bans, ...goals] : [...moves, ...bans, ...goals];
  return kinds.length ? kinds : ['goal'];
}

export const smashEngine: Engine = {
  label: 'de Smash Ultimate',
  reel: FIGHTERS.map(([, name]) => name),
  weights: { caos: [0, 0, 3, 7] },
  globals: SMASH_GLOBALS.map((x) => ({ ...fromText('goal', { ...x, level: 4 }), kind: 'global', level: 5 })),
  draw(o, slot, level, _hand, rng) {
    const kind = pick(kindsFor(slot, o), rng);
    if (kind === 'agent') return makeFighter(level, rng);
    const list = (kind === 'weapon' ? ALL_MOVES : TEXTS[kind]!).filter((c) => c.level === level);
    return list.length ? pick(list, rng) : null;
  },
};

export const loadSmash = async () => smashEngine;

/** Cuántas condiciones distintas hay, para el README y las pruebas. */
export const smashCount = () => ({
  personajes: FIGHTER_SETS.reduce((n, s) => n + s.own.length + s.trait.length + s.all.length, 0),
  movimientos: ALL_MOVES.length,
  otras: Object.values(TEXTS).reduce((n, xs) => n + xs!.length, 0),
  imposibles: SMASH_GLOBALS.length,
});
