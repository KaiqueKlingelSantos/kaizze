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
        <h1 className="mt-4 text-4xl font-bold tracking-[-0.035em]">
          Pista falsa. Nada aqui.
        </h1>
        <p className="mt-4 text-fg-muted">A página que você procura não existe ou foi movida.</p>
        <Link to="/" className="mt-8">
          <Button variant="secondary">Voltar ao início</Button>
        </Link>
      </main>
    </div>
  );
}
