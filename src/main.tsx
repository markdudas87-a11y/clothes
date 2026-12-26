import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

// No pinch zoom, like Hearth: iOS Safari ignores user-scalable=no on its own.
const stop = (event: Event) => event.preventDefault();
document.addEventListener('gesturestart', stop);
document.addEventListener('gesturechange', stop);
document.addEventListener(
  'touchmove',
  (event) => {
    if (event.touches.length > 1) event.preventDefault();
  },
  { passive: false },
);

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
