import type { Engine } from '../domain/deal';
import type { GameId, Options } from '../domain/types';
import { isFighter, loadSmash } from './smash';
import { loadTft } from './tft';
import { loadSwiftplay, loadValorant } from './valorant';

type Toggle = 'distinct' | 'champions' | 'restrictions' | 'rules' | 'placement' | 'global';

export interface Game {
  id: GameId;
  name: string;
  max: number;
  load: () => Promise<Engine>;
  note?: string;
  /** Cómo se llama lo que un jugador puede no tener desbloqueado, y cuáles de sus ids son. */
  unlock?: { one: string; many: string; owns: (id: string) => boolean };
  toggles: Record<Toggle, [label: string, help: string]>;
  /** Cómo le fue en la partida, aparte de las condiciones. */
  place: {
    question: string;
    choices: [value: number, label: string][];
    points: (n: number) => number;
    text: (n: number) => string;
  };
}

const GLOBAL: [string, string] = ['Snitch dorada', 'Un reto casi imposible, igual para todos. Quien lo logre gana la ronda al instante y suma 100 puntos.'];

/** Swiftplay es Valorant a 5 rondas: cambia el sorteo, no la sala. */
const VALORANT = {
  unlock: { one: 'agente', many: 'agentes', owns: (id: string) => !isFighter(id) },
  toggles: {
    distinct: ['Agentes distintos', 'Nadie recibe el mismo agente que otro.'],
    champions: ['Armas', 'Un reto con un arma concreta.'],
    restrictions: ['Prohibiciones', 'Armas, escudos o habilidades que no puedes usar.'],
    rules: ['Objetivos y reglas', 'Bajas, plantes, MVP y formas raras de jugar.'],
    placement: ['Sumar la victoria', 'Ganar la partida suma 5 puntos.'],
    global: GLOBAL,
  },
  place: {
    question: '¿Ganaste la partida?',
    choices: [[1, 'Ganamos'], [2, 'Perdimos']],
    points: (n) => (n === 1 ? 5 : 0),
    text: (n) => (n === 1 ? 'ganó' : 'perdió'),
  },
} satisfies Pick<Game, 'toggles' | 'place' | 'unlock'>;

export const GAMES: Record<GameId, Game> = {
  tft: {
    id: 'tft', name: 'TFT', max: 8, load: loadTft,
    toggles: {
      distinct: ['Traits principales distintos', 'Nadie recibe el mismo trait principal que otro.'],
      champions: ['Campeones', 'Estrellas, builds con objetos concretos y, en lo difícil, relevos, rachas y cambios de composición.'],
      restrictions: ['Prohibiciones', 'Traits o costes que no puedes usar.'],
      rules: ['Reglas de partida', 'Oro, aumentos, niveles y posición.'],
      placement: ['Sumar el puesto', 'El 1.º suma 8 puntos y el 8.º suma 1.'],
      global: GLOBAL,
    },
    place: {
      question: '¿En qué puesto quedaste?',
      choices: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => [n, String(n)]),
      points: (n) => 9 - n,
      text: (n) => `puesto ${n}`,
    },
  },
  valorant: {
    ...VALORANT, id: 'valorant', name: 'Valorant', max: 10, load: loadValorant,
    note: 'Mejor en partidas normales o personalizadas: hay condiciones que en competitivo perjudican a tu equipo.',
  },
  swiftplay: {
    ...VALORANT, id: 'swiftplay', name: 'Swiftplay', max: 10, load: loadSwiftplay,
    note: 'Valorant a 5 rondas: bajas, plantes y retos de agente ajustados a una partida corta.',
  },
  smash: {
    id: 'smash', name: 'Smash', max: 8, load: loadSmash,
    note: 'Pensado para 3 stocks y sin items, en 1v1 o free for all.',
    unlock: { one: 'personaje', many: 'personajes', owns: isFighter },
    toggles: {
      distinct: ['Personajes distintos', 'Nadie recibe el mismo personaje que otro.'],
      champions: ['Movimientos', 'Un reto con un movimiento concreto: F-smash, nair, back throw…'],
      restrictions: ['Prohibiciones', 'Smashes, aerials, grabs, shield o jumps que no puedes usar.'],
      rules: ['Objetivos y reglas', 'Parries, edgeguards, combos, taunts y formas raras de jugar.'],
      placement: ['Sumar el puesto', 'El 1.º suma 5 puntos, el 2.º 3, el 3.º 2 y el 4.º 1.'],
      global: GLOBAL,
    },
    place: {
      question: '¿En qué puesto quedaste?',
      choices: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => [n, String(n)]),
      points: (n) => [5, 3, 2, 1][n - 1] ?? 0,
      text: (n) => `puesto ${n}`,
    },
  },
};

export const TOGGLES: (Toggle & keyof Options)[] = ['distinct', 'champions', 'restrictions', 'rules', 'placement', 'global'];

const cache = new Map<GameId, Promise<Engine>>();
export function loadGame(id: GameId): Promise<Engine> {
  let p = cache.get(id);
  if (!p) {
    p = GAMES[id].load();
    p.catch(() => cache.delete(id));
    cache.set(id, p);
  }
  return p;
}
