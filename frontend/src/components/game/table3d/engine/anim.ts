/** Vida dos bonecos, igual na mesa e no palco: respirar, piscar, falar. */
import type { Rig } from './characters';

export function breathe(c: Rig, t: number, ph: number) {
  c.head.userData.y ??= c.head.position.y;
  c.torso.scale.set(1, 1 + Math.sin(t * 2.1 + ph) * 0.014, 1);
  c.head.position.y = c.head.userData.y + Math.sin(t * 2.1 + ph + 0.6) * 0.008;
}

/** Rosto: pisca de vez em quando (ou dorme), mexe a boca ao falar, ergue as sobrancelhas. */
export function face(c: Rig, st: { blinkAt: number }, t: number, dt: number, talk: boolean, brow: boolean, asleep: boolean) {
  const closed = asleep || (t > st.blinkAt && t < st.blinkAt + 0.14);
  if (t > st.blinkAt + 0.14) st.blinkAt = t + 2 + Math.random() * 4;
  c.lids.forEach((l) => (l.rotation.x = closed ? 1.5 : l.userData.open));
  c.blink.forEach((e) => (e.scale.y = e.userData.sy * (closed ? 0.12 : 1)));
  c.mouth.forEach((m) => (m.scale.y = talk ? m.userData.sy * (0.2 + Math.abs(Math.sin(t * 12 + Math.sin(t * 5))) * 0.8) : 0.0001));
  c.brows.forEach((b) => (b.position.y += (b.userData.y + (brow ? 0.035 : 0) - b.position.y) * Math.min(1, dt * 8)));
  c.screen?.(closed, talk, t);
  c.extras.forEach((f) => f(t));
}
