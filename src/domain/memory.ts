import type { Condition } from './types';

/** Etiquetas demasiado generales: compartirlas no hace que dos retos se parezcan. */
const BROAD = new Set(['g:habilidad', 'g:reto-arma', 'g:arma-cara', 'g:arma-media', 'g:multi']);
/** Familias que cansan enseguida: no vuelven hasta que haya pasado casi todo lo demás. */
const TIRING = new Set(['g:sonido', 'g:paso', 'g:pantalla', 'g:raton', 'g:reticula']);
const KEEP = 400;

/** Rasgos de una condición y cuánto se nota que se repitan (1 es lo que más). */
function traits(c: Condition): [key: string, weight: number][] {
  const out: [string, number][] = [[`t:${c.title}`, 1]];
  // Los imposibles rotan entre ellos, sin mirar lo que se repartió en las manos.
  if (c.kind === 'global') return out;
  // «Judge: 4 bajas»: también cuenta el reto por sí solo, sin importar el número.
  const cut = c.title.indexOf(': ');
  if (cut > 0) out.push([`r:${c.title.slice(cut + 2).replace(/\d+/g, '#')}`, 2]);
  // Hay miles de parejas a 3 estrellas: sin esto siempre parecerían nuevas.
  if (c.kind === 'star' || c.kind === 'carry') out.push([`k:${c.kind}`, 2]);
  for (const n of [...c.needs, ...c.bans]) {
    if (/^(cost|cat|mv):/.test(n) || BROAD.has(n)) continue;
    // Misma familia (sonido, caminar, bajas…) o mismo agente, arma o trait.
    // «g:h-» son moldes con miles de variantes: que se repita el molde apenas se nota.
    out.push([n, TIRING.has(n) ? 1 : n.startsWith('g:h-') ? 10 : 3]);
  }
  return out;
}

/** Recuerda lo que ya salió para sacar siempre lo que lleva más tiempo sin salir. */
export class Memory {
  private last = new Map<string, number>();
  private log: string[][] = [];
  private n = 0;

  constructor(log: string[][] = []) { log.slice(-KEEP).forEach((keys) => this.push(keys)); }

  private push(keys: string[]) {
    this.n++;
    this.log.push(keys);
    for (const k of keys) this.last.set(k, this.n);
  }

  add(c: Condition) { this.push(traits(c).map(([k]) => k)); }

  /** Infinito si no se parece a nada que haya salido; 1 si acaba de salir. */
  age(c: Condition): number {
    let age = Infinity;
    for (const [k, weight] of traits(c)) {
      const at = this.last.get(k);
      if (at) age = Math.min(age, (this.n - at + 1) * weight);
    }
    return age;
  }

  toJSON() { return this.log.slice(-KEEP); }
}
