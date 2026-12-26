// Copia local de los datos de lolbuilds. Solo se usa si la fuente en vivo no responde.
import { writeFile } from 'node:fs/promises';
const BASE = 'https://raw.githubusercontent.com/HydraRsw/lolbuilds/gh-pages/data/';
for (const name of ['tft-static-es_mx.json', 'mt-traits.json']) {
  const res = await fetch(BASE + name);
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  let data = await res.json();
  if (name.startsWith('tft-static')) {
    data = {
      set: data.set,
      traits: data.traits.map(({ apiName, name, icon, effects }) => ({ apiName, name, icon, effects })),
      champions: data.champions.map(({ apiName, name, cost, traits, icon }) => ({ apiName, name, cost, traits, icon })),
    };
  }
  await writeFile(new URL(`../public/data/${name}`, import.meta.url), JSON.stringify(data));
}
