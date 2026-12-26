import type { GameId } from '../domain/types';
import { GAMES } from '../games';

export function GamePicker({ value, onPick, players = 0 }: { value: GameId; onPick: ((g: GameId) => void) | null; players?: number }) {
  return (
    <div className="segments" role="group" aria-label="Juego">
      {Object.values(GAMES).map((g) => (
        <button key={g.id} type="button" aria-pressed={value === g.id} disabled={!onPick || players > g.max}
          title={players > g.max ? `Máximo ${g.max} jugadores` : undefined} onClick={() => onPick?.(g.id)}>{g.name}</button>
      ))}
    </div>
  );
}
