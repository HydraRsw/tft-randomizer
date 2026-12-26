import { GOALS, LIMITS, RULES, SKILLS, type SkillText, type Text } from './valorantTexts';

/**
 * Swiftplay se gana a 5 rondas, con mitades de 4: hay entre 5 y 9 rondas.
 * Estos son los textos de la partida normal que cambian, por título.
 */
export const CHANGES: Record<string, Partial<Text>> = {
  // Objetivos
  '10 bajas': { title: '4 bajas', detail: 'Termina la partida con 4 bajas o más.' },
  '15 bajas': { title: '6 bajas', detail: 'Termina la partida con 6 bajas o más.' },
  '20 bajas': { title: '9 bajas', detail: 'Termina la partida con 9 bajas o más.' },
  '30 bajas': { title: '13 bajas', detail: 'Termina la partida con 13 bajas o más.' },
  '5 asistencias': { title: '2 asistencias', detail: 'Termina la partida con 2 asistencias o más.' },
  '8 asistencias': { title: '3 asistencias', detail: 'Termina la partida con 3 asistencias o más.' },
  '12 asistencias': { title: '5 asistencias', detail: 'Termina la partida con 5 asistencias o más.' },
  'Tres primeras bajas': { title: 'Dos primeras bajas', detail: 'Consigue la primera baja en 2 rondas distintas.' },
  'Seis primeras bajas': { title: 'Tres primeras bajas', detail: 'Consigue la primera baja en 3 rondas distintas.' },
  'Planta 3 veces': { title: 'Planta 2 veces', detail: 'Planta la Spike en 2 rondas distintas.' },
  'Planta 5 veces': { title: 'Planta 3 veces', detail: 'Planta la Spike en 3 rondas distintas.' },
  'Desactiva la Spike': { level: 2 },
  'Desactiva 2 veces': { level: 4 },
  'Saldo de +5': { title: 'Saldo de +3', detail: 'Termina con al menos 3 bajas más que muertes.' },
  'Saldo de +10': { title: 'Saldo de +6', detail: 'Termina con al menos 6 bajas más que muertes.' },
  'Sobrevive 8 rondas': { title: 'Sobrevive 3 rondas', detail: 'Llega con vida al final de 3 rondas.' },
  'Sobrevive 12 rondas': { title: 'Sobrevive 5 rondas', detail: 'Llega con vida al final de 5 rondas.' },
  'Tres bajas con cuchillo': { title: 'Dos bajas con cuchillo', detail: 'Elimina a 2 rivales con el cuchillo en la partida.' },
  'Tres triples': { title: 'Dos triples', detail: 'Elimina a 3 rivales o más en 2 rondas distintas.' },
  // Reglas
  'Buen compañero': { detail: 'Cómprale un arma a alguien de tu equipo al menos una vez.' },
  'De segunda mano': { detail: 'Desde la ronda 2, usa solo armas que recojas del suelo.' },
  // Roles
  'Abre el camino': { detail: 'En una ronda de ataque, sé el primero de tu equipo en entrar al sitio.' },
  'Doble en cadena': { detail: 'Elimina a 2 rivales o más en 2 rondas distintas.' },
  'Duelista de verdad': { detail: 'Termina con 11 bajas o más y con más bajas que muertes.' },
  'Fantasma del humo': { detail: 'Elimina a 3 rivales a través de tus humos en la partida.' },
  'Pase de gol': { detail: 'Tus compañeros eliminan a 2 rivales afectados por tus habilidades.' },
  '15 asistencias': { title: '7 asistencias', detail: 'Termina la partida con 7 asistencias o más.' },
  'Cuida la espalda': { detail: 'En ataque, vigila el flanco de tu equipo durante una ronda entera.' },
  'Aquí no se planta': { detail: 'Defiende tu sitio en 2 rondas sin que planten en él.' },
  'Muralla': { detail: 'Elimina a 3 rivales en una misma ronda defendiendo tu sitio.' },
  // Agentes
  'Doble duelo': { level: 4 },
  'Ida y vuelta': { detail: 'Elimina a un rival y vuelve a tu marcador con Refracción en la misma ronda.' },
  'Rastro de sangre': { detail: 'Elimina a 2 rivales marcados con Rastro de Terror.' },
  'Doctora de campo': { detail: 'Cura a tus compañeros con Regeneración en 2 rondas.' },
  'Recicla': { detail: 'Recupera 4 Glóbulos en la partida.' },
  'Enfermera de guardia': { detail: 'Cura a un compañero con Orbe Curativo en 2 rondas.' },
  'Dos milagros': { level: 2, title: 'Un milagro', detail: 'Resucita a un compañero.' },
  'Te estoy viendo': { detail: 'Revela a un rival con el dardo de Cámara Espía en 2 rondas.' },
  'Pistola de lujo': { detail: 'Elimina a 2 rivales con Cazador de Cabezas.' },
  'Humo del más allá': { detail: 'Lanza un humo después de morir.' },
  'Música que cura': { detail: 'Cura a un compañero con Pulso M en 2 rondas.' },
  // Segunda tanda
  'Justiciero': { detail: 'Venga a un compañero en 2 rondas distintas.' },
  'Con cuidado': { detail: 'Termina la partida con 5 muertes o menos.' },
  'Difícil de matar': { detail: 'Termina la partida con 3 muertes o menos.' },
  'Imparables': { detail: 'Gana con tu equipo 4 rondas seguidas.' },
  'Jugador completo': { detail: 'Termina con 9 bajas y 3 asistencias o más.' },
  'Fantasma': { detail: 'Gana 2 rondas en las que no pierdas vida y consigas una baja.' },
  'Primer contacto': { detail: 'Sé el primero de tu equipo en hacerle daño a un rival en 2 rondas.' },
  'Humo a pedido': { detail: 'Pregunta a tu equipo dónde quiere el humo y lánzalo ahí en 2 rondas.' },
  'Informante': { detail: 'Di por voz dónde está un rival gracias a tu habilidad en 2 rondas.' },
  'Saltos explosivos': { detail: 'Impúlsate con Paquete Explosivo en 2 rondas.' },
  'Buen provecho': { detail: 'Cúrate con Devorar en 2 rondas.' },
  'Sprint': { detail: 'Llega al sitio con Velocidad Relámpago en 2 rondas.' },
  'A distancia': { detail: 'Recoge un arma o la Spike con Telequinesis en 2 rondas.' },
  'Flecha curiosa': { detail: 'Revela a un rival con Proyectil Rastreador en 2 rondas.' },
  'Ojos en el sitio': { detail: 'Revela a un rival con Atormentar en 2 rondas.' },
  'Silencio, por favor': { detail: 'Suprime a un rival con Punto/CERO en 2 rondas.' },
  'Alarma': { detail: 'Detecta a un rival con Alarmabot o Torreta en 2 rondas.' },
  'Enjaulado': { detail: 'Córtale el paso a un rival con Ciberjaula en 2 rondas.' },
  'Energizante': { detail: 'Potencia a un compañero con Baliza Potenciadora en 2 rondas.' },
  // Locuras
  'Compras contadas': { detail: 'Compra armas solo en 2 rondas de toda la partida.' },
  'Dominio total': { detail: 'Termina con 11 bajas o más y 4 muertes o menos.' },
  'Casi inmortal': { detail: 'Termina la partida con 2 muertes o menos.' },
  'El último disparo': { detail: 'Consigue la última baja de la ronda en 3 rondas distintas.' },
  'Socio del año': { detail: 'Termina la partida con 8 asistencias o más.' },
  'Máquina de dobles': { detail: 'Elimina a 2 rivales o más en 4 rondas distintas.' },
  'Fuerza aérea': { detail: 'Elimina a 2 rivales mientras estás en el aire, en la partida.' },
  'Rayos X': { detail: 'Elimina a 2 rivales a través de paredes en la partida.' },
  'Con una sola mano': { detail: 'Juega 2 rondas usando solo la mano del ratón.' },
  'Caza mayor': { detail: 'Elimina al mejor jugador rival en 2 rondas seguidas.' },
  'Director de orquesta': { detail: 'Gana 3 rondas seguidas lanzando humo en todas.' },
  'Nadie pasa': { detail: 'Gana 3 rondas de defensa seguidas sin que planten en tu sitio.' },
  'Infierno personal': { detail: 'Elimina a 2 rivales con tu fuego en la partida.' },
  'Ahora me ves': { detail: 'Elimina a 2 rivales en la partida justo después de teletransportarte.' },
  'Tormenta en movimiento': { detail: 'Elimina a 2 rivales en la partida mientras te deslizas.' },
  'Marionetista': { detail: 'Elimina a 2 rivales atraídos por Cinestesia en la partida.' },
  'Réplica exacta': { detail: 'Elimina a 2 rivales con Réplica en la partida.' },
  'Empleado del mes': { detail: 'Planta o desactiva la Spike con Carnalito en 2 rondas.' },
  'Ingeniera jefa': { detail: 'Elimina a 2 rivales con Nanoplaga en la partida.' },
  'Lo sé todo': { detail: 'Gana 2 rondas en las que uses Asalto Neural.' },
  'Cosecha': { detail: 'Elimina a 2 rivales con Aniquilación en la partida.' },
  'Incendio mayor': { detail: 'Elimina a 2 rivales con La Incendiaria en la partida.' },
  'Tres milagros': { title: 'Dos milagros', detail: 'Resucita a 2 compañeros en la partida.' },
};

const adapt = <T extends Text>(list: T[]): T[] => list.map((x) => ({ ...x, ...CHANGES[x.title] }));

/** Solo tienen gracia en una partida corta. */
const EXTRA_GOALS: Text[] = [
  { level: 1, title: 'Gana una pistola', detail: 'Gana con tu equipo una de las dos rondas de pistolas.', needs: ['g:pistolas'] },
  { level: 2, title: 'Definitiva temprana', detail: 'Usa tu definitiva antes de que termine la primera mitad.', needs: ['g:habilidad'] },
  { level: 2, title: 'Constancia', detail: 'Elimina al menos a un rival en 4 rondas distintas.', needs: ['g:racha'] },
  { level: 3, title: 'Las dos pistolas', detail: 'Gana con tu equipo las rondas 1 y 5.', needs: ['g:pistolas'] },
  { level: 3, title: 'Dos definitivas', detail: 'Usa tu definitiva 2 veces en la partida.', needs: ['g:habilidad'] },
  { level: 3, title: 'Racha de 4', detail: 'Elimina al menos a un rival en 4 rondas seguidas.', needs: ['g:racha'] },
  { level: 4, title: 'Sin descanso', detail: 'Elimina al menos a un rival en todas las rondas.', needs: ['g:racha'] },
  { level: 4, title: 'Paliza', detail: 'Gana la partida sin que el otro equipo pase de 1 ronda.' },
];

export const SWIFTPLAY = {
  limits: adapt(LIMITS),
  goals: [...adapt(GOALS), ...EXTRA_GOALS],
  rules: [
    ...adapt(RULES),
    { level: 1, title: 'Bolsillos vacíos', detail: 'Gasta todo lo que puedas en cada fase de compra: el dinero vuelve cada ronda.', needs: ['g:dinero'] },
  ] as Text[],
  skills: adapt<SkillText>(SKILLS),
};
