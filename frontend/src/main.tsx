import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'motion/react';
import { App } from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { installErrorReporting } from './lib/errorReporter';
import { trackSessionStart } from './lib/track';
import './styles/index.css';

// Modo leve: aparelhos modestos ou economia de dados desligam as animações contínuas.
{
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const weak = (nav.hardwareConcurrency ?? 8) <= 2 || (nav.deviceMemory ?? 8) <= 3 || nav.connection?.saveData === true;
  if (weak || new URLSearchParams(window.location.search).has('leve')) document.documentElement.classList.add('kz-lite');
}

installErrorReporting();
trackSessionStart();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <App />
      </MotionConfig>
    </ErrorBoundary>
  </StrictMode>,
);
