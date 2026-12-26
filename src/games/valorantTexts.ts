import type { Level } from '../domain/types';

/** Condiciones de Valorant escritas a mano. Los nombres de habilidades son los del cliente en español (Latinoamérica). */
export interface Text { level: Level; title: string; detail: string; needs?: string[]; bans?: string[] }

/** Reto que acompaña al agente: de su rol o propio. */
export interface SkillText extends Text { role?: string; agent?: string }

// Etiquetas compartidas: dos condiciones con la misma etiqueta no salen juntas.
export const GUN = 'g:arma';
/** La lleva todo reto con un arma concreta. */
export const WEAPON = 'g:reto-arma';
const SHIELD = 'g:escudo', ABILITY = 'g:habilidad', KILLS = 'g:bajas', ASSISTS = 'g:asistencias', SPIKE = 'g:plantar',
  DEFUSE = 'g:desactivar', FIRST = 'g:primera', SOUND = 'g:sonido', KNIFE = 'g:cuchillo', CLUTCH = 'g:clutch', MVP = 'g:mvp',
  MULTI = 'g:multi', ALIVE = 'g:vivo', RATIO = 'g:diferencia', ENTRY = 'g:entrada', CROUCH = 'g:agacharse', WALK = 'g:paso',
  FLOOR = 'g:suelo', MOUSE = 'g:raton', PISTOL = 'g:pistolas';

export const LIMITS: Text[] = [
  { level: 1, title: 'Sin escudo pesado', detail: 'Como mucho, escudo ligero.', needs: [SHIELD] },
  { level: 1, title: 'Sin orbes', detail: 'No recojas ningún orbe de definitiva del mapa.' },
  { level: 1, title: 'Nada del suelo', detail: 'No recojas armas del suelo en toda la partida.', needs: [FLOOR] },
  { level: 2, title: 'Sin escudos', detail: 'No compres ningún escudo en toda la partida.', needs: [SHIELD] },
  { level: 2, title: 'Sin definitiva', detail: 'No uses tu definitiva en toda la partida.', needs: [ABILITY] },
  { level: 2, title: 'Siempre corriendo', detail: 'No camines en silencio en toda la partida.', needs: [WALK] },
  { level: 3, title: 'Sin habilidades', detail: 'No uses ninguna habilidad, tampoco la definitiva.', needs: [ABILITY] },
  { level: 3, title: 'Una por ronda', detail: 'Usa como mucho una habilidad en cada ronda, contando la definitiva.', needs: [ABILITY] },
  { level: 3, title: 'Sin mira', detail: 'Nunca apuntes con la mira: dispara siempre desde la cadera.', bans: ['cat:Sniper'] },
  { level: 3, title: 'Cuchillo guardado', detail: 'No saques el cuchillo nunca, ni para correr más rápido.', needs: [KNIFE] },
  { level: 4, title: 'Solo armas', detail: 'No compres escudos ni uses habilidades en toda la partida.', needs: [SHIELD, ABILITY] },
  { level: 4, title: 'De puntillas', detail: 'Camina en silencio siempre que haya rivales vivos. Nada de correr.', needs: [WALK] },
];

export const GOALS: Text[] = [
  { level: 1, title: '10 bajas', detail: 'Termina la partida con 10 bajas o más.', needs: [KILLS] },
  { level: 1, title: '5 asistencias', detail: 'Termina la partida con 5 asistencias o más.', needs: [ASSISTS] },
  { level: 1, title: 'Una primera baja', detail: 'Consigue la primera baja de una ronda.', needs: [FIRST] },
  { level: 1, title: 'Planta la Spike', detail: 'Plántala al menos una vez.', needs: [SPIKE] },
  { level: 1, title: 'Desactiva la Spike', detail: 'Desactívala al menos una vez.', needs: [DEFUSE] },
  { level: 1, title: 'Doble baja', detail: 'Elimina a 2 rivales en una misma ronda.', needs: [MULTI] },
  { level: 1, title: 'Estreno', detail: 'Elimina a un rival en una ronda de pistolas.', needs: [PISTOL] },
  { level: 2, title: '15 bajas', detail: 'Termina la partida con 15 bajas o más.', needs: [KILLS] },
  { level: 2, title: '8 asistencias', detail: 'Termina la partida con 8 asistencias o más.', needs: [ASSISTS] },
  { level: 2, title: 'Tres primeras bajas', detail: 'Consigue la primera baja en 3 rondas distintas.', needs: [FIRST] },
  { level: 2, title: 'Planta 3 veces', detail: 'Planta la Spike en 3 rondas distintas.', needs: [SPIKE] },
  { level: 2, title: 'Desactiva 2 veces', detail: 'Desactiva la Spike en 2 rondas distintas.', needs: [DEFUSE] },
  { level: 2, title: 'Triple baja', detail: 'Elimina a 3 rivales en una misma ronda.', needs: [MULTI] },
  { level: 2, title: 'Saldo positivo', detail: 'Termina con más bajas que muertes.', needs: [RATIO] },
  { level: 2, title: 'Sobrevive 8 rondas', detail: 'Llega con vida al final de 8 rondas.', needs: [ALIVE] },
  { level: 2, title: 'A través de la pared', detail: 'Elimina a un rival disparando a través de una superficie.' },
  { level: 3, title: '20 bajas', detail: 'Termina la partida con 20 bajas o más.', needs: [KILLS] },
  { level: 3, title: '12 asistencias', detail: 'Termina la partida con 12 asistencias o más.', needs: [ASSISTS] },
  { level: 3, title: 'Baja con cuchillo', detail: 'Elimina a un rival con el cuchillo.', needs: [KNIFE] },
  { level: 3, title: 'Gana un 1 contra 2', detail: 'Quédate solo contra 2 o más y gana la ronda.', needs: [CLUTCH] },
  { level: 3, title: 'MVP de tu equipo', detail: 'Termina con la mejor puntuación de combate de tu equipo.', needs: [MVP] },
  { level: 3, title: 'Planta 5 veces', detail: 'Planta la Spike en 5 rondas distintas.', needs: [SPIKE] },
  { level: 3, title: 'Planta y defiende', detail: 'Planta la Spike y elimina a 2 rivales después, en la misma ronda.', needs: [SPIKE] },
  { level: 3, title: 'Cuatro bajas en una ronda', detail: 'Elimina a 4 rivales en una misma ronda.', needs: [MULTI] },
  { level: 3, title: 'Saldo de +5', detail: 'Termina con al menos 5 bajas más que muertes.', needs: [RATIO] },
  { level: 3, title: 'Sobrevive 12 rondas', detail: 'Llega con vida al final de 12 rondas.', needs: [ALIVE] },
  { level: 4, title: 'Seis primeras bajas', detail: 'Consigue la primera baja en 6 rondas distintas.', needs: [FIRST] },
  { level: 4, title: 'Gana un 1 contra 3', detail: 'Quédate solo contra 3 o más y gana la ronda.', needs: [CLUTCH] },
  { level: 4, title: 'Tres bajas con cuchillo', detail: 'Elimina a 3 rivales con el cuchillo en la partida.', needs: [KNIFE] },
  { level: 4, title: 'Ace', detail: 'Elimina a los 5 rivales en una misma ronda.', needs: [MULTI] },
  { level: 4, title: 'MVP de la partida', detail: 'Termina con la mejor puntuación de combate de los dos equipos.', needs: [MVP] },
  { level: 4, title: '30 bajas', detail: 'Termina la partida con 30 bajas o más.', needs: [KILLS] },
  { level: 4, title: 'Saldo de +10', detail: 'Termina con al menos 10 bajas más que muertes.', needs: [RATIO] },
  { level: 4, title: 'Desactivado ninja', detail: 'Desactiva la Spike con al menos un rival vivo.', needs: [DEFUSE] },
  { level: 4, title: 'Tres triples', detail: 'Elimina a 3 rivales o más en 3 rondas distintas.', needs: [MULTI] },
];

export const RULES: Text[] = [
  { level: 1, title: 'Comentarista', detail: 'Narra en voz alta todas tus bajas, como en un torneo.' },
  { level: 1, title: 'Buen compañero', detail: 'Cómprale un arma a alguien de tu equipo al menos 3 veces.' },
  { level: 1, title: 'Club de fans', detail: 'Felicita por voz cada baja de tus compañeros.' },
  { level: 1, title: 'Últimas palabras', detail: 'Cada vez que mueras, di por voz dónde está quien te eliminó.' },
  { level: 2, title: 'Recarga compulsiva', detail: 'Recarga justo después de cada baja, pase lo que pase.' },
  { level: 2, title: 'Rodillas malas', detail: 'No te agaches en toda la partida.', needs: [CROUCH] },
  { level: 2, title: 'Reverencia', detail: 'Agáchate 3 veces después de cada baja, aunque sigan disparando.', needs: [CROUCH] },
  { level: 2, title: 'Primero en entrar', detail: 'En ataque, entra siempre antes que tu equipo al sitio.', needs: [ENTRY] },
  { level: 2, title: 'La sombra', detail: 'Elige a un compañero y no te separes de él mientras esté vivo.', needs: [ENTRY] },
  { level: 3, title: 'De segunda mano', detail: 'Desde la ronda 3, usa solo armas que recojas del suelo.', needs: [GUN, FLOOR], bans: [WEAPON] },
  { level: 3, title: 'Media parte en silencio', detail: 'Juega la primera mitad con el sonido del juego apagado.', needs: [SOUND] },
  { level: 3, title: 'Por mi cuenta', detail: 'En ataque, ve siempre por un camino distinto al de tu equipo.', needs: [ENTRY] },
  { level: 3, title: 'Doble sensibilidad', detail: 'Juega toda la partida con el doble de tu sensibilidad.', needs: [MOUSE] },
  { level: 3, title: 'Sin minimapa', detail: 'Tapa el minimapa con un papel o la mano durante toda la partida.' },
  { level: 4, title: 'Partida en silencio', detail: 'Juega toda la partida con el sonido del juego apagado.', needs: [SOUND] },
  { level: 4, title: 'Cuchillo de pistolas', detail: 'Juega las dos rondas de pistola solo con el cuchillo.', needs: [KNIFE, PISTOL] },
  { level: 4, title: 'La otra mano', detail: 'Usa el ratón con la mano contraria durante toda la primera mitad.', needs: [MOUSE] },
];

const byRole = (role: string, list: Text[]): SkillText[] => list.map((x) => ({ ...x, role }));
const byAgent = (agent: string, list: Text[]): SkillText[] => list.map((x) => ({ ...x, agent, needs: [ABILITY, ...(x.needs ?? [])] }));

export const SKILLS: SkillText[] = [
  ...byRole('Duelista', [
    { level: 1, title: 'Abre el camino', detail: 'En 3 rondas de ataque, sé el primero de tu equipo en entrar al sitio.', needs: [ENTRY] },
    { level: 2, title: 'Doble en cadena', detail: 'Elimina a 2 rivales o más en 4 rondas distintas.', needs: [MULTI] },
    { level: 3, title: 'El que más mata', detail: 'Termina con más bajas que el resto de tu equipo.', needs: [MVP] },
    { level: 4, title: 'Duelista de verdad', detail: 'Termina con 25 bajas o más y con más bajas que muertes.', needs: [KILLS, RATIO] },
  ]),
  ...byRole('Controlador', [
    { level: 1, title: 'Humo en cada ronda', detail: 'Lanza al menos un humo en todas las rondas en las que tengas uno.', needs: [ABILITY] },
    { level: 2, title: 'Baja a través del humo', detail: 'Elimina a un rival disparando a través de uno de tus humos.', needs: [ABILITY] },
    { level: 3, title: 'Tapa la Spike', detail: 'Gana una ronda desactivando, o impidiendo que desactiven, gracias a tu humo.', needs: [ABILITY] },
    { level: 4, title: 'Fantasma del humo', detail: 'Elimina a 4 rivales a través de tus humos en la partida.', needs: [ABILITY] },
  ]),
  ...byRole('Iniciador', [
    { level: 1, title: 'Primero la habilidad', detail: 'En ataque, no entres al sitio sin usar antes una habilidad.', needs: [ABILITY] },
    { level: 2, title: 'Pase de gol', detail: 'Tus compañeros eliminan a 3 rivales afectados por tus habilidades.', needs: [ABILITY, ASSISTS] },
    { level: 3, title: 'Más asistencias que nadie', detail: 'Termina con más asistencias que el resto de tu equipo.', needs: [ASSISTS] },
    { level: 4, title: '15 asistencias', detail: 'Termina la partida con 15 asistencias o más.', needs: [ASSISTS] },
  ]),
  ...byRole('Centinela', [
    { level: 1, title: 'Cuida la espalda', detail: 'En ataque, vigila el flanco de tu equipo en 4 rondas.', needs: [ENTRY] },
    { level: 2, title: 'Dueño del sitio', detail: 'En defensa, empieza siempre en el mismo sitio y no rotes hasta que planten.' },
    { level: 3, title: 'Aquí no se planta', detail: 'Defiende tu sitio en 5 rondas sin que planten en él.' },
    { level: 4, title: 'Muralla', detail: 'Elimina a 3 rivales en una misma ronda defendiendo tu sitio, y hazlo 2 veces.', needs: [MULTI] },
  ]),

  ...byAgent('Jett', [
    { level: 3, title: 'Lluvia de cuchillas', detail: 'Elimina a 2 rivales en una ronda con Tormenta de Cuchillas.' },
    { level: 3, title: 'Sin impulso', detail: 'No uses Impulso Ciclón en toda la partida.' },
    { level: 4, title: 'Cinco cuchillas', detail: 'Elimina a 3 rivales en una ronda con Tormenta de Cuchillas.' },
  ]),
  ...byAgent('Raze', [
    { level: 2, title: 'Baja con Tumbadivas', detail: 'Elimina a un rival con tu definitiva.' },
    { level: 3, title: 'Buen perro', detail: 'Elimina a un rival con Bumbot.' },
    { level: 4, title: 'Doble cohete', detail: 'Elimina a 2 rivales con un solo disparo de Tumbadivas.' },
  ]),
  ...byAgent('Phoenix', [
    { level: 2, title: 'Segunda vida', detail: 'Elimina a un rival mientras Va de Fuego está activo.' },
    { level: 3, title: 'Baja quemada', detail: 'Elimina a un rival con el fuego de Manitas Calientes o Muro Abrasador.' },
    { level: 4, title: 'Ave fénix', detail: 'Elimina a 3 rivales en una ronda mientras Va de Fuego está activo.' },
  ]),
  ...byAgent('Reyna', [
    { level: 2, title: 'La reina manda', detail: 'Elimina a 2 rivales en una ronda con La Emperatriz activa.' },
    { level: 3, title: 'Sin escapatoria', detail: 'No uses Desechar en toda la partida.' },
    { level: 4, title: 'Emperatriz absoluta', detail: 'Elimina a 4 rivales en una ronda con La Emperatriz activa.' },
  ]),
  ...byAgent('Yoru', [
    { level: 2, title: 'Por la espalda', detail: 'Teletranspórtate con Infiltración y elimina a un rival justo después.' },
    { level: 3, title: 'Mordió el anzuelo', detail: 'Elimina a un rival que haya disparado a tu Engaño.' },
    { level: 4, title: 'Nunca estuve ahí', detail: 'Elimina a 2 rivales en una ronda después de salir de Cambio Dimensional.' },
  ]),
  ...byAgent('Neon', [
    { level: 2, title: 'Alto voltaje', detail: 'Elimina a un rival con Potencia Máxima.' },
    { level: 3, title: 'Baja en deslizamiento', detail: 'Elimina a un rival mientras te deslizas.' },
    { level: 4, title: 'Cortocircuito', detail: 'Elimina a 3 rivales en una ronda con Potencia Máxima.' },
  ]),
  ...byAgent('Iso', [
    { level: 2, title: 'Duelo ganado', detail: 'Gana un duelo de Lista Negra.' },
    { level: 3, title: 'Doble duelo', detail: 'Gana 2 duelos de Lista Negra en la partida.' },
    { level: 4, title: 'Intocable', detail: 'Elimina a 3 rivales en una ronda sin perder vida, gracias a tus escudos.' },
  ]),
  ...byAgent('Waylay', [
    { level: 2, title: 'Ida y vuelta', detail: 'Elimina a un rival y vuelve a tu marcador con Refracción en 2 rondas.' },
    { level: 4, title: 'A la velocidad de la luz', detail: 'Elimina a 3 rivales en una ronda en la que uses Ilusión Convergente.' },
  ]),
  ...byAgent('Hush', [
    { level: 2, title: 'Pies en el aire', detail: 'Elimina a un rival levantado por Suspensión.' },
    { level: 3, title: 'Ven aquí', detail: 'Elimina a un rival atraído por Cinestesia.' },
    { level: 4, title: 'Gravedad cero', detail: 'Elimina a 2 rivales levantados por la misma Suspensión.' },
  ]),

  ...byAgent('Sova', [
    { level: 3, title: 'Cazador furtivo', detail: 'Elimina a un rival con Furia del Cazador.' },
    { level: 4, title: 'Flecha mortal', detail: 'Elimina a un rival con Proyectil Eléctrico.' },
  ]),
  ...byAgent('Fade', [
    { level: 2, title: 'Pesadilla', detail: 'Elimina a un rival inmovilizado por Capturar.' },
    { level: 2, title: 'Rastro de sangre', detail: 'Elimina a 3 rivales marcados con Rastro de Terror.' },
    { level: 4, title: 'Noche eterna', detail: 'Elimina a 3 rivales en una ronda en la que uses Anochecer.' },
  ]),
  ...byAgent('Breach', [
    { level: 2, title: 'Terremoto', detail: 'Elimina a un rival conmocionado por ti.' },
    { level: 3, title: 'Baja con Réplica', detail: 'Elimina a un rival con Réplica.' },
    { level: 4, title: 'Epicentro', detail: 'Elimina a 2 rivales conmocionados por el mismo Trueno Rodante.' },
  ]),
  ...byAgent('KAY/O', [
    { level: 2, title: 'Sin poderes', detail: 'Elimina a un rival suprimido por ti.' },
    { level: 3, title: 'Metralla', detail: 'Elimina a un rival con FRAG/mentación.' },
    { level: 4, title: 'Apagón', detail: 'Elimina a 3 rivales en una ronda con NULL/cmd activo.' },
  ]),
  ...byAgent('Skye', [
    { level: 1, title: 'Doctora de campo', detail: 'Cura a tus compañeros con Regeneración en 4 rondas.' },
    { level: 2, title: 'Mira el pajarito', detail: 'Elimina a un rival cegado por Luz Guía.' },
    { level: 4, title: 'La manada', detail: 'Elimina a 3 rivales en una ronda en la que uses Buscadores.' },
  ]),
  ...byAgent('Gekko', [
    { level: 1, title: 'Que lo haga Carnalito', detail: 'Planta o desactiva la Spike con Carnalito.', needs: [SPIKE] },
    { level: 2, title: 'Recicla', detail: 'Recupera 8 Glóbulos en la partida.' },
    { level: 4, title: 'Fiera suelta', detail: 'Elimina a 2 rivales detenidos por la misma Paliza.' },
  ]),
  ...byAgent('Tejo', [
    { level: 3, title: 'Desde el mapa', detail: 'Elimina a un rival con Misiles Crucero o Armagedón.' },
    { level: 4, title: 'Bombardeo', detail: 'Elimina a 2 rivales en una ronda con Misiles Crucero, Entrega Especial o Armagedón.' },
  ]),

  ...byAgent('Sage', [
    { level: 1, title: 'Enfermera de guardia', detail: 'Cura a un compañero con Orbe Curativo en 4 rondas.' },
    { level: 2, title: 'Primero los demás', detail: 'No uses Orbe Curativo sobre ti en toda la partida.' },
    { level: 3, title: 'Dos milagros', detail: 'Resucita a 2 compañeros en la partida.' },
    { level: 4, title: 'Milagro decisivo', detail: 'Resucita a alguien cuando tu equipo tenga menos vivos que el rival, y ganen la ronda.' },
  ]),
  ...byAgent('Killjoy', [
    { level: 2, title: 'Todos quietos', detail: 'Gana una ronda en la que uses Contención.' },
    { level: 3, title: 'Baja con Nanoplaga', detail: 'Elimina a un rival con Nanoplaga.' },
    { level: 4, title: 'Casa embrujada', detail: 'Elimina a 2 rivales en una ronda con Torreta, Alarmabot o Nanoplaga.' },
  ]),
  ...byAgent('Cypher', [
    { level: 2, title: 'Cayó en la trampa', detail: 'Elimina a un rival atrapado por Cable Trampa.' },
    { level: 2, title: 'Te estoy viendo', detail: 'Revela a un rival con el dardo de Cámara Espía en 3 rondas.' },
    { level: 4, title: 'Red de espías', detail: 'Elimina a 2 rivales atrapados por Cable Trampa en una misma ronda.' },
  ]),
  ...byAgent('Chamber', [
    { level: 2, title: 'Pistola de lujo', detail: 'Elimina a 3 rivales con Cazador de Cabezas.' },
    { level: 3, title: 'Tiro de autor', detail: 'Elimina a 2 rivales en una ronda con Tour de Force.' },
    { level: 4, title: 'Colección privada', detail: 'Elimina a 3 rivales en una ronda con Tour de Force.' },
  ]),
  ...byAgent('Deadlock', [
    { level: 2, title: 'En la red', detail: 'Elimina a un rival atrapado por GravNet.' },
    { level: 3, title: 'Capullo', detail: 'Elimina a un rival con Aniquilación.' },
    { level: 4, title: 'Telaraña', detail: 'Atrapa a un rival con Aniquilación y elimina a otros 2 en la misma ronda.' },
  ]),
  ...byAgent('Vyse', [
    { level: 2, title: 'Rosa con espinas', detail: 'Elimina a un rival cegado por Rosa Metálica.' },
    { level: 3, title: 'Desarmados', detail: 'Elimina a 2 rivales afectados por Jardín Magnético.' },
    { level: 4, title: 'Jardín vacío', detail: 'Elimina a 3 rivales afectados por el mismo Jardín Magnético.' },
  ]),
  ...byAgent('Veto', [
    { level: 2, title: 'Evolucionado', detail: 'Elimina a 2 rivales en una ronda durante Evolución.' },
    { level: 4, title: 'Forma final', detail: 'Elimina a 3 rivales en una ronda durante Evolución.' },
  ]),

  ...byAgent('Viper', [
    { level: 2, title: 'En mi nube', detail: 'Elimina a un rival dentro de Fosa Vipérea.' },
    { level: 3, title: 'Doble veneno', detail: 'Elimina a 2 rivales en una ronda dentro de Fosa Vipérea.' },
    { level: 4, title: 'Reina del veneno', detail: 'Elimina a 3 rivales en una ronda dentro de Fosa Vipérea.' },
  ]),
  ...byAgent('Omen', [
    { level: 2, title: 'Aparición', detail: 'Teletranspórtate con Paso Encubierto y elimina a un rival justo después.' },
    { level: 3, title: 'Detrás de ti', detail: 'Elimina a un rival después de usar Desde las Sombras, en la misma ronda.' },
    { level: 4, title: 'Pesadilla doble', detail: 'Elimina a 2 rivales después de usar Desde las Sombras, en la misma ronda.' },
  ]),
  ...byAgent('Brimstone', [
    { level: 3, title: 'Láser del cielo', detail: 'Elimina a un rival con Ataque Orbital.' },
    { level: 3, title: 'A fuego lento', detail: 'Elimina a un rival con La Incendiaria.' },
    { level: 4, title: 'Castigo divino', detail: 'Elimina a 2 rivales con el mismo Ataque Orbital.' },
  ]),
  ...byAgent('Astra', [
    { level: 2, title: 'Estrella fugaz', detail: 'Elimina a un rival conmocionado por Pulso Estelar.' },
    { level: 3, title: 'Agujero negro', detail: 'Elimina a un rival atraído por Pozo Gravitacional.' },
    { level: 4, title: 'Constelación', detail: 'Elimina a 2 rivales atraídos por el mismo Pozo Gravitacional.' },
  ]),
  ...byAgent('Harbor', [
    { level: 2, title: 'Contra la corriente', detail: 'Elimina a un rival ralentizado por Marea Alta.' },
    { level: 4, title: 'Marejada', detail: 'Elimina a 2 rivales ralentizados por el mismo Cataclismo.' },
  ]),
  ...byAgent('Clove', [
    { level: 2, title: 'Sigo aquí', detail: 'Usa No Morí y consigue la baja o asistencia que te mantiene con vida.' },
    { level: 1, title: 'Humo del más allá', detail: 'Lanza un humo después de morir en 3 rondas.' },
    { level: 4, title: 'Inmortal', detail: 'Usa No Morí y elimina a 2 rivales después, en la misma ronda.' },
  ]),
  ...byAgent('Miks', [
    { level: 1, title: 'Música que cura', detail: 'Cura a un compañero con Pulso M en 3 rondas.' },
    { level: 2, title: 'A dúo', detail: 'Elimina a un rival mientras Armonía está activa.' },
    { level: 4, title: 'A todo volumen', detail: 'Elimina a 2 rivales ralentizados por la misma Frecuencia Sísmica.' },
  ]),
];
