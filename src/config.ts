/**
 * Servidores MQTT públicos y gratuitos que pasan los mensajes de las salas.
 * Se usan todos a la vez; con que funcione uno, la sala funciona.
 */
export const BROKERS: string[] = import.meta.env.VITE_BROKERS?.split(',') ?? [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
];
