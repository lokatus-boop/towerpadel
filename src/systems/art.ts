// Todo el arte se genera por código al arrancar (sin imágenes externas).
import Phaser from 'phaser';
import { PLAYERS, Look } from '../data/players';
import { ENEMIES } from '../data/enemies';

function shade(c: number, f: number): number {
  const r = Math.min(255, Math.max(0, Math.round(((c >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((c >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((c & 255) * f)));
  return (r << 16) | (g << 8) | b;
}
export { shade };

export const PLAYER_W = 56;
export const PLAYER_H = 66;

/** Dibuja un jugador caricaturizado (vista frontal, estilo cabezón). */
export function drawPlayer(g: Phaser.GameObjects.Graphics, L: Look, ox = 0, oy = 0): void {
  const cx = ox + 28;
  // sombra
  g.fillStyle(0x000000, 0.28);
  g.fillEllipse(cx, oy + 61, 38, 10);
  // piernas y zapatillas
  g.fillStyle(L.skin, 1);
  g.fillRect(cx - 9, oy + 47, 6, 10);
  g.fillRect(cx + 3, oy + 47, 6, 10);
  g.fillStyle(0xffffff, 1);
  g.fillRoundedRect(cx - 11, oy + 56, 9, 5, 2);
  g.fillRoundedRect(cx + 2, oy + 56, 9, 5, 2);
  // pantalón
  g.fillStyle(L.shorts, 1);
  g.fillRoundedRect(cx - 12, oy + 39, 24, 11, 3);
  // brazos
  g.fillStyle(L.skin, 1);
  g.fillCircle(cx - 15, oy + 36, 4);
  g.fillCircle(cx + 15, oy + 36, 4);
  // camiseta
  g.fillStyle(L.shirt, 1);
  g.fillRoundedRect(cx - 14, oy + 24, 28, 19, 6);
  g.fillStyle(shade(L.shirt, 1.3), 1);
  g.fillRect(cx - 14, oy + 31, 28, 3);
  g.fillStyle(L.shirt, 1);
  g.fillCircle(cx - 14, oy + 28, 5);
  g.fillCircle(cx + 14, oy + 28, 5);
  // cuello
  g.fillStyle(L.skin, 1);
  g.fillTriangle(cx - 4, oy + 24, cx + 4, oy + 24, cx, oy + 29);
  // pelo (detrás)
  const hy = oy + 15;
  g.fillStyle(L.hair, 1);
  if (L.style === 'long') {
    g.fillRoundedRect(cx - 14, hy - 4, 28, 22, 6);
  } else if (L.style === 'pony') {
    g.fillEllipse(cx + 14, hy + 6, 9, 16);
  }
  // cabeza
  g.fillStyle(L.skin, 1);
  g.fillCircle(cx, hy + 1, 12);
  g.fillCircle(cx - 12, hy + 2, 3);
  g.fillCircle(cx + 12, hy + 2, 3);
  // pelo (encima)
  g.fillStyle(L.hair, 1);
  switch (L.style) {
    case 'short':
    case 'long':
    case 'pony':
      g.slice(cx, hy, 12.5, Phaser.Math.DegToRad(180), Phaser.Math.DegToRad(360), false);
      g.fillPath();
      g.fillRect(cx - 12, hy - 1, 4, 5);
      g.fillRect(cx + 8, hy - 1, 4, 5);
      break;
    case 'curly':
      for (let i = -2; i <= 2; i++) g.fillCircle(cx + i * 5, hy - 9 + Math.abs(i), 5);
      break;
    case 'mohawk':
      g.fillRoundedRect(cx - 3, hy - 17, 6, 12, 2);
      g.fillStyle(shade(L.hair, 1.6), 0.6);
      g.fillRect(cx - 11, hy - 6, 22, 3);
      break;
    case 'bald':
      g.fillRect(cx - 12, hy - 1, 3, 6);
      g.fillRect(cx + 9, hy - 1, 3, 6);
      g.fillStyle(0xffffff, 0.35);
      g.fillEllipse(cx - 4, hy - 7, 8, 4);
      break;
    case 'cap':
      g.fillStyle(L.band, 1);
      g.slice(cx, hy - 1, 12.5, Phaser.Math.DegToRad(180), Phaser.Math.DegToRad(360), false);
      g.fillPath();
      g.fillRoundedRect(cx - 4, hy - 4, 19, 5, 2);
      break;
  }
  // cinta
  if (L.style !== 'cap') {
    g.fillStyle(L.band, 1);
    g.fillRect(cx - 12, hy - 5, 24, 3);
  }
  // barba
  if (L.beard) {
    g.fillStyle(L.hair, 0.85);
    g.slice(cx, hy + 3, 10, Phaser.Math.DegToRad(10), Phaser.Math.DegToRad(170), false);
    g.fillPath();
    g.fillStyle(L.skin, 1);
    g.fillEllipse(cx, hy + 7, 8, 3);
  }
  // cara
  g.fillStyle(0xffffff, 1);
  g.fillCircle(cx - 4.5, hy + 1, 2.6);
  g.fillCircle(cx + 4.5, hy + 1, 2.6);
  g.fillStyle(0x1a1a1a, 1);
  g.fillCircle(cx - 4, hy + 1.4, 1.4);
  g.fillCircle(cx + 5, hy + 1.4, 1.4);
  g.lineStyle(1.6, 0x5a2a1a, 1);
  g.beginPath();
  g.arc(cx, hy + 5, 4, Phaser.Math.DegToRad(20), Phaser.Math.DegToRad(160), false);
  g.strokePath();
  g.fillStyle(0xff8a80, 0.35);
  g.fillCircle(cx - 8, hy + 5, 2.2);
  g.fillCircle(cx + 8, hy + 5, 2.2);
}

function drawRacket(g: Phaser.GameObjects.Graphics, color: number): void {
  // pala: 24 x 38, mango abajo
  g.fillStyle(0x222222, 1);
  g.fillRoundedRect(9, 24, 6, 13, 2);
  g.fillStyle(color, 1);
  g.fillEllipse(12, 13, 22, 25);
  g.fillStyle(shade(color, 0.7), 1);
  g.fillEllipse(12, 13, 16, 19);
  g.fillStyle(color, 1);
  g.fillEllipse(12, 12, 14, 17);
  g.fillStyle(0x000000, 0.35);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) g.fillCircle(12 + i * 4, 12 + j * 4, 1);
}

function drawBall(g: Phaser.GameObjects.Graphics, r: number, fill: number, seam: number, extra?: (cx: number) => void): void {
  const c = r + 2;
  g.fillStyle(0x000000, 0.25);
  g.fillCircle(c + 1.5, c + 2, r);
  g.fillStyle(fill, 1);
  g.fillCircle(c, c, r);
  g.fillStyle(0xffffff, 0.25);
  g.fillCircle(c - r * 0.35, c - r * 0.35, r * 0.4);
  g.lineStyle(Math.max(1.2, r * 0.16), seam, 0.95);
  g.beginPath();
  g.arc(c - r * 1.05, c, r * 0.85, -0.95, 0.95, false);
  g.strokePath();
  g.beginPath();
  g.arc(c + r * 1.05, c, r * 0.85, Math.PI - 0.95, Math.PI + 0.95, false);
  g.strokePath();
  if (extra) extra(c);
}

function drawBoss(g: Phaser.GameObjects.Graphics): void {
  const s = 72;
  g.fillStyle(0x000000, 0.3);
  g.fillEllipse(s / 2 + 2, s - 8, 60, 14);
  // ruedas
  g.fillStyle(0x111111, 1);
  g.fillCircle(14, 58, 8);
  g.fillCircle(58, 58, 8);
  // cuerpo
  g.fillStyle(0x455a64, 1);
  g.fillRoundedRect(6, 22, 60, 36, 8);
  g.fillStyle(0x607d8b, 1);
  g.fillRoundedRect(10, 26, 52, 10, 4);
  // tolva con bolas
  g.fillStyle(0x263238, 1);
  g.fillTriangle(12, 24, 60, 24, 36, 6);
  g.fillStyle(0xd9f02a, 1);
  g.fillCircle(28, 16, 5);
  g.fillCircle(40, 14, 5);
  g.fillCircle(34, 20, 5);
  // cañón
  g.fillStyle(0x212121, 1);
  g.fillCircle(36, 44, 11);
  g.fillStyle(0x000000, 1);
  g.fillCircle(36, 44, 7);
  // luces
  g.fillStyle(0xff1744, 1);
  g.fillCircle(14, 31, 3);
  g.fillCircle(58, 31, 3);
  g.lineStyle(2, 0xffc400, 1);
  g.strokeRoundedRect(6, 22, 60, 36, 8);
}

export function makeTextures(scene: Phaser.Scene): void {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  const tex = (key: string, w: number, h: number, draw: () => void) => {
    g.clear();
    draw();
    g.generateTexture(key, w, h);
  };

  for (const p of PLAYERS) {
    tex('p_' + p.id, PLAYER_W, PLAYER_H, () => drawPlayer(g, p.look));
    tex('r_' + p.id, 24, 38, () => drawRacket(g, p.look.racket));
    tex('sil_' + p.id, PLAYER_W, PLAYER_H, () =>
      drawPlayer(g, { ...p.look, shirt: 0x222831, shorts: 0x222831, skin: 0x2f3742, hair: 0x222831, band: 0x222831, racket: 0x222831 })
    );
  }

  const balls: Record<string, [number, number, ((c: number) => void)?]> = {
    normal: [0xd9f02a, 0xffffff],
    mini: [0xeaf76a, 0xffffff],
    rapida: [0x9dff3a, 0xffffff, (c) => {
      g.fillStyle(0xffffff, 0.8);
      g.fillTriangle(c - 3, c - 9, c + 3, c - 9, c, c - 4);
    }],
    pesada: [0x8d99a6, 0x37474f, (c) => {
      g.lineStyle(2, 0x263238, 1);
      g.strokeCircle(c, c, 12);
      g.fillStyle(0x263238, 1);
      g.fillCircle(c - 6, c - 6, 1.5);
      g.fillCircle(c + 6, c - 6, 1.5);
      g.fillCircle(c - 6, c + 6, 1.5);
      g.fillCircle(c + 6, c + 6, 1.5);
    }],
    racimo: [0xffc928, 0xffffff, (c) => {
      g.fillStyle(0xff7a00, 1);
      g.fillCircle(c - 4, c - 3, 3);
      g.fillCircle(c + 4, c - 3, 3);
      g.fillCircle(c, c + 4, 3);
    }],
    efecto: [0xff4fb0, 0x7cf9ff, (c) => {
      g.lineStyle(2, 0xffffff, 0.8);
      g.beginPath();
      g.arc(c, c, 5, 0, Math.PI * 1.5, false);
      g.strokePath();
    }],
    gigante: [0xf2d21b, 0xffffff, (c) => {
      g.lineStyle(2, 0x8a6d00, 1);
      g.strokeCircle(c, c, 19);
    }]
  };
  for (const [id, [fill, seam, extra]] of Object.entries(balls)) {
    const r = ENEMIES[id].radius;
    tex('ball_' + id, r * 2 + 6, r * 2 + 6, () => drawBall(g, r, fill, seam, extra));
  }
  tex('ball_jefe', 72, 72, () => drawBoss(g));

  tex('proj', 12, 12, () => {
    g.fillStyle(0xffffff, 0.5);
    g.fillCircle(6, 6, 6);
    g.fillStyle(0xe6ff3a, 1);
    g.fillCircle(6, 6, 4);
  });
  tex('spark', 8, 8, () => {
    g.fillStyle(0xffffff, 1);
    g.fillCircle(4, 4, 4);
  });
  tex('star', 32, 32, () => {
    g.fillStyle(0xffd54f, 1);
    const pts: Phaser.Math.Vector2[] = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? 6.5 : 15;
      pts.push(new Phaser.Math.Vector2(16 + Math.cos(a) * rr, 16 + Math.sin(a) * rr));
    }
    g.fillPoints(pts, true);
  });
  tex('coin', 22, 22, () => {
    g.fillStyle(0xb8860b, 1);
    g.fillCircle(11, 11, 10);
    g.fillStyle(0xffd54f, 1);
    g.fillCircle(11, 10, 9);
    g.fillStyle(0xb8860b, 1);
    g.fillRect(9, 5, 4, 10);
  });
  tex('heart', 22, 20, () => {
    g.fillStyle(0xff3d57, 1);
    g.fillCircle(6, 7, 5.5);
    g.fillCircle(16, 7, 5.5);
    g.fillTriangle(1, 9, 21, 9, 11, 19);
  });
  tex('lock', 22, 26, () => {
    g.lineStyle(3, 0xb0bec5, 1);
    g.beginPath();
    g.arc(11, 11, 6, Math.PI, 0, false);
    g.strokePath();
    g.fillStyle(0xb0bec5, 1);
    g.fillRoundedRect(2, 11, 18, 14, 3);
  });
  g.destroy();
}
