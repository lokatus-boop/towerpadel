// Carga de todo el arte vectorial como texturas (rasterizado a 2x).
import Phaser from 'phaser';
import { PLAYERS } from '../data/players';
import { TOURNAMENTS } from '../data/tournaments';
import { TS } from './view';
import { playerSvg, racketSvg, ballSvg, BALL_STYLES, bossSvg, ICONS, PROPS, courtSvg, svgDoc, hx, OL } from './svgart';

export function shade(c: number, f: number): number {
  const r = Math.min(255, Math.max(0, Math.round(((c >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((c >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((c & 255) * f)));
  return (r << 16) | (g << 8) | b;
}

function uri(svg: string): string {
  return 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg)));
}

export const PARODY_BRANDS = ['SMASH·X', 'VÍBORA', 'BANDEJA TV', 'POR 4 BET', 'PADELMAX', 'GLOBO·AIR', 'CHIQUITA', 'REMATE+'];
const SPLASH = [0xe53935, 0x1e88e5, 0xfdd835, 0x8e24aa, 0x00acc1, 0xfb8c00];

function crowd(seed: number): string {
  let s = seed;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const cols = ['#ff5252', '#ffd740', '#40c4ff', '#ffffff', '#69f0ae', '#ff80ab', '#ffab40', '#b388ff'];
  let out = '';
  for (let r = 0; r < 4; r++) {
    out += `<rect x="4" y="${4 + r * 7}" width="112" height="5" fill="#263238"/>`;
    for (let c = 0; c < 18; c++) {
      if (rnd() < 0.12) continue;
      const x = 7 + c * 6.2 + (r % 2) * 2.6, y = 5.5 + r * 7;
      out += `<circle cx="${x}" cy="${y}" r="2.5" fill="${cols[Math.floor(rnd() * cols.length)]}" stroke="${OL}" stroke-width="0.5"/>`;
    }
  }
  return out;
}

export function queueArt(scene: Phaser.Scene): void {
  const L = scene.load;
  const add = (key: string, svg: string) => L.image(key, uri(svg));
  for (const p of PLAYERS) {
    add('p_' + p.id, playerSvg(p.look));
    add('sil_' + p.id, playerSvg(p.look, true));
    add('r_' + p.id, racketSvg(p.look.racket));
  }
  for (const [k, st] of Object.entries(BALL_STYLES)) add('ball_' + k, ballSvg(st));
  add('ball_jefe', bossSvg());
  for (const [k, [w, h, body]] of Object.entries(ICONS)) add(k, svgDoc(w, h, body));
  const courts = new Set(TOURNAMENTS.map((t) => t.theme.court));
  courts.add(0x1f5fae);
  for (const c of courts) add('court_' + c.toString(16), courtSvg(c));
  for (const [k, [w, h, body]] of Object.entries(PROPS)) {
    if (body.includes('COL') || body.includes('TXT')) {
      SPLASH.forEach((c, i) => add(`${k}_${i}`, svgDoc(w, h, body.replace(/COL/g, hx(c)).replace('TXT', PARODY_BRANDS[i % PARODY_BRANDS.length]))));
    } else if (body.includes('CROWD')) {
      for (let i = 0; i < 3; i++) add(`${k}_${i}`, svgDoc(w, h, body.replace('CROWD', crowd(17 + i * 31))));
    } else add(k, svgDoc(w, h, body));
  }
}

/** Ilustraciones (generadas con Gemini) en public/art. */
export function queueIllustrations(scene: Phaser.Scene): void {
  const L = scene.load;
  for (const p of PLAYERS) L.image('pt_' + p.id, `art/p_${p.id}.webp`);
  for (const t of TOURNAMENTS) L.image('sede_' + t.id, `art/sede_${t.id}.webp`);
  for (const k of ['menu', 'victoria', 'derrota', 'jefe']) L.image('art_' + k, `art/${k}.webp`);
  for (const k of BALL_ART) L.image('bi_' + k, `art/ball_${k}.webp`);
}

/** Pelotas ilustradas: parte del lienzo que ocupa el cuerpo de la bola (el resto son estelas). */
const BALL_ART = ['normal', 'mini', 'rapida', 'pesada', 'racimo', 'efecto', 'gigante'];
const BALL_FIT: Record<string, number> = { rapida: 0.8, efecto: 0.8, racimo: 0.85 };

/** Textura y escala de una pelota rival para que su cuerpo mida `diam` px. */
export function ballArt(scene: Phaser.Scene, id: string, diam: number): { key: string; scale: number } {
  const key = 'bi_' + id;
  if (!scene.textures.exists(key)) return { key: 'ball_' + id, scale: TS * (diam / 26) };
  return { key, scale: diam / (scene.textures.get(key).getSourceImage().width * (BALL_FIT[id] ?? 1)) };
}

/** Coloca una imagen recortada para cubrir un rectángulo (como object-fit: cover). */
export function cover(img: Phaser.GameObjects.Image, w: number, h: number): Phaser.GameObjects.Image {
  const s = Math.max(w / img.width, h / img.height);
  img.setScale(s);
  const cw = w / s, ch = h / s;
  img.setCrop((img.width - cw) / 2, (img.height - ch) / 2, cw, ch);
  return img;
}
