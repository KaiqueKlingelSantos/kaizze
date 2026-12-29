import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Toaster } from '@/components/ui/Toast';
import { WakeNotice } from '@/components/layout/WakeNotice';
import { applySeo, seoFor } from '@/lib/seo';
import { connectRealtime } from '@/store/game';
import Landing from '@/pages/Landing';

const loadPlay = () => import('@/pages/Play');
const Play = lazy(loadPlay);
const Room = lazy(() => import('@/pages/Room'));
const Profile = lazy(() => import('@/pages/Profile'));
const NotFound = lazy(() => import('@/pages/NotFound'));
const Admin = lazy(() => import('@/pages/Admin'));
const Privacy = lazy(() => import('@/pages/Legal').then((m) => ({ default: m.Privacy })));
const Terms = lazy(() => import('@/pages/Legal').then((m) => ({ default: m.Terms })));
const AvatarSheet = lazy(() => import('@/dev/AvatarSheet'));

function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView());
    } else {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);
  return null;
}

/**
 * Na página inicial, depois que tudo carregou e o navegador ficou ocioso, baixa
 * a tela de entrar (o próximo passo de quase todo mundo). Não baixa com economia
 * de dados ou rede 2G.
 */
function PrefetchNext() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (pathname !== '/') return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (conn?.saveData || /2g/.test(conn?.effectiveType ?? '')) return;
    let idle = 0;
    const run = () => void loadPlay().catch(() => {});
    const hasIdle = typeof window.requestIdleCallback === 'function';
    const timer = window.setTimeout(() => {
      if (hasIdle) idle = window.requestIdleCallback(run, { timeout: 4000 });
      else run();
    }, 1500);
    return () => {
      window.clearTimeout(timer);
      if (idle) window.cancelIdleCallback(idle);
    };
  }, [pathname]);
  return null;
}

/** Título, link canônico e indexação conforme a rota. */
function SeoManager() {
  const { pathname } = useLocation();
  useEffect(() => applySeo(seoFor(pathname)), [pathname]);
  return null;
}

export function App() {
  useEffect(() => connectRealtime(), []);
  return (
    <BrowserRouter>
      <ScrollManager />
      <SeoManager />
      <PrefetchNext />
      <WakeNotice />
      <Suspense fallback={<div className="min-h-dvh" />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/jogar" element={<Play />} />
          <Route path="/sala/:code" element={<Room />} />
          <Route path="/perfil" element={<Profile />} />
          <Route path="/privacidade" element={<Privacy />} />
          <Route path="/termos" element={<Terms />} />
          <Route path="/admin" element={<Admin />} />
          {import.meta.env.DEV && <Route path="/dev/avatares" element={<AvatarSheet />} />}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <Toaster />
    </BrowserRouter>
  );
}
