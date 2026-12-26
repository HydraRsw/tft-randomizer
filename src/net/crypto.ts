/**
 * Los servidores de mensajes son públicos. El código de la sala nunca viaja:
 * de él salen el nombre del canal y la clave con la que va cifrado todo.
 */
export interface RoomKey { channel: string; seal(x: unknown): Promise<Uint8Array>; open<T>(b: Uint8Array): Promise<T | null> }

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');

export async function roomKey(code: string): Promise<RoomKey> {
  const text = new TextEncoder();
  const base = await crypto.subtle.importKey('raw', text.encode(code), 'PBKDF2', false, ['deriveBits', 'deriveKey']);
  const params = (salt: string) => ({ name: 'PBKDF2', hash: 'SHA-256', iterations: 150_000, salt: text.encode(`tft-randomizer/${salt}`) });
  const channel = hex(await crypto.subtle.deriveBits(params('canal'), base, 128));
  const key = await crypto.subtle.deriveKey(params('clave'), base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  return {
    channel,
    async seal(x) {
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, text.encode(JSON.stringify(x))));
      const out = new Uint8Array(12 + body.length);
      out.set(iv); out.set(body, 12);
      return out;
    },
    async open(b) {
      try {
        const bytes = new Uint8Array(b);
        const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, key, bytes.slice(12));
        return JSON.parse(new TextDecoder().decode(plain));
      } catch { return null; } // basura o de otra sala
    },
  };
}
