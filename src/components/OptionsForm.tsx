import type { Mode, Options } from '../domain/types';

export const MODES: [Mode, string][] = [['chill', 'Chill'], ['normal', 'Normal'], ['caos', 'Caos']];

const TOGGLES: [keyof Options, string, string][] = [
  ['distinct', 'Traits principales distintos', 'Nadie recibe el mismo trait principal que otro.'],
  ['champions', 'Campeones', 'Un campeón a cierto nivel de estrellas o con 3 objetos.'],
  ['restrictions', 'Prohibiciones', 'Traits o costes que no puedes usar.'],
  ['rules', 'Reglas de partida', 'Oro, aumentos, niveles y posición.'],
  ['placement', 'Sumar el puesto', 'El 1.º suma 8 puntos y el 8.º suma 1.'],
];

export function OptionsForm({ value, onChange }: { value: Options; onChange: ((o: Options) => void) | null }) {
  const set = (patch: Partial<Options>) => onChange?.({ ...value, ...patch });
  const choice = <T extends string | number>(label: string, now: T, list: [T, string][], key: keyof Options) => (
    <div className="option">
      <span id={`o-${key}`}>{label}</span>
      <div className="segments" role="group" aria-labelledby={`o-${key}`}>
        {list.map(([id, text]) => (
          <button key={id} type="button" aria-pressed={now === id} disabled={!onChange} onClick={() => set({ [key]: id })}>{text}</button>
        ))}
      </div>
    </div>
  );
  return (
    <section className="panel options">
      <h2>Reglas del sorteo</h2>
      {!onChange && <p className="muted">Solo el anfitrión puede cambiarlas.</p>}
      {choice('Dificultad', value.mode, MODES, 'mode')}
      {choice('Condiciones por jugador', value.count, [[1, '1'], [2, '2'], [3, '3'], [4, '4']], 'count')}
      {choice('Cambios por jugador', value.rerolls, [[0, '0'], [1, '1'], [2, '2'], [3, '3']], 'rerolls')}
      {TOGGLES.map(([key, label, help]) => (
        <label key={key} className="toggle">
          <input type="checkbox" checked={value[key] as boolean} disabled={!onChange} onChange={(e) => set({ [key]: e.target.checked })} />
          <span>{label}<small>{help}</small></span>
        </label>
      ))}
    </section>
  );
}
