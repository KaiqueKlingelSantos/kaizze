import { Component, type ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';
import { reportError } from '@/lib/errorReporter';
import { Avatar } from '@/components/brand/Avatar';

/** Se uma tela quebrar, mostra uma saída amigável em vez de página em branco. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: unknown) {
    reportError(error, 'render');
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="grid min-h-dvh place-items-center px-6 text-center">
        <div>
          <Avatar id="agente" size={110} className="mx-auto" />
          <h1 className="mt-6 text-3xl font-extrabold">Ops, algo deu errado.</h1>
          <p className="mt-3 text-fg-muted">O erro já foi registrado. Recarregue a página: você volta para a mesma sala.</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 inline-flex h-12 items-center gap-2 rounded-2xl bg-signal-fill px-6 font-display font-semibold text-white shadow-[0_4px_0_var(--color-signal-deep)]"
          >
            <RotateCcw className="size-4" /> Recarregar
          </button>
        </div>
      </div>
    );
  }
}
