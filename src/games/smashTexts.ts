import type { Text } from './valorantTexts';

const KO = 'g:ko', COMBO = 'g:combo', EDGE = 'g:edgeguard', PARRY = 'g:parry', LIFE = 'g:stock', PERCENT = 'g:percent', TOP = 'g:puesto',
  TAUNT = 'g:taunt', VOICE = 'g:voz', JUMP = 'g:jump', DEFENSE = 'g:defensa', LEDGE = 'g:ledge', PAD = 'g:control', SCREEN = 'g:pantalla',
  SOUND = 'g:sonido', MOVE = 'g:movimiento', FIRST = 'g:primera', TECH = 'g:tech', CENTER = 'g:centro', FAST = 'g:tiempo';

const t = (level: Text['level'], title: string, detail: string, ...needs: string[]): Text => ({ level, title, detail, needs });

/** Lo que no puedes hacer. `bans` evita pedir a la vez lo que se prohíbe. */
export const SMASH_BANS: Text[] = [
  { level: 1, title: 'Sin down smash', detail: 'No uses down smash en toda la partida.', bans: ['mv:dsmash'] },
  { level: 1, title: 'Sin jab', detail: 'No uses jab en toda la partida.', bans: ['mv:jab'] },
  { level: 1, title: 'Sin dash attack', detail: 'No uses dash attack en toda la partida.', bans: ['mv:dash'] },
  { level: 1, title: 'Sin up smash', detail: 'No uses up smash en toda la partida.', bans: ['mv:usmash'] },
  { level: 2, title: 'Sin F-smash', detail: 'No uses F-smash en toda la partida.', bans: ['mv:fsmash'] },
  { level: 2, title: 'Sin grabs', detail: 'No hagas ningún grab en toda la partida.', bans: ['mv:grab'] },
  { level: 2, title: 'Sin tilts', detail: 'No uses F-tilt, up tilt ni down tilt.', bans: ['mv:tilt'] },
  { level: 2, title: 'Sin nair', detail: 'No uses nair en toda la partida.', bans: ['mv:nair'] },
  { level: 2, title: 'Sin bair', detail: 'No uses bair en toda la partida.', bans: ['mv:bair'] },
  { level: 2, title: 'Sin fair', detail: 'No uses fair en toda la partida.', bans: ['mv:fair'] },
  { level: 3, title: 'Sin smashes', detail: 'No uses ningún smash en toda la partida.', bans: ['mv:smash'] },
  { level: 3, title: 'Sin specials', detail: 'No uses specials, salvo Up B para regresar.', bans: ['mv:special'] },
  { level: 3, title: 'Sin aerials', detail: 'No uses ningún aerial en toda la partida.', bans: ['mv:aerial'] },
  { level: 3, title: 'Sin smashes ni grabs', detail: 'No uses smashes ni grabs en toda la partida.', bans: ['mv:smash', 'mv:grab'] },
  { level: 4, title: 'Sin smashes ni aerials', detail: 'No uses smashes ni aerials en toda la partida.', bans: ['mv:smash', 'mv:aerial'] },
  { level: 4, title: 'Sin smashes ni specials', detail: 'No uses smashes ni specials, salvo Up B para regresar.', bans: ['mv:smash', 'mv:special'] },
  { level: 4, title: 'Sin aerials ni specials', detail: 'No uses aerials ni specials, salvo Up B para regresar.', bans: ['mv:aerial', 'mv:special'] },
  { level: 4, title: 'Solo aerials y grabs', detail: 'No uses jab, dash attack, tilts, smashes ni specials, salvo Up B para regresar.', bans: ['mv:jab', 'mv:dash', 'mv:tilt', 'mv:smash', 'mv:special'] },
];

export const SMASH_LIMITS: Text[] = [
  t(1, 'Sin spot dodge', 'No hagas spot dodge en toda la partida.', DEFENSE),
  t(1, 'Sin air dodge', 'No hagas air dodge en toda la partida.', DEFENSE),
  t(1, 'Sin short hop', 'Todos tus jumps tienen que ser full hop.', JUMP),
  t(2, 'Sin rolls', 'No hagas rolls en toda la partida.', DEFENSE),
  t(2, 'Sin double jump en el escenario', 'Usa el double jump solo para regresar.', JUMP),
  t(2, 'Sin correr', 'Solo puedes caminar: nada de dash ni run.', MOVE),
  t(2, 'Sin fast fall', 'No hagas fast fall en toda la partida.', MOVE),
  t(2, 'Fuera de las plataformas', 'No te subas a ninguna plataforma.', CENTER),
  { level: 3, title: 'Sin shield', detail: 'No uses shield en toda la partida.', needs: [DEFENSE], bans: ['mv:shield'] },
  t(3, 'Sin dodges', 'No hagas spot dodge, roll ni air dodge.', DEFENSE),
  t(3, 'Sin agarrarte del ledge', 'Regresa siempre directo al escenario, sin tocar el ledge.', LEDGE),
  t(3, 'Nunca retrocedas', 'No camines ni corras alejándote de un rival en el suelo.', MOVE),
  t(3, 'Un movimiento por stock', 'No repitas el movimiento con el que consigas un KO.', KO),
  { level: 4, title: 'Sin jump', detail: 'No saltes en toda la partida, salvo para regresar.', needs: [JUMP], bans: ['mv:aerial'] },
  { level: 4, title: 'Sin defensa', detail: 'Nada de shield, rolls, spot dodge ni air dodge.', needs: [DEFENSE], bans: ['mv:shield'] },
  t(4, 'Movimientos únicos', 'No uses el mismo movimiento dos veces seguidas en toda la partida.', KO),
  t(4, 'Un solo lado', 'No cruces nunca el centro del escenario, salvo para regresar.', CENTER),
];

export const SMASH_GOALS: Text[] = [
  t(1, 'Parry', 'Haz un parry.', PARRY), t(1, 'Tech', 'Haz un tech y evita el siguiente golpe.', TECH), t(1, 'Dos grabs seguidos', 'Conecta 2 grabs seguidos a un mismo rival.'),
  t(1, 'Sobrevive al 100', 'Llega a 100 % sin perder el stock.', PERCENT), t(1, 'Ledge trump', 'Quítale el ledge a un rival.', LEDGE), t(1, 'Un minuto vivo', 'No pierdas ningún stock en el primer minuto.', LIFE),
  t(1, 'Footstool', 'Haz un footstool a un rival.', JUMP), t(1, 'Punish', 'Castiga un roll o un dodge con un golpe.'), t(1, 'Combo saludable', 'Haz un combo de 30 % o más.', COMBO),
  t(2, 'Tres parries', 'Haz 3 parries en la partida.', PARRY), t(2, 'Sobrevive al 130', 'Llega a 130 % sin perder el stock.', PERCENT), t(2, 'Shield break', 'Rompe el shield de un rival.', 'mv:shieldbreak'),
  t(2, 'Primer stock tuyo', 'Quita un stock antes de perder el primero.', FIRST), t(2, 'Dos KOs', 'Consigue 2 KOs.', KO), t(2, 'Two-frame', 'Golpea a un rival justo cuando agarra el ledge.', LEDGE, EDGE),
  t(2, 'Parry to KO', 'Haz un parry y contesta con un golpe fuerte.', PARRY), t(2, 'Sin SD', 'Termina la partida sin ningún self-destruct y con al menos un KO.', LIFE), t(2, 'Read', 'Adivina un roll o un tech y castígalo con un smash.', TECH),
  t(2, 'KO por arriba', 'Consigue un KO por la blast zone de arriba.', KO), t(2, 'KO lateral', 'Consigue un KO por un lado antes del 110 %.', KO), t(2, 'Mucho daño', 'Haz 250 % de daño en total.', PERCENT),
  t(3, 'Tres KOs', 'Consigue 3 KOs.', KO), t(3, 'Sobrevive al 160', 'Llega a 160 % sin perder el stock.', PERCENT), t(3, 'Dos stocks de ventaja', 'Ponte 2 stocks por delante de un rival.', LIFE),
  t(3, 'Shield break KO', 'Rompe un shield y consigue ese KO.', 'mv:shieldbreak'), t(3, 'Combo mortal', 'Consigue un KO con un combo de 4 golpes o más.', COMBO), t(3, 'KO por abajo', 'Consigue un KO por la blast zone de abajo.', EDGE),
  t(3, 'Cinco parries', 'Haz 5 parries en la partida.', PARRY), t(3, 'Stage spike', 'Consigue un KO rebotando a un rival contra el borde del escenario.', EDGE), t(3, 'KO y regreso', 'Consigue un KO offstage muy abajo y regresa con vida.', EDGE),
  t(3, 'Comeback', 'Ve perdiendo por un stock y termina ganando.', LIFE), t(3, 'KO rápido', 'Consigue un KO en los primeros 30 segundos.', FAST, FIRST), t(3, 'Gran daño', 'Haz 350 % de daño en total.', PERCENT),
  t(4, 'Sin perder stocks', 'Gana la partida sin perder ningún stock.', LIFE), t(4, 'Two for one', 'Consigue 2 KOs en menos de 15 segundos.', KO, FAST), t(4, 'Sobrevive al 200', 'Llega a 200 % sin perder el stock.', PERCENT),
  t(4, 'Reverse sweep', 'Gana después de quedarte con un solo stock y el rival con todos.', LIFE), t(4, 'KO antes del 25', 'Consigue un KO antes del 25 %.', KO), t(4, 'Combo de 10', 'Haz un combo de 10 golpes o más.', COMBO),
  t(4, 'Ocho parries', 'Haz 8 parries en la partida.', PARRY), t(4, 'Double KO', 'Consigue un KO en el mismo instante en que tú pierdes el stock, y gana.', KO), t(4, 'Dos stage spikes', 'Consigue 2 KOs rebotando a rivales contra el borde del escenario.', EDGE),
  t(4, 'Footstool KO', 'Consigue un KO con un footstool offstage.', JUMP, EDGE), t(4, 'Speedrun', 'Gana la partida en menos de 90 segundos.', FAST), t(4, 'Dos shield breaks', 'Rompe 2 shields en la partida.', 'mv:shieldbreak'),
  t(4, 'Último hit', 'Gana la partida con un spike o un stage spike.', EDGE, TOP), t(4, 'Clutch', 'Gana estando a 150 % o más en tu último stock.', PERCENT, LIFE),
];

export const SMASH_RULES: Text[] = [
  t(1, 'Taunt de victoria', 'Haz un taunt después de cada KO.', TAUNT), t(1, 'Buen perdedor', 'Felicita en voz alta a quien te quite un stock.', VOICE), t(1, 'Comentarista', 'Narra tus KOs como en un torneo.', VOICE),
  t(1, 'Saludo inicial', 'Empieza la partida con un crouch de saludo y no pegues hasta que te respondan o te peguen.', TAUNT), t(1, 'Skin rara', 'Usa el color de tu personaje que menos te guste.'), t(1, 'Baile en el ledge', 'Agárrate del ledge 5 veces.', LEDGE),
  t(2, 'Tres taunts', 'Haz los 3 taunts distintos en la partida.', TAUNT), t(2, 'Revancha', 'Tu siguiente golpe tiene que ser contra quien te quitó el último stock.'), t(2, 'Teabag', 'Haz crouch 3 veces después de cada KO.', TAUNT),
  t(2, 'Grito de guerra', 'Di en voz alta el nombre de cada special que uses.', VOICE), t(2, 'Stick de specials', 'Juega con el stick derecho configurado en specials.', PAD), t(2, 'Solo short hops', 'En el escenario, haz solo short hops.', JUMP),
  t(2, 'Rey del centro', 'Pelea siempre desde el centro del escenario: vuelve a él después de cada KO.', CENTER), t(2, 'Silencio', 'No hables en toda la partida.', VOICE), t(2, 'Hit and run', 'Después de conectar un golpe, aléjate antes de volver a pegar.', MOVE),
  t(3, 'Taunt arriesgado', 'Completa 5 taunts en la partida sin que te interrumpan.', TAUNT), t(3, 'Sin sonido', 'Juega con el volumen en cero.', SOUND), t(3, 'Control prestado', 'Juega con el control de otra persona, con su configuración.', PAD),
  t(3, 'Tap jump', 'Juega con tap jump activado, o desactivado si siempre lo usas.', PAD), t(3, 'Siempre offstage', 'Persigue offstage a cada rival que saques del escenario.', EDGE), t(3, 'Pacifista del suelo', 'Golpea solo mientras estás en el aire.', JUMP),
  t(3, 'Espera al respawn', 'Espera a cada rival justo debajo de su plataforma de respawn.'), t(3, 'Stick de lado', 'Juega sentado de lado respecto a la pantalla.', SCREEN), t(3, 'A la misma altura', 'Pelea todo el tiempo desde una plataforma, salvo para regresar.', CENTER),
  t(4, 'De pie y lejos', 'Juega de pie, lo más lejos de la pantalla que puedas.', SCREEN), t(4, 'Pulgares cruzados', 'Juega un stock entero con las manos cruzadas en el control.', PAD), t(4, 'Un ojo cerrado', 'Juega toda la partida con un ojo cerrado.', SCREEN),
  t(4, 'Botones al azar', 'Otra persona cambia tu configuración de botones antes de empezar.', PAD), t(4, 'Taunt obligatorio', 'No puedes volver a pegar hasta completar un taunt después de cada KO.', TAUNT), t(4, 'Relator total', 'Narra toda la partida sin callarte más de 5 segundos.', VOICE),
  t(4, 'Joy-Con solo', 'Juega con un solo Joy-Con de lado.', PAD), t(4, 'Kamikaze', 'Persigue offstage a cada rival y no regreses hasta golpearlo o que regrese.', EDGE), t(4, 'Pantalla de cabeza', 'Juega un stock viendo la pantalla con la cabeza de lado.', SCREEN),
];

export const SMASH_GLOBALS: Omit<Text, 'level'>[] = [
  { title: 'Perfect game', detail: 'Gana sin perder ningún stock y sin pasar nunca del 50 %.', needs: [LIFE] },
  { title: '0 to death', detail: 'Haz un 0 to death: un KO con un solo combo que empiece en 0 %.', needs: [COMBO] },
  { title: 'Triple spike', detail: 'Consigue 3 KOs con spikes o stage spikes.', needs: [EDGE] },
  { title: 'Sin saltar y campeón', detail: 'Gana la partida sin hacer un solo jump, salvo para regresar.', needs: [JUMP], bans: ['mv:aerial'] },
  { title: 'Sin defensa y campeón', detail: 'Gana sin usar shield, rolls, spot dodge ni air dodge.', needs: [DEFENSE], bans: ['mv:shield'] },
  { title: 'Una sola mano', detail: 'Gana la partida jugando con una sola mano.', needs: [PAD] },
  { title: 'Remontada imposible', detail: 'Gana después de quedarte con un stock a más de 150 % mientras un rival conserva todos los suyos.', needs: [LIFE, PERCENT] },
  { title: 'KO de cero', detail: 'Consigue un KO a un rival que esté a menos de 10 %.', needs: [KO] },
  { title: 'Veinte golpes', detail: 'Haz un combo de 20 golpes o más.', needs: [COMBO] },
  { title: 'Muro de parries', detail: 'Haz 5 parries seguidos sin que te golpeen entre uno y otro.', needs: [PARRY] },
  { title: 'Blitz', detail: 'Gana la partida en menos de 45 segundos.', needs: [FAST] },
  { title: 'Inmortal', detail: 'Llega a 300 % en un stock y gana la partida.', needs: [PERCENT] },
  { title: 'A ciegas', detail: 'Consigue un KO con los ojos cerrados.', needs: [SCREEN] },
  { title: 'Jab de oro', detail: 'Consigue 2 KOs con jab.', needs: ['mv:jab', KO] },
];
