import mqtt, { type MqttClient } from 'mqtt';
import { BROKERS } from '../config';
import { newer } from '../domain/room';
import type { PlayerDoc, RoomDoc } from '../domain/types';
import { roomKey, type RoomKey } from './crypto';

type Doc = RoomDoc | PlayerDoc;
type Loose<T> = Omit<T, 'v' | 'by'>;

export interface View {
  online: boolean;
  room: RoomDoc | null;
  players: PlayerDoc[];
  /** Última señal de cada jugador, en la hora de este dispositivo. */
  seen: Record<string, number>;
}

const BEAT = 25_000;
const KEEP = 7 * 24 * 3600; // los servidores olvidan la sala a los 7 días

/**
 * Sala sin servidor propio. Cada documento queda retenido en todos los
 * servidores a la vez: si uno se cae o pierde algo, los demás lo reponen.
 */
export class RoomLink {
  private docs = new Map<string, Doc>();
  private clients: { client: MqttClient; versions: Map<string, Doc>; ready: boolean }[] = [];
  private seen: Record<string, number> = {};
  private listeners = new Set<(v: View) => void>();
  private timer = 0;
  private lastBeat = 0;
  private closed = false;
  /** Hasta que pase un rato no se da por ausente a nadie. */
  readonly since = Date.now();

  private constructor(private key: RoomKey, readonly pid: string) {}

  static async open(code: string, pid: string): Promise<RoomLink> {
    const link = new RoomLink(await roomKey(code), pid);
    link.connect();
    return link;
  }

  private topic = (name: string) => `tft-randomizer/1/${this.key.channel}/${name}`;

  private connect() {
    for (const url of BROKERS) {
      const client = mqtt.connect(url, { protocolVersion: 5, clean: true, reconnectPeriod: 3000, connectTimeout: 8000, keepalive: 40 });
      const slot = { client, versions: new Map<string, Doc>(), ready: false };
      this.clients.push(slot);
      client.on('connect', () => {
        slot.versions.clear();
        client.subscribe(this.topic('#'), { qos: 1 }, (error) => {
          if (error) return;
          // Primero llega lo retenido; luego se repone lo que a este servidor le falte.
          setTimeout(() => {
            slot.ready = client.connected;
            for (const name of this.docs.keys()) this.repair(slot, name);
            this.emit();
          }, 1500);
          this.beat(true, true);
        });
        this.emit();
      });
      client.on('close', () => { slot.ready = false; this.emit(); });
      client.on('error', () => {}); // reintenta solo
      client.on('message', (topic, payload) => void this.receive(slot, topic.slice(this.topic('').length), payload));
    }
    this.timer = window.setInterval(() => this.beat(true), BEAT);
    document.addEventListener('visibilitychange', this.wake);
  }

  private wake = () => { if (!document.hidden) this.beat(true); };

  private async receive(slot: (typeof this.clients)[number], name: string, payload: Uint8Array) {
    const data = await this.key.open<Doc & { beat?: string; hello?: boolean }>(payload);
    if (!data || this.closed) return;
    if (name === 'beat') {
      const pid = String(data.beat);
      this.seen[pid] = Date.now();
      // Quien llega saluda y los demás contestan, para saber al momento quién está.
      if (data.hello && pid !== this.pid) this.beat(false);
      return this.emit();
    }
    if (typeof data.v !== 'number' || typeof data.by !== 'string') return;
    if (name !== 'room' && name !== `p-${(data as PlayerDoc).pid}`) return;
    if (newer(data, slot.versions.get(name))) slot.versions.set(name, data);
    if (newer(data, this.docs.get(name))) {
      this.docs.set(name, data);
      this.emit();
    } else if (slot.ready) this.repair(slot, name);
  }

  private repair(slot: (typeof this.clients)[number], name: string) {
    const doc = this.docs.get(name)!;
    if (newer(doc, slot.versions.get(name))) void this.send(slot, name, doc);
  }

  private async send(slot: (typeof this.clients)[number], name: string, doc: Doc) {
    slot.versions.set(name, doc);
    const body = await this.key.seal(doc);
    if (slot.client.connected) {
      slot.client.publish(this.topic(name), body as never, { qos: 1, retain: true, properties: { messageExpiryInterval: KEEP } });
    } else slot.versions.delete(name);
  }

  private beat(force: boolean, hello = false) {
    if (this.closed || (!force && Date.now() - this.lastBeat < 500)) return;
    this.lastBeat = Date.now();
    this.seen[this.pid] = Date.now();
    void this.key.seal({ beat: this.pid, hello }).then((body) => {
      for (const { client } of this.clients) if (client.connected) client.publish(this.topic('beat'), body as never, { qos: 0 });
    });
    this.emit();
  }

  private write(name: string, value: object) {
    const v = (this.docs.get(name)?.v ?? 0) + 1;
    const doc = { ...value, v, by: this.pid } as Doc;
    this.docs.set(name, doc);
    for (const slot of this.clients) void this.send(slot, name, doc);
    this.emit();
  }

  writeRoom = (r: Loose<RoomDoc>) => this.write('room', r);
  writePlayer = (p: Loose<PlayerDoc>) => this.write(`p-${p.pid}`, p);

  view(): View {
    const players = [...this.docs].filter(([k]) => k !== 'room').map(([, d]) => d as PlayerDoc)
      .sort((a, b) => a.joined - b.joined || (a.pid < b.pid ? -1 : 1));
    return {
      online: this.clients.some((c) => c.client.connected),
      room: (this.docs.get('room') as RoomDoc) ?? null,
      players,
      seen: { ...this.seen },
    };
  }

  /** Cierto cuando algún servidor ya entregó todo lo que tenía guardado. */
  get synced() { return this.clients.some((c) => c.ready); }
  /** Cierto cuando ya contestaron todos: solo entonces se puede decir que una sala no existe. */
  get settled() { return this.clients.every((c) => c.ready); }

  subscribe(fn: (v: View) => void) {
    this.listeners.add(fn);
    fn(this.view());
    return () => { this.listeners.delete(fn); };
  }
  private emit() { if (!this.closed) { const v = this.view(); this.listeners.forEach((f) => f(v)); } }

  close() {
    // Da tiempo a que salga lo último escrito ("salí de la sala").
    clearInterval(this.timer);
    document.removeEventListener('visibilitychange', this.wake);
    setTimeout(() => { this.closed = true; this.clients.forEach((c) => c.client.end()); }, 600);
    this.listeners.clear();
  }
}
