import type { Level } from '../domain/types';
import type { Weapon } from './valorant';

/** Un reto concreto con un arma. `title` va después del nombre: «Judge: 4 bajas». */
export interface Challenge { level: Level; title: string; detail: string; needs?: string[] }

/** 1: las que usa todo el mundo. 4: las que casi nadie elegiría. */
export function weaponTier(w: Weapon, swift: boolean): Level {
  // En Swiftplay dan 4250 por ronda como mucho: para la Operator hay que ahorrar.
  if (swift && w.cost > 4250) return 3;
  switch (w.category) {
    case 'Rifle': return w.cost >= 2900 ? 1 : 2;
    case 'SMG': return w.cost >= 1500 ? 2 : 3;
    case 'Sniper': return w.cost >= 4000 ? 2 : 3;
    case 'Sidearm': return 4;
    default: return 3;
  }
}

type PerLevel = [number, number, number, number];
// Fila: lo común que es el arma. Columna: dificultad. 0 = no sale.
const KILLS: PerLevel[] = [[5, 8, 12, 16], [3, 5, 8, 12], [2, 4, 6, 9], [2, 3, 5, 7]];
const KILLS_SWIFT: PerLevel[] = [[2, 4, 6, 8], [2, 3, 4, 6], [1, 2, 3, 5], [1, 2, 3, 4]];
const HEADS: PerLevel[] = [[1, 4, 6, 9], [1, 2, 4, 6], [0, 2, 3, 5], [0, 2, 3, 4]];
const HEADS_SWIFT: PerLevel[] = [[1, 2, 3, 5], [0, 1, 2, 3], [0, 1, 2, 3], [0, 1, 2, 3]];

const kills = (n: number) => (n === 1 ? 'una baja' : `${n} bajas`);

export function challengesFor(w: Weapon, swift: boolean): Challenge[] {
  const tier = weaponTier(w, swift);
  const out: Challenge[] = [];
  const add = (level: number, title: string, detail: string, ...needs: string[]) => {
    if (level >= 1 && level <= 4) out.push({ level: level as Level, title, detail, needs });
  };

  (swift ? KILLS_SWIFT : KILLS)[tier - 1].forEach((n, i) =>
    add(i + 1, kills(n), `Consigue ${kills(n)}${n > 1 ? ' o más' : ''} con ${w.name} en la partida.`));
  if (!['Shotgun', 'Sniper'].includes(w.category) && w.name !== 'Shorty') {
    (swift ? HEADS_SWIFT : HEADS)[tier - 1].forEach((n, i) => n &&
      add(i + 1, `${kills(n)} a la cabeza`, `Consigue ${kills(n)} con disparo a la cabeza usando ${w.name}.`));
  }
  add([1, 2, 2, 3][tier - 1], '2 bajas en una ronda', `Elimina a 2 rivales con ${w.name} en una misma ronda.`, 'g:multi');
  add([2, 3, 3, 4][tier - 1], '3 bajas en una ronda', `Elimina a 3 rivales con ${w.name} en una misma ronda.`, 'g:multi');
  add([3, 4, 4, 0][tier - 1], '4 bajas en una ronda', `Elimina a 4 rivales con ${w.name} en una misma ronda.`, 'g:multi');
  add([1, 2, 3, 3][tier - 1], 'primera baja', `Consigue la primera baja de una ronda con ${w.name}.`, 'g:primera');
  if (w.category !== 'Shotgun') {
    add(tier === 4 ? 3 : 2, 'baja a ciegas', `Elimina con ${w.name} a un rival a través de un humo o de una pared.`);
  }
  add([2, 3, 3, 4][tier - 1], 'gana el último duelo', `Quédate en un 1 contra 1 y gánalo con ${w.name}.`, 'g:clutch');

  add([1, 1, 2, 2][tier - 1], 'venganza', `Elimina con ${w.name} a quien acaba de eliminar a un compañero.`, 'g:venganza');
  add([1, 1, 2, 2][tier - 1], 'baja con la Spike plantada', `Elimina a un rival con ${w.name} después de que planten la Spike.`);
  add([2, 3, 3, 4][tier - 1], 'dos primeras bajas', `Consigue la primera baja en 2 rondas distintas con ${w.name}.`, 'g:primera');

  add([3, 4, 4, 4][tier - 1], 'gana un 1 contra 2', `Quédate solo contra 2 o más y gana la ronda con ${w.name}.`, 'g:clutch');
  add([3, 4, 4, 4][tier - 1], 'tres primeras bajas', `Consigue la primera baja en 3 rondas distintas con ${w.name}.`, 'g:primera');
  add([3, 4, 4, 4][tier - 1], `${swift ? 2 : 3} venganzas`, `Venga con ${w.name} a un compañero en ${swift ? 2 : 3} rondas distintas.`, 'g:venganza');
  add(4, 'ronda impecable', `Elimina a 3 rivales con ${w.name} en una ronda sin perder vida.`, 'g:multi');
  if (tier < 4) add(4, 'ace', `Elimina a los 5 rivales con ${w.name} en una misma ronda.`, 'g:multi');

  switch (w.category) {
    case 'Rifle':
      if (['Vandal', 'Phantom', 'Bulldog'].includes(w.name)) {
        add(3, 'dos en una ráfaga', `Elimina a 2 rivales con ${w.name} sin soltar el gatillo.`);
      }
      break;
    case 'Sniper':
      add(3, 'sin mira', `Elimina a un rival con ${w.name} sin usar la mira.`);
      if (w.name === 'Operator') add(4, 'dos con una bala', 'Elimina a 2 rivales con un solo disparo de Operator.');
      break;
    case 'Shotgun':
      add(3, 'baja en el aire', `Elimina a un rival con ${w.name} mientras saltas o caes.`, 'g:saltar');
      add(4, 'cazador aéreo', `Elimina a 2 rivales con ${w.name} mientras saltas o caes, en la partida.`, 'g:saltar');
      break;
    case 'Heavy':
      add(2, '2 bajas sin recargar', `Elimina a 2 rivales con ${w.name} sin recargar entre uno y otro.`);
      add(3, '3 bajas sin recargar', `Elimina a 3 rivales con ${w.name} sin recargar.`);
      break;
    case 'SMG':
      add(2, 'baja a la carrera', `Elimina a un rival con ${w.name} mientras corres.`, 'g:paso');
      add(3, 'dos a la carrera', `Elimina a 2 rivales con ${w.name} mientras corres, en la partida.`, 'g:paso');
      break;
    case 'Sidearm':
      add(1, 'baja en ronda de pistolas', `Elimina a un rival con ${w.name} en una ronda de pistolas.`, 'g:pistolas');
      add(2, 'baja fuera de pistolas', `Elimina a un rival con ${w.name} en una ronda que no sea de pistolas.`);
      add(4, 'David contra Goliat', `Elimina con ${w.name} a 3 rivales que lleven rifle o francotirador.`);
      break;
  }
  return out;
}
