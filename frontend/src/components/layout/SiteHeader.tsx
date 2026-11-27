import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Menu, X } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

const NAV = [
  { href: '/#como-jogar', label: 'Como jogar' },
  { href: '/#regras', label: 'Regras' },
  { href: '/#diferenciais', label: 'Diferenciais' },
  { href: '/perfil', label: 'Perfil' },
];

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={cn(
        'sticky top-0 z-50 border-b transition-[background-color,border-color] duration-300',
        scrolled || open ? 'border-[var(--line)] bg-ink-950/75 backdrop-blur-xl' : 'border-transparent',
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-4 sm:px-6">
        <Link to="/" className="rounded-md" aria-label="KAIZZE — início">
          <Logo />
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Principal">
          {NAV.map((n) => (
            <a
              key={n.href}
              href={n.href}
              className="rounded-md px-3 py-1.5 text-[13.5px] text-fg-muted transition-colors hover:text-fg"
            >
              {n.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link to="/jogar" className="hidden sm:block">
            <Button variant="primary" size="sm" trailing={<ArrowRight className="size-3.5" />}>
              Jogar agora
            </Button>
          </Link>
          <button
            className="grid size-9 place-items-center rounded-lg text-fg-muted hover:bg-white/5 md:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={open}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-[var(--line)] px-4 pb-5 pt-2 md:hidden" aria-label="Menu móvel">
          {NAV.map((n) => (
            <a
              key={n.href}
              href={n.href}
              onClick={() => setOpen(false)}
              className="flex h-12 items-center border-b border-[var(--line)] text-[15px] text-fg-muted"
            >
              {n.label}
            </a>
          ))}
          <Link to="/jogar" onClick={() => setOpen(false)} className="mt-4 block">
            <Button variant="primary" className="w-full" trailing={<ArrowRight className="size-4" />}>
              Jogar agora
            </Button>
          </Link>
        </nav>
      )}
    </header>
  );
}
