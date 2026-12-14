// Pinta el escenario de cada torneo en un lienzo a 2x (Canvas 2D) y calcula el recorrido.
import Phaser from 'phaser';
import { MapDef, Theme } from '../data/tournaments';
import { hx, mix } from './svgart';

export const MAP_W = 1040;
export const MAP_H = 720;
export const PATH_W = 46;
const K = 2;

export class PathTrack {
  readonly pts: Phaser.Math.Vector2[];
  readonly lens: number[] = [];
  readonly total: number;

  constructor(points: [number, number][]) {
    this.pts = points.map(([x, y]) => new Phaser.Math.Vector2(x, y));
    let t = 0;
    for (let i = 0; i < this.pts.length - 1; i++) {
      const l = this.pts[i].distance(this.pts[i + 1]);
      this.lens.push(l);
      t += l;
    }
    this.total = t;
  }

  at(d: number, out: { x: number; y: number }): void {
    d = Phaser.Math.Clamp(d, 0, this.total);
    for (let i = 0; i < this.lens.length; i++) {
      if (d <= this.lens[i] || i === this.lens.length - 1) {
        const f = this.lens[i] ? Math.min(1, d / this.lens[i]) : 0;
        out.x = this.pts[i].x + (this.pts[i + 1].x - this.pts[i].x) * f;
        out.y = this.pts[i].y + (this.pts[i + 1].y - this.pts[i].y) * f;
        return;
      }
      d -= this.lens[i];
    }
  }

  angleAt(d: number): number {
    for (let i = 0; i < this.lens.length; i++) {
      if (d <= this.lens[i] || i === this.lens.length - 1) return Math.atan2(this.pts[i + 1].y - this.pts[i].y, this.pts[i + 1].x - this.pts[i].x);
      d -= this.lens[i];
    }
    return 0;
  }

  distTo(x: number, y: number): number {
    let best = Infinity;
    for (let i = 0; i < this.pts.length - 1; i++) {
      const a = this.pts[i], b = this.pts[i + 1];
      const dx = b.x - a.x, dy = b.y - a.y;
      const l2 = dx * dx + dy * dy || 1;
      const t = Phaser.Math.Clamp(((x - a.x) * dx + (y - a.y) * dy) / l2, 0, 1);
      best = Math.min(best, Math.hypot(x - (a.x + dx * t), y - (a.y + dy * t)));
    }
    return best;
  }
}

function courtBox(c: [number, number, boolean]): { x: number; y: number; w: number; h: number } {
  const [cx, cy, v] = c;
  const w = v ? 112 : 200, h = v ? 200 : 112;
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

/** Distancia al recorrido más cercano. */
export function distToAny(tracks: PathTrack[], x: number, y: number): number {
  let best = Infinity;
  for (const t of tracks) best = Math.min(best, t.distTo(x, y));
  return best;
}

function clearOf(tracks: PathTrack[], map: MapDef, x: number, y: number, r: number): boolean {
  if (y < 52 + r * 0.5) return false;
  if (distToAny(tracks, x, y) < PATH_W / 2 + 8 + r) return false;
  for (const c of map.courts) {
    const b = courtBox(c);
    if (x > b.x - r && x < b.x + b.w + r && y > b.y - r && y < b.y + b.h + r) return false;
  }
  return true;
}

export function isNight(theme: Theme): boolean {
  return theme.ground < 0x303050;
}


export function drawMap(scene: Phaser.Scene, map: MapDef, theme: Theme, tracks: PathTrack[], seed: string): Phaser.GameObjects.Image {
  const key = 'map_bg';
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, MAP_W * K, MAP_H * K)!;
  const ctx = tex.getContext();
  ctx.save();
  ctx.scale(K, K);
  const rnd = new Phaser.Math.RandomDataGenerator([seed]);
  const img = (k: string) => scene.textures.get(k).getSourceImage() as HTMLImageElement;
  const night = isNight(theme);

  // suelo
  ctx.fillStyle = hx(theme.ground);
  ctx.fillRect(0, 0, MAP_W, MAP_H);
  if (theme.deco === 'beach' || theme.deco === 'desert') {
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = mix(theme.ground2, rnd.realInRange(0.95, 1.08));
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.ellipse(rnd.between(0, MAP_W), rnd.between(0, MAP_H), rnd.between(30, 110), rnd.between(10, 30), rnd.realInRange(-0.3, 0.3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else {
    // franjas de césped segado
    for (let x = 0; x < MAP_W; x += 52) {
      if ((x / 52) % 2) continue;
      ctx.fillStyle = hx(theme.ground2);
      ctx.globalAlpha = 0.55;
      ctx.fillRect(x, 0, 52, MAP_H);
    }
    ctx.globalAlpha = 1;
  }
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
    ctx.fillRect(rnd.between(0, MAP_W), rnd.between(0, MAP_H), 1.5, 1.5);
  }

  // decorado
  const pool: Record<string, string[]> = {
    club: ['tree', 'tree', 'tree', 'tree', 'bush', 'bush', 'flowers', 'bench'],
    park: ['tree', 'tree', 'tree', 'tree', 'bush', 'bush', 'flowers'],
    beach: ['palm', 'palm', 'parasol', 'parasol', 'towel', 'bush'],
    desert: ['dune', 'dune', 'cactus', 'rock', 'rock', 'palm'],
    city: ['building', 'building', 'tree', 'bench', 'bush'],
    stadium: ['flood', 'basket', 'bench', 'board']
  };
  const variants = (k: string) => (['parasol', 'towel', 'building', 'board'].includes(k) ? `${k}_${rnd.between(0, 5)}` : k);
  const items: { k: string; x: number; y: number; rot: number }[] = [];
  const tries = theme.deco === 'stadium' ? 90 : 300;
  for (let i = 0; i < tries; i++) {
    const kind = rnd.pick(pool[theme.deco]);
    const k = variants(kind);
    const im = img(k);
    const r = Math.max(im.width, im.height) / 4;
    const x = rnd.between(10, MAP_W - 10), y = rnd.between(60, MAP_H - 6);
    if (!clearOf(tracks, map, x, y, r * 0.8)) continue;
    if (items.some((o) => Math.hypot(o.x - x, o.y - y) < r + 22)) continue;
    items.push({ k, x, y, rot: kind === 'building' || kind === 'board' || kind === 'bench' ? 0 : rnd.realInRange(-0.3, 0.3) });
  }
  // gradas en los bordes (estadios)
  if (theme.deco === 'stadium') {
    for (let x = 70; x < MAP_W; x += 128) {
      for (const y of [70, MAP_H - 22]) {
        if (clearOf(tracks, map, x, y, 34)) items.push({ k: `stand_${rnd.between(0, 2)}`, x, y, rot: 0 });
      }
    }
    for (let y = 130; y < MAP_H - 40; y += 128) {
      for (const x of [24, MAP_W - 24]) {
        if (clearOf(tracks, map, x, y, 34)) items.push({ k: `stand_${rnd.between(0, 2)}`, x, y, rot: Math.PI / 2 });
      }
    }
  }
  items.sort((a, b) => a.y - b.y);
  for (const it of items) {
    const im = img(it.k);
    const w = im.width / K, h = im.height / K;
    ctx.save();
    ctx.translate(it.x, it.y);
    ctx.rotate(it.rot);
    ctx.drawImage(im, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  // pistas
  for (const c of map.courts) {
    const im = img('court_' + theme.court.toString(16));
    const [cx, cy, v] = c;
    ctx.save();
    ctx.translate(cx, cy);
    if (v) ctx.rotate(Math.PI / 2);
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    ctx.drawImage(im, -100, -56, 200, 112);
    ctx.restore();
  }

  // pasillo
  const line = (w: number, style: string | CanvasPattern, dash: number[] = []) => {
    ctx.lineWidth = w;
    ctx.strokeStyle = style;
    ctx.setLineDash(dash);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'butt';
    ctx.beginPath();
    for (const tr of tracks) {
      const P = tr.pts;
      ctx.moveTo(P[0].x, P[0].y);
      for (let i = 1; i < P.length; i++) ctx.lineTo(P[i].x, P[i].y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  };
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 5;
  line(PATH_W + 14, hx(theme.pathEdge));
  ctx.restore();
  if (theme.deco === 'stadium' || theme.deco === 'city') {
    line(PATH_W + 9, '#f5f5f5');
    line(PATH_W + 9, '#e53935', [12, 12]);
  } else {
    line(PATH_W + 8, mix(theme.pathEdge, 1.25));
  }
  // textura del pasillo
  const tile = document.createElement('canvas');
  tile.width = tile.height = 32;
  const tc = tile.getContext('2d')!;
  tc.fillStyle = hx(theme.path);
  tc.fillRect(0, 0, 32, 32);
  for (let i = 0; i < 60; i++) {
    tc.fillStyle = i % 2 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)';
    tc.fillRect(Math.random() * 32, Math.random() * 32, 1.4, 1.4);
  }
  line(PATH_W, ctx.createPattern(tile, 'repeat')!);
  line(PATH_W * 0.5, 'rgba(255,255,255,0.07)');
  line(1.6, 'rgba(255,255,255,0.35)', [10, 14]);
  // flechas de dirección
  const arrows: { x: number; y: number }[] = [];
  for (const track of tracks) for (let d = 60; d < track.total - 30; d += 90) {
    const o = { x: 0, y: 0 };
    track.at(d, o);
    if (o.x < 0 || o.x > MAP_W || o.y < 0 || o.y > MAP_H) continue;
    if (arrows.some((a) => Math.hypot(a.x - o.x, a.y - o.y) < 60)) continue;
    arrows.push(o);
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(track.angleAt(d));
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.beginPath();
    ctx.moveTo(-6, -9);
    ctx.lineTo(4, 0);
    ctx.lineTo(-6, 9);
    ctx.lineTo(-2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // salida: túnel del lanzabolas (uno por entrada)
  for (const tr of tracks) {
  const s = tr.pts[0], s2 = tr.pts[1];
  const sp = clampIn(s.x, s.y, s2.x, s2.y);
  ctx.save();
  ctx.translate(sp.x, sp.y);
  ctx.rotate(Math.atan2(s2.y - s.y, s2.x - s.x));
  ctx.fillStyle = '#1c2530';
  ctx.fillRect(-14, -PATH_W / 2 - 8, 18, PATH_W + 16);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#212121' : '#ffc400';
    ctx.fillRect(-14, -PATH_W / 2 - 8 + i * ((PATH_W + 16) / 6), 6, (PATH_W + 16) / 6);
  }
  ctx.restore();
  }

  // meta: tu cristal
  const P = tracks[0].pts;
  const e = P[P.length - 1], e2 = P[P.length - 2];
  const gp = clampIn(e.x, e.y, e2.x, e2.y);
  ctx.save();
  ctx.translate(gp.x, gp.y);
  ctx.rotate(Math.atan2(e.y - e2.y, e.x - e2.x) + Math.PI / 2);
  ctx.shadowColor = 'rgba(120,230,255,0.9)';
  ctx.shadowBlur = 18;
  const gg = ctx.createLinearGradient(-44, 0, 44, 0);
  gg.addColorStop(0, '#b3f0ff');
  gg.addColorStop(0.5, '#ffffff');
  gg.addColorStop(1, '#6fd6ff');
  ctx.fillStyle = gg;
  ctx.fillRect(-44, -5, 88, 10);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#18203a';
  ctx.lineWidth = 2;
  ctx.strokeRect(-44, -5, 88, 10);
  ctx.fillStyle = '#18203a';
  for (const x of [-46, -16, 14, 44]) ctx.fillRect(x - 2, -7, 4, 14);
  ctx.restore();

  // noche: oscurecer y focos
  const lights: [number, number, number][] = [];
  for (const it of items) if (it.k === 'flood') lights.push([it.x, it.y, 150]);
  for (const c of map.courts) lights.push([c[0], c[1], 125]);
  if (night) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = '#5a6699';
    ctx.fillRect(0, 0, MAP_W, MAP_H);
    ctx.globalCompositeOperation = 'lighter';
    for (const [x, y, r] of lights) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,244,214,0.22)');
      g.addColorStop(1, 'rgba(255,244,214,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
  } else {
    // luz cálida de tarde desde arriba a la izquierda
    const g = ctx.createLinearGradient(0, 0, MAP_W, MAP_H);
    g.addColorStop(0, 'rgba(255,240,200,0.10)');
    g.addColorStop(1, 'rgba(0,20,60,0.12)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, MAP_W, MAP_H);
  }
  // viñeta
  const v = ctx.createRadialGradient(MAP_W / 2, MAP_H / 2, MAP_H * 0.45, MAP_W / 2, MAP_H / 2, MAP_W * 0.68);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.38)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, MAP_W, MAP_H);
  ctx.restore();
  tex.refresh();
  return scene.add.image(0, 0, key).setOrigin(0).setScale(1 / K);
}

export function clampIn(x: number, y: number, px: number, py: number): { x: number; y: number } {
  const minY = 60, maxY = MAP_H - 14, minX = 14, maxX = MAP_W - 14;
  let t = 1;
  const dx = x - px, dy = y - py;
  if (x < minX && dx) t = Math.min(t, (minX - px) / dx);
  if (x > maxX && dx) t = Math.min(t, (maxX - px) / dx);
  if (y < minY && dy) t = Math.min(t, (minY - py) / dy);
  if (y > maxY && dy) t = Math.min(t, (maxY - py) / dy);
  return { x: px + dx * t, y: py + dy * t };
}

/** Mini-mapa para las tarjetas del circuito. */
export function drawCourtGfx(g: Phaser.GameObjects.Graphics, cx: number, cy: number, vertical: boolean, color: number, scale = 1): void {
  const w = (vertical ? 92 : 176) * scale, h = (vertical ? 176 : 92) * scale;
  g.fillStyle(0x28323e, 1);
  g.fillRoundedRect(cx - w / 2 - 6 * scale, cy - h / 2 - 6 * scale, w + 12 * scale, h + 12 * scale, 4 * scale);
  g.fillStyle(color, 1);
  g.fillRect(cx - w / 2, cy - h / 2, w, h);
}
