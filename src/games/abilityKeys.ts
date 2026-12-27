import type { Agent } from './valorant';

/** Teclas por defecto del juego. */
const KEYS: Record<string, string> = { Grenade: 'C', Ability1: 'Q', Ability2: 'E', Ultimate: 'X', Passive: 'pasiva' };

export const keysOf = (abilities: { slot: string; displayName: string }[] | null | undefined): Record<string, string> =>
  Object.fromEntries((abilities ?? []).filter((a) => KEYS[a.slot]).map((a) => [a.displayName.trim(), KEYS[a.slot]]));

/** Con qué lanza sus humos cada controlador. */
const SMOKES: Record<string, string[]> = {
  Brimstone: ['Humo Celestial'], Omen: ['Manto Oscuro'], Astra: ['Nebulosa'], Clove: ['Treta'], Miks: ['Campo Sonoro'],
  Harbor: ['Cúpula'], Viper: ['Nube Venenosa', 'Cortina Tóxica'],
};

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** «tu definitiva» → «tu definitiva (X)». Los orbes de definitiva se quedan igual. */
export const ultimateKey = (text: string) => text.replace(/\b(tu|la) definitiva\b/g, '$& (X)');

/** Pone la tecla junto a cada habilidad del agente: «Orbe Curativo (E)». */
export function withKeys(text: string, agent: Agent): string {
  const keys = agent.keys ?? {};
  // De más largo a más corto, y de una pasada, para no marcar un nombre dentro de otro.
  const names = Object.keys(keys).sort((a, b) => b.length - a.length);
  const named = names.length
    ? text.replace(new RegExp(`(?<![\\p{L}])(${names.map(escape).join('|')})(?![\\p{L}])`, 'gu'), (n) => `${n} (${keys[n]})`)
    : text;
  if (named !== text) return ultimateKey(named);
  const smoke = [...new Set((SMOKES[agent.name] ?? []).map((n) => keys[n]).filter(Boolean))].sort((a, b) => 'CQEX'.indexOf(a) - 'CQEX'.indexOf(b));
  return ultimateKey(smoke.length ? text.replace(/\bhumos?\b/, `$& (${smoke.join(' o ')})`) : text);
}
