import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles/index.css';

// Modo leve: aparelhos modestos ou economia de dados desligam as animações contínuas.
{
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const weak = (nav.hardwareConcurrency ?? 8) <= 2 || (nav.deviceMemory ?? 8) <= 3 || nav.connection?.saveData === true;
  if (weak || new URLSearchParams(window.location.search).has('leve')) document.documentElement.classList.add('kz-lite');
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
