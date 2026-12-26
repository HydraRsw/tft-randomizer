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
  get game(): GameId { const g = get('tftr.game'); return g === 'valorant' || g === 'swiftplay' ? g : 'tft'; },
  set game(v: GameId) { set('tftr.game', v); },
  /** Agentes de Valorant que este jugador dijo no tener. */
  get locked(): string[] { return (get(`tftr.locked${suffix}`) ?? '').split(',').filter(Boolean); },
  set locked(v: string[]) { set(`tftr.locked${suffix}`, v.join(',')); },
  get name() { return get(`tftr.name${suffix}`) ?? ''; },
  set name(v: string) { set(`tftr.name${suffix}`, v); },
};
