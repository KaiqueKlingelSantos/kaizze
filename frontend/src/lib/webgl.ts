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
