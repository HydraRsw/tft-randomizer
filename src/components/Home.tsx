import { useEffect, useRef, useState } from 'react';
import { Memory } from '../domain/memory';
import { DEFAULTS, dealAll } from '../domain/deal';
import { cleanCode } from '../domain/room';
import type { Condition, GameId, Mode } from '../domain/types';
import { GAMES } from '../games';
import { me } from '../me';
import { useEngine } from '../useEngine';
import { Card } from './Card';
import { GamePicker } from './GamePicker';
import { MODES } from './OptionsForm';

export function Home({ invite, busy, error, onCreate, onJoin }: {
  invite: string; busy: string | null; error: string;
  onCreate: (name: string, game: GameId) => void; onJoin: (code: string, name: string) => void;
}) {
  const [game, setGame] = useState<GameId>(me.game);
  const { engine, failed, retry } = useEngine(game);
  const [name, setName] = useState(me.name);
  const [code, setCode] = useState(invite);
  const [mode, setMode] = useState<Mode>('normal');
  const [hand, setHand] = useState<Condition[]>([]);
  const [missing, setMissing] = useState('');

  const memory = useRef(new Memory());
  const roll = (m: Mode) => { setMode(m); setHand(engine ? dealAll(engine, { ...DEFAULTS, mode: m }, [{ pid: 'yo', locked: me.locked }], Math.random, memory.current).yo : []); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { roll(mode); }, [engine]);

  const go = (join: boolean) => {
    const clean = name.trim().replace(/\s+/g, ' ');
    if (clean.length < 2) return setMissing('Escribe tu nombre, de 2 letras o más.');
    if (join && code.length !== 6) return setMissing('El código de la sala tiene 6 caracteres.');
    setMissing('');
    if (join) onJoin(code, clean); else onCreate(clean, game);
  };

  return (
    <main className="home" data-game={game}>
      <header>
        <h1>Randomizer de {GAMES[game].name}</h1>
        <p>Crea una sala, invita a tus amigos y que el sorteo decida qué tiene que jugar cada uno.</p>
        <GamePicker value={game} onPick={(g) => { me.game = g; setGame(g); }} />
      </header>

      <form className="panel entry" onSubmit={(e) => { e.preventDefault(); go(code.length > 0); }}>
        <label>Tu nombre
          <input value={name} maxLength={16} autoComplete="nickname" onChange={(e) => setName(e.target.value)} />
        </label>
        <button type="button" className={code ? '' : 'main'} disabled={!!busy} onClick={() => go(false)}>Crear sala</button>
        <label>Código de la sala
          <input className="code" value={code} placeholder="ABC234" autoCapitalize="characters" autoComplete="off" spellCheck={false}
            onChange={(e) => setCode(cleanCode(e.target.value))} />
        </label>
        <button type="submit" className={code ? 'main' : ''} disabled={!!busy || !code}>Entrar a la sala</button>
        <p className="status" role="status">{busy ?? missing}</p>
        {!busy && !missing && error && <p className="error" role="alert">{error}</p>}
      </form>

      <section className="solo">
        <div className="solo-head">
          <h2>Prueba una mano {engine?.label}</h2>
          <div className="segments" role="group" aria-label="Dificultad">
            {MODES.map(([id, text]) => (
              <button key={id} type="button" aria-pressed={mode === id} disabled={!engine} onClick={() => roll(id)}>{text}</button>
            ))}
          </div>
        </div>
        {failed && <p className="error" role="alert">No se pudieron cargar los datos. <button type="button" onClick={retry}>Reintentar</button></p>}
        {!engine && !failed && <p className="muted">Cargando datos…</p>}
        <div className="hand">{hand.map((c, i) => <Card key={`${game}-${i}`} c={c} index={i} engine={engine} />)}</div>
        {engine && <button type="button" onClick={() => roll(mode)}>Sortear otra mano</button>}
      </section>
      <Legal />
    </main>
  );
}

export const Legal = () => (
  <footer>Proyecto de fans, sin relación con Riot Games ni Nintendo. Datos: LoL Builds, OP.GG, MetaTFT y Valorant-API.</footer>
);
