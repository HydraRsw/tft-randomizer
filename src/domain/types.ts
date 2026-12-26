import type { Level } from '../data/set';

export type Kind = 'trait' | 'duo' | 'unique' | 'star' | 'carry' | 'banTrait' | 'banCost' | 'rule';
export type Mode = 'chill' | 'normal' | 'caos';

/** Va con el texto ya escrito: todos ven lo mismo aunque sus datos difieran. */
export interface Condition {
  kind: Kind;
  level: Level;
  /** Umbral pedido, solo en `trait`. */
  n?: number;
  title: string;
  detail: string;
  icon: string;
  /** Traits, campeones y costes que toca; sirve para no contradecirse. */
  needs: string[];
  bans: string[];
}

export interface Options {
  mode: Mode;
  count: number;
  rerolls: number;
  /** Nadie comparte trait principal. */
  distinct: boolean;
  champions: boolean;
  restrictions: boolean;
  rules: boolean;
  /** Suma también el puesto en la partida. */
  placement: boolean;
}

export type Mark = 'ok' | 'fail';

export interface Result { pid: string; name: string; done: number; total: number; place: number | null; points: number }

/** Documento de la sala: lo escribe el anfitrión. */
export interface RoomDoc {
  v: number;
  by: string;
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
  place: number | null;
  swaps: Record<number, Condition>;
  used: number;
}
