import '@fontsource/barlow/400.css';
import '@fontsource/barlow/500.css';
import '@fontsource/barlow/600.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { keepUpdated } from './update';
import './styles.css';

createRoot(document.getElementById('root')!).render(<App />);

// Recargar dentro de una sala no pierde nada: se vuelve a entrar con el enlace.
// Solo se espera si hay una ventana abierta o alguien está escribiendo.
keepUpdated(() => !document.querySelector('dialog[open]') && !(document.activeElement instanceof HTMLInputElement));
