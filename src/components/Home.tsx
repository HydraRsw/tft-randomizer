import { useEffect, useState } from 'react';
import type { SetData } from '../data/set';
import { DEFAULTS, dealHand } from '../domain/deal';
import { cleanCode } from '../domain/room';
import type { Condition, Mode } from '../domain/types';
import { me } from '../me';
import { Card } from './Card';
import { MODES } from './OptionsForm';

export function Home({ data, dataError, onRetry, invite, busy, error, onCreate, onJoin }: {
  data: SetData | null; dataError: boolean; onRetry: () => void; invite: string; busy: string | null; error: string;
  onCreate: (name: string) => void; onJoin: (code: string, name: string) => void;
}) {
  const [name, setName] = useState(me.name);
  const [code, setCode] = useState(invite);
  const [mode, setMode] = useState<Mode>('normal');
  const [hand, setHand] = useState<Condition[]>([]);
  const [missing, setMissing] = useState('');

  const roll = (m: Mode) => { setMode(m); if (data) setHand(dealHand(data, { ...DEFAULTS, mode: m }, new Set())); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { roll(mode); }, [data]);

  const go = (join: boolean) => {
    const clean = name.trim().replace(/\s+/g, ' ');
    if (clean.length < 2) return setMissing('Escribe tu nombre, de 2 letras o más.');
    if (join && code.length !== 6) return setMissing('El código de la sala tiene 6 caracteres.');
    setMissing('');
    if (join) onJoin(code, clean); else onCreate(clean);
  };

  return (
    <main className="home">
      <header>
        <h1>TFT Randomizer</h1>
        <p>Crea una sala, invita a tus amigos y que el sorteo decida qué tiene que jugar cada uno.</p>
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
          <h2>{data ? `Prueba una mano del set ${data.set}` : 'Prueba una mano'}</h2>
          <div className="segments" role="group" aria-label="Dificultad">
            {MODES.map(([id, text]) => (
              <button key={id} type="button" aria-pressed={mode === id} disabled={!data} onClick={() => roll(id)}>{text}</button>
            ))}
          </div>
        </div>
        {dataError && <p className="error" role="alert">No se pudieron cargar los traits. <button type="button" onClick={onRetry}>Reintentar</button></p>}
        {!data && !dataError && <p className="muted">Cargando traits…</p>}
        <div className="hand">{hand.map((c, i) => <Card key={i} c={c} index={i} data={data} />)}</div>
        {data && <button type="button" onClick={() => roll(mode)}>Sortear otra mano</button>}
      </section>
      <Legal />
    </main>
  );
}

export const Legal = () => (
  <footer>Proyecto de fans, sin relación con Riot Games. Datos de TFT: LoL Builds, OP.GG y MetaTFT.</footer>
);
