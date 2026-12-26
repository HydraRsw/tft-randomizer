import { useEffect, useState } from 'react';
import type { SetData } from '../data/set';
import { dealAll, dealHand, drawFor } from '../domain/deal';
import { MAX_PLAYERS, score, seatOf, standings, type Seat } from '../domain/room';
import type { Mark, PlayerDoc, RoomDoc } from '../domain/types';
import { me } from '../me';
import type { RoomLink, View } from '../net/room';
import { Card, MiniCard } from './Card';
import { Legal } from './Home';
import { Modal } from './Modal';
import { OptionsForm } from './OptionsForm';

const AWAY = 100_000;

function useView(link: RoomLink) {
  const [view, setView] = useState<View>(() => link.view());
  useEffect(() => link.subscribe(setView), [link]);
  // La ausencia no genera mensajes: hay que mirar el reloj.
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 15_000); return () => clearInterval(t); }, []);
  return view;
}

export function Room({ code, link, data, onExit }: { code: string; link: RoomLink; data: SetData | null; onExit: (message?: string) => void }) {
  const { room, players, seen, online } = useView(link);
  const [copied, setCopied] = useState('');
  const [ask, setAsk] = useState<null | 'leave' | 'close' | { kick: PlayerDoc }>(null);

  const kicked = room?.kicked.includes(me.pid) ?? false;
  useEffect(() => { if (kicked) onExit('El anfitrión te sacó de la sala.'); }, [kicked, onExit]);
  if (!room) return null;

  const here = players.filter((p) => !p.left && !room.kicked.includes(p.pid)).slice(0, MAX_PLAYERS);
  const mine = players.find((p) => p.pid === me.pid);
  const isHost = room.host === me.pid;
  const host = here.find((p) => p.pid === room.host);
  const away = (pid: string) => pid !== me.pid && Date.now() - (seen[pid] ?? 0) > AWAY;
  const hostGone = !isHost && (!host || away(room.host));
  const seats = here.map((p) => seatOf(room, p));
  const mySeat = seats.find((s) => s.pid === me.pid);
  const inRound = room.phase !== 'lobby';

  const setRoom = (patch: Partial<RoomDoc>) => link.writeRoom({ ...room, ...patch });
  /** Escribe en el documento de un jugador, descartando lo de rondas anteriores. */
  const setPlayer = (pid: string, patch: (p: PlayerDoc) => Partial<PlayerDoc>) => {
    const p = players.find((x) => x.pid === pid);
    if (!p) return;
    const base = p.round === room.round ? p : { ...p, round: room.round, marks: {}, place: null, swaps: {}, used: 0 };
    link.writePlayer({ ...base, ...patch(base) });
  };

  const deal = () => data && setRoom({
    phase: 'playing', round: room.round + 1, hands: dealAll(data, room.options, here.map((p) => p.pid)),
  });
  const mainTraits = (skip?: string) => new Set(seats.filter((s) => s.pid !== skip && s.hand[0]).map((s) => s.hand[0].needs[0]));
  const dealLate = (pid: string) => data && setRoom({
    hands: { ...room.hands, [pid]: dealHand(data, room.options, mainTraits()) },
  });
  const swap = (i: number) => {
    if (!data || !mySeat || mySeat.used >= room.options.rerolls) return;
    const others = mySeat.hand.filter((_, j) => j !== i);
    const next = drawFor(data, room.options, i, others, mainTraits(me.pid), Math.random, mySeat.hand[i].title);
    setPlayer(me.pid, (p) => ({ swaps: { ...p.swaps, [i]: next }, used: p.used + 1 }));
  };
  const mark = (pid: string, i: number, m: Mark) => setPlayer(pid, (p) => {
    const marks = { ...p.marks };
    if (marks[i] === m) delete marks[i]; else marks[i] = m;
    return { marks };
  });
  const place = (pid: string, n: number | null) => setPlayer(pid, () => ({ place: n }));
  const finish = () => setRoom({
    phase: 'results',
    history: [...room.history, {
      round: room.round,
      results: seats.filter((s) => s.hand.length).map((s) => score(s, room.options.placement)).sort((a, b) => b.points - a.points),
    }].slice(-30),
  });
  const leave = () => {
    if (mine) link.writePlayer({ ...mine, left: true });
    const heir = isHost && here.find((p) => p.pid !== me.pid && !away(p.pid));
    if (heir) setRoom({ host: heir.pid });
    onExit();
  };

  const copy = async (what: string, text: string) => {
    try { await navigator.clipboard.writeText(text); setCopied(what); } catch { setCopied('No se pudo copiar'); }
    setTimeout(() => setCopied(''), 2000);
  };
  const url = `${location.origin}${location.pathname}#${code}`;

  const pending = seats.filter((s) => s.hand.length && (s.hand.some((_, i) => !s.marks[i]) || (room.options.placement && !s.place)));
  const table = standings(room);
  const last = room.phase === 'results' ? room.history.at(-1) : undefined;

  return (
    <main className="room">
      <header className="bar">
        <div className="bar-code">
          <span>Sala</span><strong>{code}</strong>
          <button type="button" onClick={() => void copy('Enlace copiado', url)}>Copiar enlace</button>
          <span className="status" role="status">{copied}</span>
        </div>
        <div className="bar-side">
          {!online && <span className="error" role="alert">Sin conexión, reintentando…</span>}
          {inRound && <span className="round">Ronda {room.round}</span>}
          <button type="button" onClick={() => setAsk('leave')}>Salir</button>
        </div>
      </header>

      {hostGone && (
        <p className="notice">El anfitrión no está conectado.
          <button type="button" onClick={() => setRoom({ host: me.pid })}>Tomar su lugar</button>
        </p>
      )}

      {room.phase === 'playing' && mySeat && (
        mySeat.hand.length ? (
          <section className="mine">
            <div className="mine-head">
              <h1>Tus condiciones</h1>
              {room.options.rerolls > 0 && <p>{left(room.options.rerolls - mySeat.used)}</p>}
            </div>
            <div className="hand">
              {mySeat.hand.map((c, i) => (
                <Card key={`${room.round}-${i}`} c={c} index={mySeat.used ? 0 : i} data={data} mark={mySeat.marks[i]}>
                  <MarkButtons value={mySeat.marks[i]} onMark={(m) => mark(me.pid, i, m)} name={c.title} />
                  {mySeat.used < room.options.rerolls && !mySeat.marks[i] && (
                    <button type="button" className="swap" disabled={!data} onClick={() => swap(i)}>Cambiar</button>
                  )}
                </Card>
              ))}
            </div>
            {room.options.placement && <Place value={mySeat.place} onPick={(n) => place(me.pid, n)} label="¿En qué puesto quedaste?" />}
          </section>
        ) : <p className="notice">La ronda ya empezó. Entras en la siguiente, o el anfitrión puede darte condiciones ahora.</p>
      )}

      {last && (
        <section className="mine">
          <h1>{winners(last.results)}</h1>
          <ol className="results">
            {last.results.map((r) => (
              <li key={r.pid}><b>{r.name}</b><span>{r.done} de {r.total} cumplidas{r.place ? `, puesto ${r.place}` : ''}</span><strong>{r.points}</strong></li>
            ))}
          </ol>
        </section>
      )}

      {isHost && (
        <section className="host">
          {room.phase === 'playing' ? (
            <button type="button" className="main" onClick={() => (pending.length ? setAsk('close') : finish())}>Cerrar ronda y sumar puntos</button>
          ) : (
            <button type="button" className="main" disabled={!data} onClick={deal}>
              {room.phase === 'lobby' ? 'Repartir condiciones' : 'Repartir otra ronda'}
            </button>
          )}
          {room.phase === 'lobby' && here.length === 1 && <p className="muted">Puedes empezar solo o esperar a que entren tus amigos.</p>}
          {room.phase === 'results' && <button type="button" onClick={() => setRoom({ phase: 'lobby' })}>Cambiar las reglas</button>}
        </section>
      )}
      {!isHost && room.phase !== 'playing' && <p className="muted waiting">Esperando a que {host?.name ?? 'el anfitrión'} reparta.</p>}

      <div className={room.phase === 'lobby' ? 'cols' : ''}>
        <section>
          <h2>Jugadores ({here.length} de {MAX_PLAYERS})</h2>
          <ul className={`players ${room.phase === 'playing' ? 'wide' : ''}`}>
            {here.map((p) => {
              const seat = seats.find((s) => s.pid === p.pid)!;
              if (room.phase === 'playing' && p.pid === me.pid && here.length > 1) return null;
              return (
                <li key={p.pid} className="panel player">
                  <div className="player-head">
                    <h3>{p.name}{p.pid === me.pid && ' (tú)'}</h3>
                    <span className={`tag ${away(p.pid) ? 'off' : ''}`}>{away(p.pid) ? 'Ausente' : p.pid === room.host ? 'Anfitrión' : 'Conectado'}</span>
                  </div>
                  {room.phase === 'playing' && p.pid !== me.pid && <PlayerHand seat={seat} />}
                  {isHost && p.pid !== me.pid && (
                    <div className="player-tools">
                      {room.phase === 'playing' && (seat.hand.length
                        ? <Correct seat={seat} placement={room.options.placement} onMark={(i, m) => mark(p.pid, i, m)} onPlace={(n) => place(p.pid, n)} />
                        : <button type="button" disabled={!data} onClick={() => dealLate(p.pid)}>Darle condiciones</button>)}
                      <button type="button" className="quiet" onClick={() => setAsk({ kick: p })}>Sacar de la sala</button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
        {room.phase === 'lobby' && <OptionsForm value={room.options} onChange={isHost ? (options) => setRoom({ options }) : null} />}
      </div>

      {table.length > 0 && (
        <section>
          <h2>Tabla general</h2>
          <div className="scroll">
            <table>
              <thead><tr><th>Jugador</th><th>Rondas</th><th>Cumplidas</th><th>Puntos</th></tr></thead>
              <tbody>{table.map((r) => <tr key={r.pid}><td>{r.name}</td><td>{r.rounds}</td><td>{r.done}</td><td><b>{r.points}</b></td></tr>)}</tbody>
            </table>
          </div>
        </section>
      )}
      <Legal />

      {ask === 'leave' && (
        <Modal title="¿Salir de la sala?" onClose={() => setAsk(null)}>
          <p>Puedes volver con el código {code}. Tus puntos se quedan en la tabla.</p>
          <button type="button" className="main" onClick={leave}>Salir</button>
        </Modal>
      )}
      {ask === 'close' && (
        <Modal title="Faltan respuestas" onClose={() => setAsk(null)}>
          <p>Aún no terminan de marcar: {pending.map((s) => s.name).join(', ')}. Lo que esté sin marcar cuenta como no cumplido.</p>
          <button type="button" className="main" onClick={() => { finish(); setAsk(null); }}>Cerrar la ronda igual</button>
        </Modal>
      )}
      {ask && typeof ask === 'object' && (
        <Modal title={`¿Sacar a ${ask.kick.name}?`} onClose={() => setAsk(null)}>
          <p>No podrá volver a entrar a esta sala.</p>
          <button type="button" className="main" onClick={() => { setRoom({ kicked: [...room.kicked, ask.kick.pid] }); setAsk(null); }}>Sacar</button>
        </Modal>
      )}
    </main>
  );
}

const left = (n: number) => (n <= 0 ? 'Ya usaste tus cambios' : n === 1 ? 'Te queda 1 cambio' : `Te quedan ${n} cambios`);

function winners(results: { name: string; points: number }[]) {
  const top = results.filter((r) => r.points === results[0]?.points);
  if (!top.length || top[0].points === 0) return 'Nadie sumó puntos';
  return top.length === 1 ? `${top[0].name} gana la ronda` : `Empate: ${top.map((r) => r.name).join(' y ')}`;
}

function MarkButtons({ value, onMark, name }: { value?: Mark; onMark: (m: Mark) => void; name: string }) {
  return (
    <div className="marks" role="group" aria-label={name}>
      <button type="button" className="ok" aria-pressed={value === 'ok'} onClick={() => onMark('ok')}>Cumplida</button>
      <button type="button" className="fail" aria-pressed={value === 'fail'} onClick={() => onMark('fail')}>Fallada</button>
    </div>
  );
}

function Place({ value, onPick, label }: { value: number | null; onPick: (n: number | null) => void; label: string }) {
  return (
    <div className="place" role="group" aria-label={label}>
      <span>{label}</span>
      <div className="segments">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
          <button key={n} type="button" aria-pressed={value === n} onClick={() => onPick(value === n ? null : n)}>{n}</button>
        ))}
      </div>
    </div>
  );
}

function PlayerHand({ seat }: { seat: Seat }) {
  if (!seat.hand.length) return <p className="muted">Entra en la siguiente ronda.</p>;
  return (
    <>
      <ul className="minis">{seat.hand.map((c, i) => <MiniCard key={i} c={c} mark={seat.marks[i]} />)}</ul>
      {seat.place && <p className="muted">Quedó en el puesto {seat.place}</p>}
    </>
  );
}

function Correct({ seat, placement, onMark, onPlace }: {
  seat: Seat; placement: boolean; onMark: (i: number, m: Mark) => void; onPlace: (n: number | null) => void;
}) {
  return (
    <details>
      <summary>Corregir resultado</summary>
      {seat.hand.map((c, i) => (
        <div key={i} className="correct"><span>{c.title}</span><MarkButtons value={seat.marks[i]} onMark={(m) => onMark(i, m)} name={c.title} /></div>
      ))}
      {placement && <Place value={seat.place} onPick={onPlace} label="Puesto" />}
    </details>
  );
}
