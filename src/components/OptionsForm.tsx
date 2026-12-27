import type { GameId, Mode, Options } from '../domain/types';
import { TOGGLES, type Game } from '../games';
import { GamePicker } from './GamePicker';

export const MODES: [Mode, string][] = [['chill', 'Chill'], ['normal', 'Normal'], ['caos', 'Caos'], ['infierno', 'Infierno']];

export function OptionsForm({ game, players, value, onChange, onGame }: {
  game: Game; players: number; value: Options; onChange: ((o: Options) => void) | null; onGame: (g: GameId) => void;
}) {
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
      <div className="option">
        <span>Juego</span>
        <GamePicker value={game.id} onPick={onChange && onGame} players={players} />
      </div>
      {game.note && <p className="muted">{game.note}</p>}
      {choice('Rondas', value.rounds ?? 0, [[3, '3'], [5, '5'], [7, '7'], [10, '10'], [0, 'Sin límite']], 'rounds')}
      {choice('Dificultad', value.mode, MODES, 'mode')}
      {choice('Condiciones por jugador', value.count, [[1, '1'], [2, '2'], [3, '3'], [4, '4']], 'count')}
      {choice('Cambios por jugador', value.rerolls, [[0, '0'], [1, '1'], [2, '2'], [3, '3']], 'rerolls')}
      {TOGGLES.map((key) => (
        <label key={key} className="toggle">
          <input type="checkbox" checked={value[key] !== false} disabled={!onChange} onChange={(e) => set({ [key]: e.target.checked })} />
          <span>{game.toggles[key][0]}<small>{game.toggles[key][1]}</small></span>
        </label>
      ))}
    </section>
  );
}
