import { useEffect, useState, type CSSProperties } from 'react';
import { dealAll, dealHand, drawFor } from '../domain/deal';
import { leaders, roundResults, seatOf, standings, type Seat } from '../domain/room';
import type { Mark, PlayerDoc, RoomDoc } from '../domain/types';
import { GAMES, type Game } from '../games';
import { firstTime, loadMemory, me, saveMemory } from '../me';
import type { RoomLink, View } from '../net/room';
import { useEngine } from '../useEngine';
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

export function Room({ code, link, onExit }: { code: string; link: RoomLink; onExit: (message?: string) => void }) {
  const { room, players, seen, online } = useView(link);
  const [copied, setCopied] = useState('');
  const [ask, setAsk] = useState<null | 'leave' | 'close' | 'name' | { kick: PlayerDoc } | { snitch: Seat }>(null);

  const game = GAMES[room?.game ?? 'tft'];
  const { engine, failed, retry } = useEngine(game.id);
  const kicked = room?.kicked.includes(me.pid) ?? false;
  useEffect(() => { if (kicked) onExit('El anfitrión te sacó de la sala.'); }, [kicked, onExit]);
  // Todos anotan lo que sale en la sala, así la memoria sigue en otras partidas y con otro anfitrión.
  const playing = room?.phase === 'playing' ? room : null;
  useEffect(() => {
    if (!playing || !firstTime(`${code}/${playing.round}`)) return;
    const memory = loadMemory(game.id);
    const dealt = Object.values(playing.hands).flat();
    const shared = dealt.find((c) => c.kind === 'global');
    [...(shared ? [shared] : []), ...dealt.filter((c) => c.kind !== 'global')].forEach((c) => memory.add(c));
    saveMemory(game.id, memory);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, playing?.round]);
  if (!room) return null;

  const here = players.filter((p) => !p.left && !room.kicked.includes(p.pid)).slice(0, game.max);
  const mine = players.find((p) => p.pid === me.pid);
  const isHost = room.host === me.pid;
  const missing = (mine?.locked ?? []).filter((x) => game.unlock?.owns(x));
  const host = here.find((p) => p.pid === room.host);
  const away = (pid: string) => pid !== me.pid && Date.now() - (seen[pid] ?? link.since) > AWAY;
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

  const deal = () => engine && setRoom({
    phase: 'playing', round: room.round + 1, hands: dealAll(engine, room.options, here, Math.random, loadMemory(game.id)),
  });
  const mains = (skip?: string) => new Set(seats.filter((s) => s.pid !== skip && s.hand[0]).map((s) => s.hand[0].needs[0]));
  const dealLate = (p: PlayerDoc) => engine && setRoom({
    hands: { ...room.hands, [p.pid]: dealHand(engine, room.options, { taken: mains(), locked: p.locked, memory: loadMemory(game.id) }, Math.random,
      Object.values(room.hands).flat().find((c) => c.kind === 'global') ?? null) },
  });
  /** `missing`: no tiene ese agente. No gasta cambio y no le vuelve a salir. */
  const swap = (i: number, missing = false) => {
    if (!engine || !mySeat || (!missing && mySeat.used >= room.options.rerolls)) return;
    const old = mySeat.hand[i];
    if (missing) me.locked = [...new Set([...me.locked, old.needs[0]])];
    // Cambiar de agente o personaje es cambiar de verdad, no solo de reto.
    const skip = old.kind === 'agent' ? [...me.locked, old.needs[0]] : me.locked;
    const memory = loadMemory(game.id);
    const next = drawFor(engine, room.options, i, mySeat.hand.filter((_, j) => j !== i),
      { taken: mains(me.pid), locked: skip, avoid: old.title, memory });
    saveMemory(game.id, memory);
    setPlayer(me.pid, (p) => ({ swaps: { ...p.swaps, [i]: next }, used: p.used + (missing ? 0 : 1), locked: me.locked }));
  };
  const mark = (pid: string, i: number, m: Mark) => setPlayer(pid, (p) => {
    const marks = { ...p.marks };
    if (marks[i] === m) delete marks[i]; else marks[i] = m;
    return { marks };
  });
  const place = (pid: string, n: number | null) => setPlayer(pid, () => ({ place: n }));
  const finish = (list = seats, catcher?: string) => setRoom({
    phase: 'results',
    history: [...room.history, { round: room.round, results: roundResults(list, room.options.placement, game, catcher) }].slice(-30),
  });
  /** Atrapar la snitch cierra la ronda para todos, la marque quien la marque. */
  const catchSnitch = (seat: Seat) => {
    const i = seat.hand.findIndex((c) => c.kind === 'global');
    const marks: Record<number, Mark> = { ...seat.marks, [i]: 'ok' };
    setPlayer(seat.pid, () => ({ marks }));
    finish(seats.map((s) => (s.pid === seat.pid ? { ...s, marks } : s)), seat.pid);
  };
  /** Vuelve a la ronda recién cerrada, con lo que cada uno había marcado. */
  const reopen = () => {
    const hero = room.history.at(-1)?.results.find((x) => x.won);
    if (hero) setPlayer(hero.pid, (p) => ({ marks: Object.fromEntries(Object.entries(p.marks).filter(([k]) => room.hands[hero.pid]?.[Number(k)]?.kind !== 'global')) }));
    setRoom({ phase: 'playing', history: room.history.slice(0, -1) });
  };
  const rename = (name: string) => {
    me.name = name;
    if (mine) link.writePlayer({ ...mine, name });
    setAsk(null);
  };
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

  const pending = seats.filter((s) => s.hand.length && (s.hand.some((c, i) => c.kind !== 'global' && !s.marks[i]) || (room.options.placement && !s.place)));
  const table = standings(room);
  const last = room.phase === 'results' ? room.history.at(-1) : undefined;
  const total = room.options.rounds ?? 0;
  const current = room.history.length + (room.phase === 'playing' ? 1 : 0);
  const over = !!last && total > 0 && room.history.length >= total && table.length > 0;
  const top = over ? leaders(table) : [];

  return (
    <main className="room" data-game={game.id}>
      <header className="bar">
        <div className="bar-code">
          <span>Sala de {game.name}</span><strong>{code}</strong>
          <button type="button" onClick={() => void copy('Enlace copiado', url)}>Copiar enlace</button>
          <span className="status" role="status">{copied}</span>
        </div>
        <div className="bar-side">
          {!online && <span className="error" role="alert">Sin conexión, reintentando…</span>}
          {inRound && current > 0 && <span className="round">{!total ? `Ronda ${current}` : current > total ? 'Desempate' : `Ronda ${current} de ${total}`}</span>}
          <button type="button" onClick={() => setAsk('name')}>Cambiar nombre</button>
          <button type="button" onClick={() => setAsk('leave')}>Salir</button>
        </div>
      </header>

      {!me.name && mine && (
        <section className="panel">
          <p>Ya estás dentro como <b>{mine.name}</b>. Pon tu nombre para que te reconozcan.</p>
          <NameForm onSave={rename} />
        </section>
      )}
      {failed && <p className="notice error" role="alert">No se pudieron cargar los datos de {game.name}. <button type="button" onClick={retry}>Reintentar</button></p>}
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
                <Card key={`${room.round}-${i}`} c={c} index={i} engine={engine} mark={mySeat.marks[i]}>
                  {c.kind === 'global'
                    ? <button type="button" className="main" onClick={() => setAsk({ snitch: mySeat })}>¡La atrapé!</button>
                    : <MarkButtons value={mySeat.marks[i]} onMark={(m) => mark(me.pid, i, m)} name={c.title} />}
                  {c.kind !== 'global' && mySeat.used < room.options.rerolls && !mySeat.marks[i] && (
                    <button type="button" className="swap" disabled={!engine} onClick={() => swap(i)}>Cambiar</button>
                  )}
                  {c.kind === 'agent' && !mySeat.marks[i] && (
                    <button type="button" className="quiet" disabled={!engine} onClick={() => swap(i, true)}>No lo tengo</button>
                  )}
                </Card>
              ))}
            </div>
            {room.options.placement && <Place game={game} value={mySeat.place} onPick={(n) => place(me.pid, n)} />}
          </section>
        ) : <p className="notice">La ronda ya empezó. Entras en la siguiente, o el anfitrión puede darte condiciones ahora.</p>
      )}

      {over && (
        <section className="final">
          <p>Partida terminada, {room.history.length} rondas</p>
          <h1>{top.length > 1 ? `Empate entre ${top.map((x) => x.name).join(' y ')}` : `${top[0].name} gana la partida`}</h1>
          <ol className="podium">
            {table.slice(0, 3).map((x, i) => (
              <li key={x.pid} className={`p${i + 1}`}><b>{x.name}</b><strong>{x.points}</strong><span>{x.done} cumplidas</span></li>
            ))}
          </ol>
        </section>
      )}
      {last && (
        <section className="mine">
          {over ? <h2>Última ronda: {winners(last.results)}</h2> : <h1>{winners(last.results)}</h1>}
          <ol className="results">
            {last.results.map((r) => (
              <li key={r.pid}><b>{r.name}</b><span>{r.done} de {r.total} cumplidas{r.bonus && ' y la snitch'}{r.note ? `, ${r.note}` : ''}</span><strong>{r.points}</strong></li>
            ))}
          </ol>
        </section>
      )}

      {isHost && (
        <section className="host">
          {room.phase === 'playing' ? (
            <button type="button" className="main" onClick={() => (pending.length ? setAsk('close') : finish())}>Cerrar ronda y sumar puntos</button>
          ) : over ? (
            <>
              {top.length > 1 && <button type="button" className="main" disabled={!engine} onClick={deal}>Ronda de desempate</button>}
              <button type="button" className={top.length > 1 ? '' : 'main'} onClick={() => setRoom({ phase: 'lobby', history: [] })}>Nueva partida</button>
            </>
          ) : (
            <button type="button" className="main" disabled={!engine} onClick={deal}>
              {room.phase === 'lobby' ? 'Repartir condiciones' : 'Repartir otra ronda'}
            </button>
          )}
          {room.phase === 'lobby' && here.length === 1 && <p className="muted">Puedes empezar solo o esperar a que entren tus amigos.</p>}
          {room.phase === 'results' && !over && <button type="button" onClick={() => setRoom({ phase: 'lobby' })}>Cambiar las reglas</button>}
          {last && <button type="button" className="quiet" onClick={reopen}>Reabrir la ronda</button>}
        </section>
      )}
      {!isHost && room.phase !== 'playing' && !over && <p className="muted waiting">Esperando a que {host?.name ?? 'el anfitrión'} reparta.</p>}

      <div className={room.phase === 'lobby' ? 'cols' : ''}>
        <section>
          <h2>Jugadores ({here.length} de {game.max})</h2>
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
                  {room.phase === 'playing' && p.pid !== me.pid && <PlayerHand seat={seat} game={game} />}
                  {isHost && p.pid !== me.pid && (
                    <div className="player-tools">
                      {room.phase === 'playing' && (seat.hand.length
                        ? <Correct game={game} seat={seat} placement={room.options.placement} onMark={(i, m) => mark(p.pid, i, m)} onSnitch={() => setAsk({ snitch: seat })} onPlace={(n) => place(p.pid, n)} />
                        : <button type="button" disabled={!engine} onClick={() => dealLate(p)}>Darle condiciones</button>)}
                      <button type="button" className="quiet" onClick={() => setAsk({ kick: p })}>Sacar de la sala</button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {game.unlock && missing.length > 0 && mine && room.phase === 'lobby' && (
            <p className="muted">Marcaste {missing.length} {missing.length === 1 ? game.unlock.one : game.unlock.many} que no tienes.{' '}
              <button type="button" className="quiet" onClick={() => {
                me.locked = me.locked.filter((x) => !game.unlock!.owns(x));
                link.writePlayer({ ...mine, locked: me.locked });
              }}>Borrar la lista</button>
            </p>
          )}
        </section>
        {room.phase === 'lobby' && <OptionsForm game={game} players={here.length} onGame={(g) => setRoom({ game: g })} value={room.options} onChange={isHost ? (options) => setRoom({ options }) : null} />}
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

      {ask === 'name' && <Modal title="Cambiar nombre" onClose={() => setAsk(null)}><NameForm onSave={rename} /></Modal>}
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
      {ask && typeof ask === 'object' && 'snitch' in ask && (
        <Modal title="¿Snitch atrapada?" onClose={() => setAsk(null)}>
          <p><b>{ask.snitch.name}</b> gana la ronda y se cierra ahora mismo para todos. Lo que falte por marcar cuenta como no cumplido.</p>
          <button type="button" className="main" onClick={() => { catchSnitch(seats.find((s) => s.pid === ask.snitch.pid) ?? ask.snitch); setAsk(null); }}>Sí, ganar la ronda</button>
        </Modal>
      )}
      {ask && typeof ask === 'object' && 'kick' in ask && (
        <Modal title={`¿Sacar a ${ask.kick.name}?`} onClose={() => setAsk(null)}>
          <p>No podrá volver a entrar a esta sala.</p>
          <button type="button" className="main" onClick={() => { setRoom({ kicked: [...room.kicked, ask.kick.pid] }); setAsk(null); }}>Sacar</button>
        </Modal>
      )}
    </main>
  );
}

const left = (n: number) => (n <= 0 ? 'Ya usaste tus cambios' : n === 1 ? 'Te queda 1 cambio' : `Te quedan ${n} cambios`);

function winners(results: { name: string; points: number; won?: boolean }[]) {
  if (results[0]?.won) return `${results[0].name} atrapó la snitch y gana la ronda`;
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

function Place({ game, value, onPick }: { game: Game; value: number | null; onPick: (n: number | null) => void }) {
  const { question, choices } = game.place;
  return (
    <div className="place" role="group" aria-label={question}>
      <span>{question}</span>
      <div className="segments" style={{ '--n': choices.length } as CSSProperties}>
        {choices.map(([n, label]) => (
          <button key={n} type="button" aria-pressed={value === n} onClick={() => onPick(value === n ? null : n)}>{label}</button>
        ))}
      </div>
    </div>
  );
}

/** Guarda el nombre en este navegador y lo cambia para todos. */
function NameForm({ onSave }: { onSave: (name: string) => void }) {
  const [name, setName] = useState(me.name);
  const clean = name.trim().replace(/\s+/g, ' ');
  return (
    <form className="name-form" onSubmit={(e) => { e.preventDefault(); if (clean.length >= 2) onSave(clean); }}>
      <label>Tu nombre <input value={name} maxLength={16} autoComplete="nickname" onChange={(e) => setName(e.target.value)} /></label>
      <button type="submit" className="main" disabled={clean.length < 2}>Guardar</button>
    </form>
  );
}

function PlayerHand({ seat, game }: { seat: Seat; game: Game }) {
  if (!seat.hand.length) return <p className="muted">Entra en la siguiente ronda.</p>;
  return (
    <>
      <ul className="minis">{seat.hand.map((c, i) => (c.kind !== 'global' || seat.marks[i] === 'ok') && <MiniCard key={i} c={c} mark={seat.marks[i]} />)}</ul>
      {seat.place && <p className="muted">Resultado: {game.place.text(seat.place)}</p>}
    </>
  );
}

function Correct({ game, seat, placement, onMark, onSnitch, onPlace }: {
  onSnitch: () => void;
  game: Game;  seat: Seat; placement: boolean; onMark: (i: number, m: Mark) => void; onPlace: (n: number | null) => void;
}) {
  return (
    <details>
      <summary>Corregir resultado</summary>
      {seat.hand.map((c, i) => (
        <div key={i} className="correct"><span>{c.title}</span>{c.kind === 'global'
          ? <button type="button" onClick={onSnitch}>Atrapó la snitch</button>
          : <MarkButtons value={seat.marks[i]} onMark={(m) => onMark(i, m)} name={c.title} />}</div>
      ))}
      {placement && <Place game={game} value={seat.place} onPick={onPlace} />}
    </details>
  );
}
