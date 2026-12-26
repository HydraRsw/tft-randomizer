import { useCallback, useEffect, useRef, useState } from 'react';
import { Home } from './components/Home';
import { Room } from './components/Room';
import { DEFAULTS } from './domain/deal';
import { cleanCode, newCode } from './domain/room';
import type { GameId, PlayerDoc } from './domain/types';
import { GAMES } from './games';
import { me } from './me';
import { RoomLink } from './net/room';

const codeInUrl = () => cleanCode(location.hash);

export const freshPlayer = (name: string): Omit<PlayerDoc, 'v' | 'by'> => ({
  pid: me.pid, name, joined: Date.now(), left: false, round: 0, marks: {}, place: null, swaps: {}, used: 0, locked: me.locked,
});

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function App() {
  const [active, setActive] = useState<{ code: string; link: RoomLink } | null>(null);
  const [busy, setBusy] = useState<string | null>(() => (codeInUrl().length === 6 ? 'Entrando a la sala…' : null));
  const [error, setError] = useState('');
  const [invite, setInvite] = useState(codeInUrl);
  const lock = useRef(false);

  const enter = useCallback(async (code: string, name: string, create: GameId | null) => {
    if (lock.current) return;
    lock.current = true;
    if (name !== me.guest) me.name = name;
    setError('');
    setBusy(create ? 'Creando la sala…' : 'Entrando a la sala…');
    let link: RoomLink | null = null;
    try {
      link = await RoomLink.open(code, me.pid);
      const limit = Date.now() + 15_000;
      if (create) while (!link.synced && Date.now() < limit) await wait(100);
      // Un servidor puede ir lento y ser justo el que tiene la sala: se espera a todos.
      else while (!link.view().room && !link.settled && Date.now() < limit) await wait(100);
      const view = link.view();
      if (!view.online) throw new Error('No hay conexión con el servidor de salas. Revisa tu internet e inténtalo de nuevo.');
      if (create) {
        link.writeRoom({ game: create, host: me.pid, phase: 'lobby', round: 0, options: DEFAULTS, hands: {}, history: [], kicked: [] });
      } else {
        for (let i = 0; i < 20 && !link.view().room; i++) await wait(100);
        const { room } = link.view();
        if (!room) throw new Error(`No existe la sala ${code}. Pide el código otra vez.`);
        await wait(700);
        if (room.kicked.includes(me.pid)) throw new Error('El anfitrión te sacó de esta sala.');
      }
      const now = link.view();
      const mine = now.players.find((p) => p.pid === me.pid);
      const others = now.players.filter((p) => !p.left && p.pid !== me.pid && !now.room?.kicked.includes(p.pid));
      const { max } = GAMES[now.room?.game ?? 'tft'];
      if ((!mine || mine.left) && others.length >= max) throw new Error(`La sala está llena: ya son ${max}.`);
      if (!mine) link.writePlayer(freshPlayer(name));
      else if (mine.left || (name !== me.guest && mine.name !== name)) {
        link.writePlayer({ ...mine, left: false, name: name === me.guest ? mine.name : name });
      }
      history.replaceState(null, '', `${location.pathname}${location.search}#${code}`);
      setActive({ code, link });
    } catch (e) {
      link?.close();
      setError((e as Error).message);
    } finally {
      lock.current = false;
      setBusy(null);
    }
  }, []);

  // Con el enlace se entra directo, sin formulario. También sirve para recargar.
  useEffect(() => {
    const code = codeInUrl();
    if (code.length === 6) void enter(code, me.name || me.guest, null);
    // Pegar otro enlace en una pestaña ya abierta solo cambia el #.
    const change = () => location.reload();
    addEventListener('hashchange', change);
    return () => removeEventListener('hashchange', change);
  }, [enter]);

  const exit = useCallback((message = '') => {
    setActive((a) => { a?.link.close(); return null; });
    history.replaceState(null, '', location.pathname + location.search);
    setInvite('');
    setError(message);
  }, []);

  if (active) return <Room code={active.code} link={active.link} onExit={exit} />;
  if (busy && invite.length === 6) {
    return <main className="joining"><h1>{invite}</h1><p role="status">{busy}</p></main>;
  }
  return (
    <Home
      invite={invite} busy={busy} error={error}
      onCreate={(name, game) => { setInvite(''); void enter(newCode(), name, game); }}
      onJoin={(code, name) => { setInvite(code); void enter(code, name, null); }}
    />
  );
}
