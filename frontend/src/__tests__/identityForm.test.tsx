import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { AVATAR_IDS } from '@kaizze/shared';
import { IdentityForm } from '@/components/game/IdentityForm';

describe('tela de entrar: grade de personagens', () => {
  const html = renderToStaticMarkup(
    <IdentityForm nickname="Kai" avatar={AVATAR_IDS[0]} onNickname={() => {}} onAvatar={() => {}} />,
  );

  it('no primeiro quadro reserva o lugar de cada personagem sem desenhar os retratos', () => {
    expect(html.match(/data-slot="avatar"/g)?.length).toBe(AVATAR_IDS.length);
    expect(html).not.toContain('aria-pressed');
  });

  it('o retrato grande do personagem escolhido aparece já no primeiro quadro', () => {
    expect(html).toContain('<svg');
  });
});
