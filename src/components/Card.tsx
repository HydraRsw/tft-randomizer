import { useEffect, useState, type ReactNode } from 'react';
import { POINTS, type Engine } from '../domain/deal';
import type { Condition, Mark } from '../domain/types';

export const LEVELS = { 1: 'Fácil', 2: 'Media', 3: 'Difícil', 4: 'Locura', 5: 'Imposible' } as const;

function Glyph({ c }: { c: Condition }) {
  const [broken, setBroken] = useState(false);
  // Los retos de TFT llevan el retrato de un campeón o el icono de un atributo.
  const shape = ['star', 'carry', 'items', 'agent'].includes(c.kind) || (c.kind === 'feat' && !/\.svg/.test(c.icon) && c.icon) ? 'photo' : ['weapon', 'banWeapon'].includes(c.kind) ? 'gun' : '';
  const text = c.badge ?? (c.kind === 'banCost' ? c.bans[0].slice(5) + (c.bans.length > 1 ? '+' : '') : c.kind === 'global' ? String(POINTS[5]) : c.kind === 'goal' || (c.kind === 'feat' && !c.icon) ? '★' : !c.icon ? '!' : c.title.replace(/^(Activa|Juega|Prohibidos?|Solo|Sin) (\d+ )?/, '')[0]);
  return (
    <span className={`hex ${shape} ${/^ban/.test(c.kind) ? 'ban' : ''}`} aria-hidden="true">
      <span>{c.icon && !broken ? <img src={c.icon} alt="" onError={() => setBroken(true)} /> : <b className={text.length > 2 ? 'long' : ''}>{text}</b>}</span>
    </span>
  );
}

/** Si una imagen no carga, basta con el nombre que ya está en el texto. */
const Images = ({ list }: { list: { src: string; alt: string }[] }) => (
  <span className="images">
    {list.map((i) => <img key={i.src} src={i.src} alt="" title={i.alt} onError={(e) => { e.currentTarget.hidden = true; }} />)}
  </span>
);

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Pasa nombres de traits a toda velocidad antes de mostrar lo que tocó. */
function useSpin(key: string, engine: Engine | null, delay: number, spin: boolean) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    if (!spin || !engine || calm()) { setText(null); return; }
    const names = engine.reel;
    let i = Math.floor(Math.random() * names.length);
    setText(names[i]);
    const tick = setInterval(() => setText(names[++i % names.length]), 70);
    const stop = setTimeout(() => { clearInterval(tick); setText(null); }, 700 + delay);
    return () => { clearInterval(tick); clearTimeout(stop); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return text;
}

export function Card({ c, index, engine, mark, spin = true, children }: {
  c: Condition; index: number; engine: Engine | null; mark?: Mark; spin?: boolean; children?: ReactNode;
}) {
  const rolling = useSpin(c.title, engine, index * 380, spin);
  return (
    <article className={`card l${c.level} ${c.kind === 'global' ? 'global' : ''} ${mark ?? ''} ${rolling ? 'rolling' : ''}`}>
      {rolling ? <span className="hex" aria-hidden="true"><span><b>?</b></span></span> : <Glyph c={c} />}
      <div className="card-text">
        {c.kind === 'global' && <p className="for-all">Snitch dorada: quien la atrape gana la ronda</p>}
        <h3>{rolling ?? c.title}</h3>
        <p>{rolling ? 'Sorteando…' : c.detail}</p>
        {!rolling && c.images && <Images list={c.images} />}
        <p className="tier">{c.kind === 'global' ? 'Casi imposible, igual para todos. ' : `${LEVELS[c.level]}, `}{POINTS[c.level]} puntos</p>
      </div>
      {!rolling && children && <div className="card-actions">{children}</div>}
    </article>
  );
}

export function MiniCard({ c, mark }: { c: Condition; mark?: Mark }) {
  return (
    <li className={`mini l${c.level} ${mark ?? ''}`} title={c.detail}>
      <Glyph c={c} />
      <span>{c.title}<small>{c.detail}</small></span>
      {mark && <b className="verdict">{mark === 'ok' ? 'Cumplida' : 'Fallada'}</b>}
    </li>
  );
}
