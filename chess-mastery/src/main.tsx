import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-500.css';
import '@fontsource/ibm-plex-sans/latin-600.css';
import '@fontsource/ibm-plex-sans/latin-700.css';
import '@fontsource/ibm-plex-serif/latin-500.css';
import '@fontsource/ibm-plex-serif/latin-600.css';
import './styles/app.css';
import './styles/board.css';
import { initEngine } from './engine';
import { getProgress, onLocalChange } from './progress/store';
import { applySyncSetting, startSync } from './progress/sync';

initEngine();
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);

// Sincronización entre dispositivos (solo dentro de claude.ai; si no, todo queda en este navegador)
void startSync();
let syncOn = getProgress().settings.sync;
onLocalChange(() => {
  const now = getProgress().settings.sync;
  if (now !== syncOn) { syncOn = now; applySyncSetting(); }
});
