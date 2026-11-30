import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'framer-motion';
import '@fontsource/nunito/600.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/800.css';
import '@fontsource/nunito/900.css';
import '@fontsource/fredoka/500.css';
import '@fontsource/fredoka/600.css';
import './styles/app.css';
import { App } from './App';
import { preloadSounds } from './lib/sound';
import { unlockVoice } from './lib/voice';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Respect the OS "reduce motion" setting across every animation. */}
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>
  </StrictMode>,
);

// Browsers only allow audio after a gesture, so decode the recordings on the first tap.
// The same first tap lets the device's own voice speak later without a tap of its own.
window.addEventListener('pointerdown', () => { void preloadSounds(); unlockVoice(); }, { once: true, capture: true });

// Offline support in production only; a dev service worker caches stale modules.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  });
}
