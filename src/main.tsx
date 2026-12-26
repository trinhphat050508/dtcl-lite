import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App, VERSION_KEY } from './App';
import { registerServiceWorker, syncStorageVersion } from './lib/registerSw';
import './index.css';

// Purge stale localStorage state & old Service Worker caches when Set/Patch changes
syncStorageVersion(VERSION_KEY);
registerServiceWorker(VERSION_KEY);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
