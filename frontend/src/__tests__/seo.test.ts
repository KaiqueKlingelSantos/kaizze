import { describe, expect, it } from 'vitest';
import { seoFor, SITE_URL } from '@/lib/seo';

describe('seoFor', () => {
  it('páginas públicas têm endereço canônico e entram no Google', () => {
    expect(seoFor('/')).toMatchObject({ canonical: `${SITE_URL}/`, index: true });
    expect(seoFor('/jogar')).toMatchObject({ canonical: `${SITE_URL}/jogar`, index: true });
    expect(seoFor('/termos/')).toMatchObject({ canonical: `${SITE_URL}/termos`, index: true });
  });

  it('salas, perfil e rotas desconhecidas ficam fora do Google', () => {
    expect(seoFor('/sala/abc234')).toEqual({ title: 'Sala ABC234 — KAIZZE', canonical: null, index: false });
    expect(seoFor('/perfil')).toMatchObject({ canonical: null, index: false });
    expect(seoFor('/admin')).toMatchObject({ title: 'Painel — KAIZZE', canonical: null, index: false });
    expect(seoFor('/qualquer-coisa')).toMatchObject({ title: 'Página não encontrada — KAIZZE', index: false });
  });
});
