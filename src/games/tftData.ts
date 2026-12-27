import type { Level } from '../domain/types';

/**
 * Datos del set actual. Los publica HydraRsw/lolbuilds en su GitHub Pages y se
 * renuevan cada 3 horas, así que al salir un set nuevo esta página cambia sola.
 */

export interface Step { n: number; level: Level }
export interface Champion {
  id: string; name: string; cost: number; icon: string; traits: string[];
  /** En partidas reales lleva sobre todo objetos defensivos. */
  tank: boolean;
  /** Objetos completos que más lleva, del más usado al menos. */
  items: Item[];
}
export interface Item { id: string; name: string; icon: string }
export interface Trait {
  id: string;
  name: string;
  icon: string;
  steps: Step[];
  champions: Champion[];
  /** Lo tiene un solo campeón. */
  unique: boolean;
  /** Cuenta niveles de estrella y no campeones (K/DA en el set 19). */
  stars: boolean;
}
export interface SetData { set: number; traits: Trait[]; champions: Champion[] }

interface RawTrait { apiName: string; name: string; icon: string; effects: { minUnits: number }[] | null }
interface RawChampion { apiName: string; name: string; cost: number; icon: string; traits: string[] }
interface RawItem { apiName: string; name: string; icon: string; composition?: string[] | null; tags?: string[] | null }
export interface RawSet { items?: RawItem[]; set: number; traits: RawTrait[]; champions: RawChampion[] }
export interface RawStats { results: { trait: string; places: number[] }[] }

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** Qué tan difícil es un umbral, según cuántos tableros reales llegan a él. */
function levelOf(share: number | null, n: number, stars: boolean): Level {
  let level: Level;
  if (share === null) level = n <= 2 ? 1 : n <= 4 ? 2 : n <= 7 ? 3 : 4;
  else level = share >= 0.12 ? 1 : share >= 0.045 ? 2 : share >= 0.005 ? 3 : 4;
  // Un trait vertical nunca es fácil aunque esté de moda, y uno corto no es una locura.
  if (!stars && n >= 6 && level < 3) level = 3;
  if (!stars && n <= 3 && level > 2) level = 2;
  return level;
}

/** Los objetos más usados de cada campeón. */
export interface RawItems { units: Record<string, { items: { itemName: string }[] }> }

const DEFENSIVE = /Gargoyle|SpiritVisage|Evenshroud|ProtectorsVow|Sunfire|Warmogs|Steadfast|DragonsClaw|Bramble|Redemption|Crownguard|AdaptiveHelm/;

export function buildSet(raw: RawSet, stats: RawStats | null, items: RawItems | null = null): SetData {
  // Solo lo que se fabrica con dos componentes normales: sin coronas, emblemas ni guantes que dan objetos al azar.
  const craftable = new Map((raw.items ?? [])
    .filter((i) => i.tags?.includes('core') && i.composition?.length === 2 && !i.composition.some((x) => /Spatula|FryingPan/.test(x)) && !/ThiefsGloves/.test(i.apiName))
    .map((i): [string, Item] => [i.apiName, { id: i.apiName, name: i.name, icon: i.icon }]));
  const itemsOf = (id: string) => (items?.units[id]?.items ?? []).flatMap((i) => craftable.get(i.itemName) ?? []);
  const isTank = (id: string) => (items?.units[id]?.items ?? []).filter((i) => DEFENSIVE.test(i.itemName)).length >= 5;
  const champions = raw.champions
    .filter((c) => c.traits.length > 0)
    .map((c): Champion => ({ id: c.apiName, name: c.name, cost: c.cost, icon: c.icon, traits: c.traits, tank: isTank(c.apiName), items: itemsOf(c.apiName) }));
  const games = new Map((stats?.results ?? []).map((r) => [r.trait, sum(r.places)]));
  const top = Math.max(0, ...games.values());

  const byId = new Map(raw.traits.map((t) => [t.apiName, t]));
  const traits: Trait[] = [];
  for (const t of byId.values()) {
    const members = champions.filter((c) => c.traits.includes(t.name));
    if (!members.length) continue;
    const unique = members.length === 1 && !t.effects?.length;
    // La fuente no trae umbrales para traits de un solo escalón: se activan con todos.
    const counts = t.effects?.length ? t.effects.map((e) => e.minUnits) : [members.length];
    const stars = Math.max(...counts) > members.length + 3;
    const seen = counts.map((_, i) => games.get(`${t.apiName}_${i + 1}`) ?? 0);
    const steps = counts.map((n, i): Step => {
      const share = top && sum(seen) ? sum(seen.slice(i)) / top : null;
      return { n, level: unique ? uniqueLevel(members[0].cost) : levelOf(share, n, stars) };
    });
    traits.push({ id: t.apiName, name: t.name, icon: t.icon, steps, champions: members, unique, stars });
  }
  return { set: raw.set, traits, champions };
}

const uniqueLevel = (cost: number): Level => (cost <= 3 ? 1 : cost === 4 ? 2 : cost === 5 ? 3 : 4);

const LIVE = 'https://hydrarsw.github.io/lolbuilds/data/';
const LOCAL = './data/';

async function json<T>(url: string): Promise<T> {
  const res = await fetch(url, { signal: AbortSignal.timeout(9000) });
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return res.json() as Promise<T>;
}

async function from(base: string): Promise<SetData> {
  const [raw, stats, items] = await Promise.all([
    json<RawSet>(`${base}tft-static-es_mx.json`),
    json<RawStats>(`${base}mt-traits.json`).catch(() => null),
    json<RawItems>(`${base}mt-uip.json`).catch(() => null),
  ]);
  const data = buildSet(raw, stats, items);
  if (data.traits.length < 10) throw new Error('Datos incompletos');
  return data;
}

export const loadSet = () => from(LIVE).catch(() => from(LOCAL));
