let cached: boolean | null = null;

/** O aparelho consegue desenhar WebGL2? (a mesa 3D só é oferecida se sim) */
export function hasWebGL(): boolean {
  if (cached !== null) return cached;
  try {
    if (typeof document === 'undefined') return (cached = false);
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    cached = !!gl;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    cached = false;
  }
  return cached;
}

let fast: boolean | null = null;
/** Nomes de quem desenha WebGL na CPU (o navegador nem sempre avisa pelo `failIfMajorPerformanceCaveat`). */
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|microsoft basic render/i;

/**
 * WebGL2 com placa de vídeo de verdade: o navegador recusa o contexto quando só
 * conseguiria desenhar na CPU (aparelho sem aceleração ou placa bloqueada).
 * O palco 3D da escolha e da sala usa este teste: ali o 3D vem ligado sem ninguém
 * pedir, então não pode travar nem esquentar aparelho fraco.
 */
export function hasFastWebGL(): boolean {
  if (fast !== null) return fast;
  try {
    if (typeof document === 'undefined') return (fast = false);
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    const info = gl?.getExtension('WEBGL_debug_renderer_info');
    const name = info ? String(gl!.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
    fast = !!gl && !SOFTWARE.test(name);
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    fast = false;
  }
  return fast;
}
