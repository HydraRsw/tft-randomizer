import { useCallback, useEffect, useState } from 'react';
import type { Engine } from './domain/deal';
import type { GameId } from './domain/types';
import { loadGame } from './games';

/** Datos del juego elegido. `engine` es null mientras cargan. */
export function useEngine(id: GameId) {
  const [state, setState] = useState<{ id: GameId; engine: Engine | null; failed: boolean }>({ id, engine: null, failed: false });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    setState({ id, engine: null, failed: false });
    loadGame(id).then(
      (engine) => live && setState({ id, engine, failed: false }),
      () => live && setState({ id, engine: null, failed: true }),
    );
    return () => { live = false; };
  }, [id, attempt]);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { engine: state.id === id ? state.engine : null, failed: state.failed, retry };
}
