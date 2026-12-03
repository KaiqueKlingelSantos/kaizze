import { useState } from 'react';
import { Download, Share2 } from 'lucide-react';
import type { MatchResult, PublicPlayer } from '@kaizze/shared';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { toast } from '@/components/ui/Toast';

const FILE_NAME = 'kaizze-resultado.png';

interface Card {
  url: string;
  blob: Blob;
  canShare: boolean;
}

/** Gera o card do resultado e oferece compartilhar (celular) ou baixar. */
export function ShareResult({ result, players, reason }: { result: MatchResult; players: PublicPlayer[]; reason: string }) {
  const [busy, setBusy] = useState(false);
  const [card, setCard] = useState<Card | null>(null);
  const [open, setOpen] = useState(false);

  async function generate() {
    if (card) return setOpen(true);
    setBusy(true);
    try {
      // Carregado só quando pedido: não pesa na abertura do jogo.
      const { renderShareCard } = await import('@/lib/shareCard');
      const canvas = await renderShareCard({
        result,
        players: players.map((p) => ({ id: p.id, nickname: p.nickname, avatar: p.avatar })),
        reason,
        host: window.location.host,
      });
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('canvas vazio');
      const file = new File([blob], FILE_NAME, { type: 'image/png' });
      const canShare = typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
      setCard({ url: canvas.toDataURL('image/png'), blob, canShare });
      setOpen(true);
    } catch (err) {
      console.error('[card-resultado]', err);
      toast.error('Não foi possível gerar o card neste navegador.');
    } finally {
      setBusy(false);
    }
  }

  function download() {
    if (!card) return;
    const href = URL.createObjectURL(card.blob);
    const a = document.createElement('a');
    a.href = href;
    a.download = FILE_NAME;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(href), 5000);
  }

  async function share() {
    if (!card) return;
    try {
      await navigator.share({
        files: [new File([card.blob], FILE_NAME, { type: 'image/png' })],
        title: 'KAIZZE',
        text: 'Olha como foi a nossa partida de KAIZZE!',
      });
    } catch (err) {
      // Cancelar a janela de compartilhar não é erro; outras falhas caem no download.
      if ((err as DOMException)?.name !== 'AbortError') download();
    }
  }

  return (
    <>
      <Button variant="secondary" icon={<Share2 className="size-4" />} loading={busy} onClick={generate}>
        Compartilhar resultado
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Card do resultado"
        description="Mande no grupo dos amigos ou poste nos stories."
        footer={
          <>
            <Button variant={card?.canShare ? 'ghost' : 'primary'} icon={<Download className="size-4" />} onClick={download}>
              Baixar imagem
            </Button>
            {card?.canShare && (
              <Button variant="primary" icon={<Share2 className="size-4" />} onClick={share}>
                Compartilhar
              </Button>
            )}
          </>
        }
      >
        {card && (
          <img
            src={card.url}
            alt="Card com o resultado da partida: veredito, espião, local secreto e agentes"
            className="mx-auto max-h-[58vh] w-auto rounded-[6px] shadow-[0_18px_40px_rgb(0_0_0/0.45)] ring-1 ring-paper/10"
          />
        )}
      </Dialog>
    </>
  );
}
