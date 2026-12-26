import { useCallback, useEffect, useRef, useState } from 'react';
import { Home } from './components/Home';
import { Room } from './components/Room';
import { loadSet, type SetData } from './data/set';
import { DEFAULTS } from './domain/deal';
import { cleanCode, MAX_PLAYERS, newCode } from './domain/room';
import type { PlayerDoc } from './domain/types';
import { me } from './me';
import { RoomLink } from './net/room';

const codeInUrl = () => cleanCode(location.hash);

export const freshPlayer = (name: string): Omit<PlayerDoc, 'v' | 'by'> => ({
  pid: me.pid, name, joined: Date.now(), left: false, round: 0, marks: {}, place: null, swaps: {}, used: 0,
});

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function App() {
  const [data, setData] = useState<SetData | null>(null);
  const [dataError, setDataError] = useState(false);
  const [active, setActive] = useState<{ code: string; link: RoomLink } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [invite, setInvite] = useState(codeInUrl);
  const lock = useRef(false);

  const load = useCallback(() => {
    setDataError(false);
    loadSet().then(setData, () => setDataError(true));
  }, []);
  useEffect(load, [load]);

  const enter = useCallback(async (code: string, name: string, create: boolean) => {
    if (lock.current) return;
    lock.current = true;
    me.name = name;
    setError('');
    setBusy(create ? 'Creando la sala…' : 'Buscando la sala…');
    let link: RoomLink | null = null;
    try {
      link = await RoomLink.open(code, me.pid);
      const limit = Date.now() + 15_000;
      while (!link.synced && !(link.view().room && !create) && Date.now() < limit) await wait(100);
      const view = link.view();
      if (!view.online) throw new Error('No hay conexión con el servidor de salas. Revisa tu internet e inténtalo de nuevo.');
      if (create) {
        link.writeRoom({ host: me.pid, phase: 'lobby', round: 0, options: DEFAULTS, hands: {}, history: [], kicked: [] });
      } else {
        // El segundo servidor puede tardar un poco más en entregar la sala.
        for (let i = 0; i < 30 && !link.view().room; i++) await wait(100);
        const { room } = link.view();
        if (!room) throw new Error(`No existe la sala ${code}. Pide el código otra vez.`);
        await wait(700);
        if (room.kicked.includes(me.pid)) throw new Error('El anfitrión te sacó de esta sala.');
      }
      const now = link.view();
      const mine = now.players.find((p) => p.pid === me.pid);
      const others = now.players.filter((p) => !p.left && p.pid !== me.pid && !now.room?.kicked.includes(p.pid));
      if ((!mine || mine.left) && others.length >= MAX_PLAYERS) throw new Error('La sala ya tiene 8 jugadores.');
      if (!mine) link.writePlayer(freshPlayer(name));
      else if (mine.left || mine.name !== name) link.writePlayer({ ...mine, left: false, name });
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

  // Al recargar dentro de una sala se vuelve a entrar sin preguntar.
  useEffect(() => {
    if (codeInUrl().length === 6 && me.name && sessionStorage.getItem('tftr.in') === codeInUrl()) void enter(codeInUrl(), me.name, false);
  }, [enter]);
  useEffect(() => { if (active) sessionStorage.setItem('tftr.in', active.code); }, [active]);

  const exit = useCallback((message = '') => {
    setActive((a) => { a?.link.close(); return null; });
    sessionStorage.removeItem('tftr.in');
    history.replaceState(null, '', location.pathname + location.search);
    setInvite('');
    setError(message);
  }, []);

  if (active) return <Room code={active.code} link={active.link} data={data} onExit={exit} />;
  return (
    <Home
      data={data} dataError={dataError} onRetry={load} invite={invite} busy={busy} error={error}
      onCreate={(name) => void enter(newCode(), name, true)}
      onJoin={(code, name) => void enter(code, name, false)}
    />
  );
}
