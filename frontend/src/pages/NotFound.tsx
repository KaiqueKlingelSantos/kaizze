import { Backdrop } from '@/components/brand/Backdrops';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { AppHeader } from '@/components/layout/AppHeader';

export default function NotFound() {
  return (
    <div className="min-h-dvh">
      <Backdrop scene="interrogation" veil={0.62} />
      <AppHeader />
      <main className="mx-auto flex max-w-md flex-col items-start px-4 py-24">
        <div className="label-file">Erro 404</div>
        <h1 className="mt-4 font-display text-[clamp(44px,9vw,64px)] font-extrabold leading-[0.95]">Pista falsa. Nada aqui.</h1>
        <p className="mt-4 text-fg-muted">A página que você procura não existe ou foi movida.</p>
        <Link to="/" className="mt-8">
          <Button variant="primary">Voltar ao início</Button>
        </Link>
      </main>
    </div>
  );
}
