import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// base relativa: funciona en usuario.github.io/cualquier-repo/ sin tocar nada.
const BUILD = String(Date.now());

export default defineConfig({
  define: { __BUILD__: JSON.stringify(BUILD) }, base: './', plugins: [{
    // La página lo consulta para saber si hay una versión más nueva publicada.
    name: 'version',
    generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ build: BUILD }) }); },
  }, react()] });
