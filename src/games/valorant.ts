import { keysOf, ultimateKey, withKeys } from './abilityKeys';
import { pick, type Engine, type Rng } from '../domain/deal';
import type { Condition, Kind, Level, Options } from '../domain/types';
import { SWIFTPLAY } from './swiftplayTexts';
import { GLOBALS, GOALS, GUN, LIMITS, RULES, SKILLS, WEAPON, type SkillText, type Text } from './valorantTexts';
import { challengesFor } from './weaponChallenges';

export interface Agent {
  id: string; name: string; role: string;
  /** Tecla de cada habilidad, por nombre. */
  keys?: Record<string, string>;
}
export interface Weapon { id: string; name: string; category: string; cost: number }
export interface ValorantData { agents: Agent[]; weapons: Weapon[] }

interface RawAgent { uuid: string; displayName: string; role: { displayName: string } | null; abilities?: { slot: string; displayName: string }[] | null }
interface RawWeapon { uuid: string; displayName: string; category: string; shopData: { cost: number } | null }

const MEDIA = 'https://media.valorant-api.com';
const face = (a: Agent) => `${MEDIA}/agents/${a.id}/displayicon.png`;
const photo = (w: Weapon) => `${MEDIA}/weapons/${w.id}/displayicon.png`;

export function buildValorant(agents: RawAgent[], weapons: RawWeapon[]): ValorantData {
  const seen = new Set<string>();
  return {
    agents: agents
      .filter((a) => a.role && !seen.has(a.displayName) && seen.add(a.displayName))
      .map((a) => ({ id: a.uuid, name: a.displayName, role: a.role!.displayName, keys: keysOf(a.abilities) })),
    weapons: weapons
      .filter((w) => w.shopData)
      .map((w) => ({ id: w.uuid, name: w.displayName, category: w.category.split('::')[1], cost: w.shopData!.cost })),
  };
}

interface Texts { limits: Text[]; goals: Text[]; rules: Text[]; skills: SkillText[]; globals: Omit<Text, 'level'>[] }
const STANDARD: Texts = { limits: LIMITS, goals: GOALS, rules: RULES, skills: SKILLS, globals: GLOBALS };

const fromList = (kind: Kind, list: Text[], level: Level, rng: Rng): Condition | null => {
  const options = list.filter((x) => x.level === level);
  if (!options.length) return null;
  const text = pick(options, rng);
  return { kind, icon: '', needs: [], bans: [], ...text, detail: ultimateKey(text.detail) };
};

/** Un agente con un reto: propio si lo hay de esa dificultad, o de su rol. */
function makeAgent(data: ValorantData, skills: SkillText[], level: Level, rng: Rng): Condition | null {
  const a = pick(data.agents, rng);
  const at = skills.filter((s) => s.level === level);
  const own = at.filter((s) => s.agent === a.name);
  const role = at.filter((s) => s.role === a.role);
  const options = own.length && (!role.length || rng() < 0.65) ? own : role;
  if (!options.length) return null;
  const s = pick(options, rng);
  return {
    kind: 'agent', level, icon: face(a), needs: [a.id, ...(s.needs ?? [])], bans: s.bans ?? [],
    title: `${a.name}: ${s.title}`, detail: `Juega ${a.name} (${a.role}). ${withKeys(s.detail, a)}`,
  };
}

function makeWeapon(data: ValorantData, swift: boolean, level: Level, rng: Rng): Condition | null {
  const w = pick(data.weapons, rng);
  const options = challengesFor(w, swift).filter((c) => c.level === level);
  if (!options.length) return null;
  const c = pick(options, rng);
  return {
    kind: 'weapon', level, icon: photo(w), bans: [],
    needs: [w.id, WEAPON, `cat:${w.category}`, ...(w.cost > 2000 ? ['g:arma-cara'] : []), ...(w.cost > 1000 ? ['g:arma-media'] : []), ...(c.needs ?? [])],
    title: `${w.name}: ${c.title}`, detail: c.detail,
  };
}

const FAMILIES: { level: Level; categories: string[]; title: string }[] = [
  { level: 1, categories: ['Sniper'], title: 'Nada de francotiradores' },
  { level: 1, categories: ['Shotgun'], title: 'Nada de escopetas' },
  { level: 2, categories: ['SMG'], title: 'Nada de subfusiles' },
  { level: 3, categories: ['Rifle'], title: 'Nada de rifles' },
  { level: 4, categories: ['Rifle', 'SMG'], title: 'Ni rifles ni subfusiles' },
  { level: 4, categories: ['Rifle', 'Sniper'], title: 'Ni rifles ni francotiradores' },
  { level: 4, categories: ['Rifle', 'Heavy', 'Shotgun'], title: 'Solo subfusiles, francotiradores y pistolas' },
  { level: 4, categories: ['Rifle', 'SMG', 'Sniper'], title: 'Solo escopetas, pesadas y pistolas' },
];

function makeBan(data: ValorantData, level: Level, rng: Rng): Condition | null {
  const families = FAMILIES.filter((f) => f.level === level).map((f): Condition => ({
    kind: 'banWeapon', level, icon: '', needs: [GUN], bans: f.categories.map((c) => `cat:${c}`),
    title: f.title,
    detail: `No uses ${data.weapons.filter((w) => f.categories.includes(w.category)).map((w) => w.name).join(', ')}.`,
  }));
  const single = level !== 2 ? [] : data.weapons.filter((w) => w.category === 'Rifle' && w.cost >= 2900).map((w): Condition => ({
    kind: 'banWeapon', level, icon: photo(w), needs: [GUN], bans: [w.id],
    title: `Sin ${w.name}`, detail: `No puedes comprar ni recoger ${w.name}.`,
  }));
  const top = data.weapons.filter((w) => w.category === 'Rifle' && w.cost >= 2900);
  const pair: Condition[] = level !== 3 ? [] : [{
    kind: 'banWeapon', level, icon: '', needs: [GUN], bans: top.map((w) => w.id),
    title: 'Nada de rifles caros', detail: `No uses ${top.map((w) => w.name).join(', ')}.`,
  }];
  const options = [...families, ...single, ...pair];
  return options.length ? pick(options, rng) : null;
}

function kindsFor(slot: number, o: Options): Kind[] {
  if (slot === 0) return ['agent'];
  const guns: Kind[] = o.champions ? ['weapon'] : [];
  const bans: Kind[] = o.restrictions ? ['banWeapon', 'limit'] : [];
  const goals: Kind[] = o.rules ? ['goal', 'rule'] : [];
  const kinds = slot === 1 ? guns : slot === 2 ? [...bans, ...goals] : [...guns, ...bans, ...goals];
  // Los objetivos nunca se agotan: cubren los huecos de lo que esté apagado.
  return kinds.length ? kinds : ['goal'];
}

const engineFor = (data: ValorantData, texts: Texts, swift: boolean): Engine => ({
  label: swift ? 'de Swiftplay' : 'de Valorant',
  globals: texts.globals.map((t) => ({ kind: 'global', level: 5, icon: '', needs: [], bans: [], ...t })),
  reel: data.agents.map((a) => a.name),
  // En Caos manda la Locura.
  weights: { caos: [0, 0, 3, 7] },
  draw(o, slot, level, _hand, rng) {
    const kind = pick(kindsFor(slot, o), rng);
    switch (kind) {
      case 'agent': return makeAgent(data, texts.skills, level, rng);
      case 'weapon': return makeWeapon(data, swift, level, rng);
      case 'banWeapon': return makeBan(data, level, rng);
      case 'limit': return fromList('limit', texts.limits, level, rng);
      case 'rule': return fromList('rule', texts.rules, level, rng);
      default: return fromList('goal', texts.goals, level, rng);
    }
  },
});

export const valorantEngine = (data: ValorantData) => engineFor(data, STANDARD, false);
export const swiftplayEngine = (data: ValorantData) => engineFor(data, SWIFTPLAY, true);

/** valorant-api.com se actualiza con cada parche: agentes y armas nuevas aparecen solos. */
async function live(): Promise<ValorantData> {
  const get = async <T,>(path: string): Promise<T> => {
    const res = await fetch(`https://valorant-api.com/v1/${path}`, { signal: AbortSignal.timeout(9000) });
    if (!res.ok) throw new Error(`${path}: ${res.status}`);
    return (await res.json()).data;
  };
  const data = buildValorant(...await Promise.all([
    get<RawAgent[]>('agents?isPlayableCharacter=true&language=es-MX'),
    get<RawWeapon[]>('weapons?language=es-MX'),
  ]));
  if (data.agents.length < 20 || data.weapons.length < 10) throw new Error('Datos incompletos');
  return data;
}

async function local(): Promise<ValorantData> {
  const res = await fetch('./data/valorant.json');
  if (!res.ok) throw new Error(`valorant.json: ${res.status}`);
  return res.json();
}

// Los dos modos comparten agentes y armas: se piden una sola vez.
let data: Promise<ValorantData> | null = null;
const load = () => {
  data ??= live().catch(local).catch((e) => { data = null; throw e; });
  return data;
};

export const loadValorant = () => load().then(valorantEngine);
export const loadSwiftplay = () => load().then(swiftplayEngine);
