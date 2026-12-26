import { pick, pickLevel, type Engine, type Rng } from '../domain/deal';
import type { Condition, Kind, Level, Options } from '../domain/types';
import { SWIFTPLAY } from './swiftplayTexts';
import { GOALS, GUN, LIMITS, RULES, SKILLS, type SkillText, type Text } from './valorantTexts';

export interface Agent { id: string; name: string; role: string }
export interface Weapon { id: string; name: string; category: string; cost: number }
export interface ValorantData { agents: Agent[]; weapons: Weapon[] }

interface RawAgent { uuid: string; displayName: string; role: { displayName: string } | null }
interface RawWeapon { uuid: string; displayName: string; category: string; shopData: { cost: number } | null }

const MEDIA = 'https://media.valorant-api.com';
const face = (a: Agent) => `${MEDIA}/agents/${a.id}/displayicon.png`;
const photo = (w: Weapon) => `${MEDIA}/weapons/${w.id}/displayicon.png`;

export function buildValorant(agents: RawAgent[], weapons: RawWeapon[]): ValorantData {
  const seen = new Set<string>();
  return {
    agents: agents
      .filter((a) => a.role && !seen.has(a.displayName) && seen.add(a.displayName))
      .map((a) => ({ id: a.uuid, name: a.displayName, role: a.role!.displayName })),
    weapons: weapons
      .filter((w) => w.shopData)
      .map((w) => ({ id: w.uuid, name: w.displayName, category: w.category.split('::')[1], cost: w.shopData!.cost })),
  };
}

/** Más difícil cuanto más se aleja de los rifles que usa todo el mundo. */
function weaponLevel(w: Weapon, swift: boolean): Level {
  // En Swiftplay dan 4250 por ronda como mucho: para la Operator hay que ahorrar.
  if (swift && w.cost > 4250) return 3;
  switch (w.category) {
    case 'Rifle': return w.cost >= 2900 ? 1 : 2;
    case 'SMG': return w.cost >= 1500 ? 2 : 3;
    case 'Sniper': return w.cost >= 4000 ? 2 : 3;
    case 'Sidearm': return 4;
    default: return 3;
  }
}

interface Texts { limits: Text[]; goals: Text[]; rules: Text[]; skills: SkillText[] }
const STANDARD: Texts = { limits: LIMITS, goals: GOALS, rules: RULES, skills: SKILLS };

const fromList = (kind: Kind, list: Text[], level: Level, rng: Rng): Condition | null => {
  const options = list.filter((x) => x.level === level);
  return options.length ? { kind, icon: '', needs: [], bans: [], ...pick(options, rng) } : null;
};

function makeAgent(data: ValorantData, rng: Rng): Condition {
  const a = pick(data.agents, rng);
  return {
    kind: 'agent', level: 1, icon: face(a), needs: [a.id], bans: [],
    title: `Juega ${a.name}`, detail: `${a.role}. Tienes que elegirlo en la selección de agentes.`,
  };
}

/** Condiciones del rol o del agente que ya salió en la mano. */
function makeSkill(data: ValorantData, skills: SkillText[], level: Level, hand: Condition[], rng: Rng): Condition | null {
  const id = hand.find((c) => c.kind === 'agent')?.needs[0];
  const agent = data.agents.find((a) => a.id === id);
  if (!agent) return null;
  const options = skills.filter((s) => s.level === level && (s.agent ? s.agent === agent.name : s.role === agent.role));
  if (!options.length) return null;
  const { role, agent: only, ...text } = pick(options, rng);
  return {
    kind: 'skill', icon: face(agent), needs: [], bans: [], ...text,
    agents: data.agents.filter((a) => (only ? a.name === only : a.role === role)).map((a) => a.id),
  };
}

function makeWeapon(data: ValorantData, swift: boolean, level: Level, rng: Rng): Condition | null {
  const options = data.weapons.filter((w) => weaponLevel(w, swift) === level);
  if (!options.length) return null;
  const w = pick(options, rng);
  const side = w.category === 'Sidearm';
  return {
    kind: 'weapon', level, icon: photo(w), needs: [w.id, GUN, `cat:${w.category}`], bans: [],
    title: side ? `Solo ${w.name}` : `Tu arma: ${w.name}`,
    detail: side
      ? 'Es tu única arma de fuego en toda la partida.'
      : `Cómprala siempre que te alcance (${w.cost}). No uses otra arma principal.`,
  };
}

const FAMILIES: { level: Level; categories: string[]; title: string }[] = [
  { level: 1, categories: ['Sniper'], title: 'Nada de francotiradores' },
  { level: 1, categories: ['Shotgun'], title: 'Nada de escopetas' },
  { level: 2, categories: ['SMG'], title: 'Nada de subfusiles' },
  { level: 3, categories: ['Rifle'], title: 'Nada de rifles' },
  { level: 4, categories: ['Rifle', 'SMG'], title: 'Ni rifles ni subfusiles' },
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
  const options = [...families, ...single];
  return options.length ? pick(options, rng) : null;
}

function kindsFor(slot: number, o: Options): Kind[] {
  if (slot === 0) return ['agent'];
  const guns: Kind[] = o.champions ? ['weapon'] : [];
  const bans: Kind[] = o.restrictions ? ['banWeapon', 'limit'] : [];
  const goals: Kind[] = o.rules ? ['goal', 'rule', 'skill', 'skill'] : [];
  const kinds = slot === 1 ? guns : slot === 2 ? [...bans, ...goals] : [...guns, ...bans, ...goals];
  // Los objetivos nunca se agotan: cubren los huecos de lo que esté apagado.
  return kinds.length ? kinds : ['goal'];
}

const engineFor = (data: ValorantData, texts: Texts, swift: boolean): Engine => ({
  label: swift ? 'de Swiftplay' : 'de Valorant',
  reel: data.agents.map((a) => a.name),
  draw(o, slot, hand, rng) {
    const kind = pick(kindsFor(slot, o), rng);
    const level = pickLevel(o.mode, rng);
    switch (kind) {
      case 'agent': return makeAgent(data, rng);
      case 'weapon': return makeWeapon(data, swift, level, rng);
      case 'banWeapon': return makeBan(data, level, rng);
      case 'limit': return fromList('limit', texts.limits, level, rng);
      case 'rule': return fromList('rule', texts.rules, level, rng);
      case 'skill': return makeSkill(data, texts.skills, level, hand, rng);
      default: return fromList('goal', texts.goals, level, rng);
    }
  },
  clashes(all) {
    const id = all.find((c) => c.kind === 'agent')?.needs[0];
    return !!id && all.some((c) => c.agents && !c.agents.includes(id));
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
