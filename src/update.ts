/**
 * Si se publica una versión nueva con la página abierta, se recarga sola. Si no,
 * quien crea la sala reparte con reglas viejas y a los demás les faltan cosas.
 */
const EVERY = 120_000;
const KEY = 'tftr.actualizado';

export function keepUpdated(canReload: () => boolean) {
  if (!import.meta.env.PROD) return;
  let next: string | null = null;
  const tried = () => { try { return sessionStorage.getItem(KEY); } catch { return null; } };

  async function check() {
    try {
      const res = await fetch('./version.json', { cache: 'no-store' });
      const { build } = await res.json() as { build: string };
      // Una sola vez por versión, por si la red sigue sirviendo la vieja.
      if (build !== __BUILD__ && tried() !== build) next = build;
    } catch { /* sin conexión: ya se mirará */ }
    await apply();
  }
  async function apply() {
    if (!next || !canReload()) return;
    const build = next;
    next = null;
    try { sessionStorage.setItem(KEY, build); } catch { return; }
    await fetch(location.pathname, { cache: 'reload' }).catch(() => null);
    location.reload();
  }
  void check();
  setInterval(() => void check(), EVERY);
  setInterval(() => void apply(), 5000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void check(); });
}
