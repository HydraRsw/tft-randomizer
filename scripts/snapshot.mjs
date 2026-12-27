// Copia local de los datos de lolbuilds. Solo se usa si la fuente en vivo no responde.
import { writeFile } from 'node:fs/promises';
const BASE = 'https://raw.githubusercontent.com/HydraRsw/lolbuilds/gh-pages/data/';
for (const name of ['tft-static-es_mx.json', 'mt-traits.json', 'mt-uip.json']) {
  const res = await fetch(BASE + name);
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  let data = await res.json();
  if (name.startsWith('tft-static')) {
    data = {
      set: data.set,
      traits: data.traits.map(({ apiName, name, icon, effects }) => ({ apiName, name, icon, effects })),
      items: data.items.filter((i) => i.tags?.includes('core')).map(({ apiName, name, icon, composition, tags }) => ({ apiName, name, icon, composition, tags })),
      champions: data.champions.map(({ apiName, name, cost, traits, icon }) => ({ apiName, name, cost, traits, icon })),
    };
  }
  await writeFile(new URL(`../public/data/${name}`, import.meta.url), JSON.stringify(data));
}

const KEYS = { Grenade: 'C', Ability1: 'Q', Ability2: 'E', Ultimate: 'X', Passive: 'pasiva' };
const val = async (path) => (await (await fetch(`https://valorant-api.com/v1/${path}`)).json()).data;
const [agents, weapons] = await Promise.all([val('agents?isPlayableCharacter=true&language=es-MX'), val('weapons?language=es-MX')]);
await writeFile(new URL('../public/data/valorant.json', import.meta.url), JSON.stringify({
  agents: agents.filter((a) => a.role).map((a) => ({ id: a.uuid, name: a.displayName, role: a.role.displayName, keys: Object.fromEntries(a.abilities.filter((b) => KEYS[b.slot]).map((b) => [b.displayName.trim(), KEYS[b.slot]])) })),
  weapons: weapons.filter((w) => w.shopData).map((w) => ({ id: w.uuid, name: w.displayName, category: w.category.split('::')[1], cost: w.shopData.cost })),
}, null, 1));
