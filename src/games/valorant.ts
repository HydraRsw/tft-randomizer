import { pick, pickLevel, type Engine, type Rng } from '../domain/deal';
import type { Condition, Kind, Level, Options } from '../domain/types';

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
function weaponLevel(w: Weapon): Level {
  switch (w.category) {
    case 'Rifle': return w.cost >= 2900 ? 1 : 2;
    case 'SMG': return w.cost >= 1500 ? 2 : 3;
    case 'Sniper': return w.cost >= 4000 ? 2 : 3;
    case 'Sidearm': return 4;
    default: return 3;
  }
}

// Etiquetas compartidas: dos condiciones con la misma etiqueta no salen juntas.
const GUN = 'g:arma', SHIELD = 'g:escudo', ABILITY = 'g:habilidad', KILLS = 'g:bajas', SPIKE = 'g:spike', FIRST = 'g:primera', SOUND = 'g:sonido', KNIFE = 'g:cuchillo', CLUTCH = 'g:clutch', MVP = 'g:mvp';

type Text = { level: Level; title: string; detail: string; needs?: string[]; bans?: string[] };

const LIMITS: Text[] = [
  { level: 1, title: 'Sin escudo pesado', detail: 'Como mucho, escudo ligero.', needs: [SHIELD] },
  { level: 2, title: 'Sin escudos', detail: 'No compres ningún escudo en toda la partida.', needs: [SHIELD] },
  { level: 2, title: 'Sin definitiva', detail: 'No uses tu definitiva en toda la partida.', needs: [ABILITY] },
  { level: 3, title: 'Sin habilidades', detail: 'No uses ninguna habilidad, tampoco la definitiva.', needs: [ABILITY] },
  { level: 3, title: 'Sin mira', detail: 'Nunca apuntes con la mira: dispara siempre desde la cadera.', bans: ['cat:Sniper'] },
  { level: 4, title: 'Solo armas', detail: 'No compres escudos ni uses habilidades en toda la partida.', needs: [SHIELD, ABILITY] },
];

const GOALS: Text[] = [
  { level: 1, title: '10 bajas', detail: 'Termina la partida con 10 bajas o más.', needs: [KILLS] },
  { level: 1, title: '5 asistencias', detail: 'Termina la partida con 5 asistencias o más.' },
  { level: 1, title: 'Una primera baja', detail: 'Consigue la primera baja de una ronda.', needs: [FIRST] },
  { level: 1, title: 'Planta la Spike', detail: 'Plántala al menos una vez.', needs: [SPIKE] },
  { level: 2, title: '15 bajas', detail: 'Termina la partida con 15 bajas o más.', needs: [KILLS] },
  { level: 2, title: 'Tres primeras bajas', detail: 'Consigue la primera baja en 3 rondas distintas.', needs: [FIRST] },
  { level: 2, title: 'Planta 3 veces', detail: 'Planta la Spike en 3 rondas distintas.', needs: [SPIKE] },
  { level: 2, title: 'Triple baja', detail: 'Elimina a 3 rivales en una misma ronda.' },
  { level: 3, title: '20 bajas', detail: 'Termina la partida con 20 bajas o más.', needs: [KILLS] },
  { level: 3, title: 'Baja con cuchillo', detail: 'Elimina a un rival con el cuchillo.', needs: [KNIFE] },
  { level: 3, title: 'Gana un 1 contra 2', detail: 'Quédate solo contra 2 o más y gana la ronda.', needs: [CLUTCH] },
  { level: 3, title: 'MVP de tu equipo', detail: 'Termina con la mejor puntuación de combate de tu equipo.', needs: [MVP] },
  { level: 3, title: 'Planta 5 veces', detail: 'Planta la Spike en 5 rondas distintas.', needs: [SPIKE] },
  { level: 4, title: 'Seis primeras bajas', detail: 'Consigue la primera baja en 6 rondas distintas.', needs: [FIRST] },
  { level: 4, title: 'Gana un 1 contra 3', detail: 'Quédate solo contra 3 o más y gana la ronda.', needs: [CLUTCH] },
  { level: 4, title: 'Tres bajas con cuchillo', detail: 'Elimina a 3 rivales con el cuchillo en la partida.', needs: [KNIFE] },
  { level: 4, title: 'Ace', detail: 'Elimina a los 5 rivales en una misma ronda.' },
  { level: 4, title: 'MVP de la partida', detail: 'Termina con la mejor puntuación de combate de los dos equipos.', needs: [MVP] },
  { level: 4, title: '30 bajas', detail: 'Termina la partida con 30 bajas o más.', needs: [KILLS] },
];

const RULES: Text[] = [
  { level: 1, title: 'Comentarista', detail: 'Narra en voz alta todas tus bajas, como en un torneo.' },
  { level: 1, title: 'Buen compañero', detail: 'Cómprale un arma a alguien de tu equipo al menos 3 veces.' },
  { level: 2, title: 'Recarga compulsiva', detail: 'Recarga justo después de cada baja, pase lo que pase.' },
  { level: 2, title: 'Rodillas malas', detail: 'No te agaches en toda la partida.' },
  { level: 2, title: 'Primero en entrar', detail: 'En ataque, entra siempre antes que tu equipo al sitio.' },
  { level: 3, title: 'De segunda mano', detail: 'Desde la ronda 3, usa solo armas que recojas del suelo.', needs: [GUN] },
  { level: 3, title: 'Media parte en silencio', detail: 'Juega la primera mitad con el sonido del juego apagado.', needs: [SOUND] },
  { level: 4, title: 'Partida en silencio', detail: 'Juega toda la partida con el sonido del juego apagado.', needs: [SOUND] },
  { level: 4, title: 'Cuchillo de pistolas', detail: 'Juega las dos rondas de pistola solo con el cuchillo.' },
];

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

function makeWeapon(data: ValorantData, level: Level, rng: Rng): Condition | null {
  const options = data.weapons.filter((w) => weaponLevel(w) === level);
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
  const goals: Kind[] = o.rules ? ['goal', 'rule'] : [];
  const kinds = slot === 1 ? guns : slot === 2 ? [...bans, ...goals] : [...guns, ...bans, ...goals];
  // Los objetivos nunca se agotan: cubren los huecos de lo que esté apagado.
  return kinds.length ? kinds : ['goal'];
}

export const valorantEngine = (data: ValorantData): Engine => ({
  label: 'de Valorant',
  reel: data.agents.map((a) => a.name),
  draw(o, slot, _hand, rng) {
    const kind = pick(kindsFor(slot, o), rng);
    const level = pickLevel(o.mode, rng);
    switch (kind) {
      case 'agent': return makeAgent(data, rng);
      case 'weapon': return makeWeapon(data, level, rng);
      case 'banWeapon': return makeBan(data, level, rng);
      case 'limit': return fromList('limit', LIMITS, level, rng);
      case 'rule': return fromList('rule', RULES, level, rng);
      default: return fromList('goal', GOALS, level, rng);
    }
  },
});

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

export const loadValorant = () => live().catch(local).then(valorantEngine);
