import { Memory } from './domain/memory';
import type { GameId } from './domain/types';

/** Identidad de este navegador: permite recargar o volver sin perder el lugar. */
const get = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const set = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* modo privado */ } };

// ?perfil=2 abre un segundo jugador en el mismo navegador, para probar.
const suffix = new URLSearchParams(location.search).get('perfil') ?? '';

function id() {
  const key = `tftr.pid${suffix}`;
  const old = get(key);
  if (old) return old;
  const fresh = crypto.randomUUID().slice(0, 13);
  set(key, fresh);
  return fresh;
}

const guest = `Jugador ${100 + Math.floor(Math.random() * 900)}`;

export const me = {
  pid: id(),
  /** Nombre provisional para quien entra por un enlace sin haber escrito el suyo. */
  guest,
  get game(): GameId { const g = get('tftr.game'); return g === 'valorant' || g === 'swiftplay' || g === 'smash' ? g : 'tft'; },
  set game(v: GameId) { set('tftr.game', v); },
  /** Agentes de Valorant y personajes de Smash que este jugador dijo no tener. */
  get locked(): string[] { return (get(`tftr.locked${suffix}`) ?? '').split(',').filter(Boolean); },
  set locked(v: string[]) { set(`tftr.locked${suffix}`, v.join(',')); },
  get name() { return get(`tftr.name${suffix}`) ?? ''; },
  set name(v: string) { set(`tftr.name${suffix}`, v); },
};

/** Valorant y Swiftplay comparten recuerdo: sus retos se parecen. */
const slotOf = (game: GameId) => `tftr.visto.${game === 'swiftplay' ? 'valorant' : game}${suffix}`;

export function loadMemory(game: GameId): Memory {
  try { return new Memory(JSON.parse(get(slotOf(game)) ?? '[]')); } catch { return new Memory(); }
}
export const saveMemory = (game: GameId, memory: Memory) => set(slotOf(game), JSON.stringify(memory));

/** Cierto la primera vez que se pregunta por una ronda: evita anotarla dos veces al recargar. */
export function firstTime(round: string): boolean {
  const key = `tftr.ronda${suffix}`;
  if (get(key) === round) return false;
  set(key, round);
  return true;
}
