export type GameId = 'tft' | 'valorant' | 'swiftplay' | 'smash';
export type Level = 1 | 2 | 3 | 4;
/** Las dificultades más la del reto global. */
export type Tier = Level | 5;
export type Mode = 'chill' | 'normal' | 'caos' | 'infierno';

export type Kind =
  | 'trait' | 'duo' | 'unique' | 'star' | 'carry' | 'banTrait' | 'banCost' | 'rule' | 'feat' | 'items'
  | 'agent' | 'weapon' | 'banWeapon' | 'limit' | 'goal'
  | 'global';

/** Va con el texto ya escrito: todos ven lo mismo aunque sus datos difieran. */
export interface Condition {
  kind: Kind;
  level: Tier;
  /** Cuántos campeones pide de cada trait de `needs` (solo en `trait` y `duo`). */
  counts?: number[];
  title: string;
  detail: string;
  icon: string;
  /** Imágenes que acompañan al texto, como los objetos de una build. */
  images?: { src: string; alt: string }[];
  /** Texto corto para el hexágono cuando no hay imagen. */
  badge?: string;
  /** Lo que pide y lo que prohíbe; sirve para no repetirse ni contradecirse. */
  needs: string[];
  bans: string[];
}

export interface Options {
  mode: Mode;
  count: number;
  rerolls: number;
  /** Nadie comparte la condición principal (trait o agente). */
  distinct: boolean;
  /** TFT: campeones. Valorant: armas. */
  champions: boolean;
  restrictions: boolean;
  rules: boolean;
  /** TFT: suma el puesto. Valorant: suma la victoria. */
  placement: boolean;
  /** Reto imposible, el mismo para todos. Las salas viejas no lo traen. */
  global?: boolean;
  /** Rondas de la partida; 0 o sin valor es sin límite. */
  rounds?: number;
}

export type Mark = 'ok' | 'fail';

export interface Result { pid: string; name: string; done: number; total: number; place: number | null; note?: string; /** Atrapó la snitch. */ bonus?: boolean; /** Ganó la ronda por atraparla. */ won?: boolean; points: number }

/** Documento de la sala: lo escribe el anfitrión. */
export interface RoomDoc {
  v: number;
  by: string;
  /** Las salas anteriores a Valorant no lo traen. */
  game?: GameId;
  host: string;
  phase: 'lobby' | 'playing' | 'results';
  round: number;
  options: Options;
  hands: Record<string, Condition[]>;
  history: { round: number; results: Result[] }[];
  kicked: string[];
}

/** Documento de cada jugador. */
export interface PlayerDoc {
  v: number;
  by: string;
  pid: string;
  name: string;
  joined: number;
  left: boolean;
  /** Ronda a la que pertenecen las marcas de abajo. */
  round: number;
  marks: Record<number, Mark>;
  /** TFT: puesto. Valorant: 1 ganó, 2 perdió. */
  place: number | null;
  swaps: Record<number, Condition>;
  used: number;
  /** Agentes que no tiene desbloqueados. */
  locked?: string[];
}
