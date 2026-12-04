import { afterEach, describe, expect, it, vi } from 'vitest';

describe('WebGL rápido (placa de vídeo de verdade)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('WebGL só por software (sem placa de vídeo) não conta para o palco 3D', async () => {
    // Imita um aparelho em que o navegador desenha WebGL na CPU: o contexto existe,
    // mas é recusado quando pedimos para falhar se o desempenho for muito ruim.
    const gl = { getExtension: () => null };
    vi.stubGlobal('document', {
      createElement: () => ({ getContext: (_: string, o?: { failIfMajorPerformanceCaveat?: boolean }) => (o?.failIfMajorPerformanceCaveat ? null : gl) }),
    });
    const { hasFastWebGL, hasWebGL } = await import('@/lib/webgl');
    expect(hasWebGL()).toBe(true);
    expect(hasFastWebGL()).toBe(false);
  });

  const withRenderer = (name: string) => {
    const gl = {
      getExtension: (e: string) => (e === 'WEBGL_debug_renderer_info' ? { UNMASKED_RENDERER_WEBGL: 37446 } : null),
      getParameter: (p: number) => (p === 37446 ? name : ''),
    };
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => gl }) });
  };

  it('desenho por software com nome conhecido (SwiftShader, llvmpipe) também fica de fora', async () => {
    withRenderer('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)');
    const { hasFastWebGL } = await import('@/lib/webgl');
    expect(hasFastWebGL()).toBe(false);
  });

  it('placa de vídeo de verdade conta', async () => {
    withRenderer('ANGLE (Qualcomm, Adreno (TM) 640, OpenGL ES 3.2)');
    const { hasFastWebGL } = await import('@/lib/webgl');
    expect(hasFastWebGL()).toBe(true);
  });
});
