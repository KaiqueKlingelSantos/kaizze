import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { Toaster } from '@/components/ui/Toast';
import { connectRealtime } from '@/store/game';
import Landing from '@/pages/Landing';

const Play = lazy(() => import('@/pages/Play'));
const Room = lazy(() => import('@/pages/Room'));
const Profile = lazy(() => import('@/pages/Profile'));
const NotFound = lazy(() => import('@/pages/NotFound'));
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

export function App() {
  useEffect(() => connectRealtime(), []);
  return (
    <BrowserRouter>
      <ScrollManager />
      <Suspense fallback={<div className="min-h-dvh" />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/jogar" element={<Play />} />
          <Route path="/sala/:code" element={<Room />} />
          <Route path="/perfil" element={<Profile />} />
          {import.meta.env.DEV && <Route path="/dev/avatares" element={<AvatarSheet />} />}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <Toaster />
    </BrowserRouter>
  );
}
