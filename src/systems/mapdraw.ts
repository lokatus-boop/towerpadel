// Dibuja el escenario de cada torneo y calcula el recorrido de las bolas.
import Phaser from 'phaser';
import { MapDef, Theme } from '../data/tournaments';
import { shade } from './art';

export const MAP_W = 1040;
export const MAP_H = 720;
export const PATH_W = 46;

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

  distTo(x: number, y: number): number {
    let best = Infinity;
    const p = new Phaser.Math.Vector2(x, y);
    for (let i = 0; i < this.pts.length - 1; i++) {
      const line = new Phaser.Geom.Line(this.pts[i].x, this.pts[i].y, this.pts[i + 1].x, this.pts[i + 1].y);
      const near = Phaser.Geom.Line.GetNearestPoint(line, p);
      const minx = Math.min(line.x1, line.x2), maxx = Math.max(line.x1, line.x2);
      const miny = Math.min(line.y1, line.y2), maxy = Math.max(line.y1, line.y2);
      near.x = Phaser.Math.Clamp(near.x, minx, maxx);
      near.y = Phaser.Math.Clamp(near.y, miny, maxy);
      best = Math.min(best, Phaser.Math.Distance.Between(x, y, near.x, near.y));
    }
    return best;
  }
}

export function drawCourt(g: Phaser.GameObjects.Graphics, cx: number, cy: number, vertical: boolean, color: number, scale = 1): void {
  const w = (vertical ? 92 : 176) * scale;
  const h = (vertical ? 176 : 92) * scale;
  const x = cx - w / 2, y = cy - h / 2;
  g.fillStyle(0x000000, 0.2);
  g.fillRect(x - 6 + 4, y - 6 + 4, w + 12, h + 12);
  g.fillStyle(shade(color, 0.75), 1);
  g.fillRect(x - 6, y - 6, w + 12, h + 12);
  g.fillStyle(color, 1);
  g.fillRect(x, y, w, h);
  // cristales
  g.lineStyle(3, 0xbdf3ff, 0.75);
  g.strokeRect(x - 3, y - 3, w + 6, h + 6);
  g.lineStyle(2, 0xffffff, 0.9);
  if (vertical) {
    const s1 = y + h * 0.15, s2 = y + h * 0.85;
    g.lineBetween(x, s1, x + w, s1);
    g.lineBetween(x, s2, x + w, s2);
    g.lineBetween(cx, s1, cx, s2);
    g.lineStyle(3, 0x222222, 1);
    g.lineBetween(x - 4, cy, x + w + 4, cy);
  } else {
    const s1 = x + w * 0.15, s2 = x + w * 0.85;
    g.lineBetween(s1, y, s1, y + h);
    g.lineBetween(s2, y, s2, y + h);
    g.lineBetween(s1, cy, s2, cy);
    g.lineStyle(3, 0x222222, 1);
    g.lineBetween(cx, y - 4, cx, y + h + 4);
  }
}

function clearOf(track: PathTrack, map: MapDef, x: number, y: number, r: number): boolean {
  if (track.distTo(x, y) < PATH_W / 2 + r) return false;
  for (const [cx, cy, v] of map.courts) {
    const hw = (v ? 92 : 176) / 2 + 10 + r, hh = (v ? 176 : 92) / 2 + 10 + r;
    if (Math.abs(x - cx) < hw && Math.abs(y - cy) < hh) return false;
  }
  return true;
}

export function drawMap(scene: Phaser.Scene, map: MapDef, theme: Theme, track: PathTrack, seed: string): void {
  const g = scene.add.graphics();
  const rnd = new Phaser.Math.RandomDataGenerator([seed]);
  g.fillStyle(theme.ground, 1);
  g.fillRect(0, 0, MAP_W, MAP_H);
  for (let i = 0; i < 70; i++) {
    g.fillStyle(theme.ground2, 0.7);
    g.fillEllipse(rnd.between(0, MAP_W), rnd.between(0, MAP_H), rnd.between(40, 140), rnd.between(20, 70));
  }

  // decoración de fondo
  if (theme.deco === 'stadium') {
    for (let y = 46; y < MAP_H; y += 9) {
      for (let x = 4; x < MAP_W; x += 9) {
        const edge = x < 40 || x > MAP_W - 40 || y < 74 || y > MAP_H - 30;
        if (!edge || !clearOf(track, map, x, y, 4)) continue;
        g.fillStyle(rnd.pick([0xff5252, 0xffd740, 0x40c4ff, 0xffffff, 0x69f0ae, 0xff80ab]), 0.85);
        g.fillCircle(x, y, 3);
      }
    }
  }
  for (let i = 0; i < 260; i++) {
    const x = rnd.between(10, MAP_W - 10), y = rnd.between(50, MAP_H - 10);
    if (!clearOf(track, map, x, y, 16)) continue;
    if (rnd.frac() > 0.12) continue;
    drawDeco(g, theme, x, y, rnd);
  }

  for (const [cx, cy, v] of map.courts) drawCourt(g, cx, cy, v, theme.court);

  // pasillo
  const P = track.pts;
  const stroke = (w: number, color: number, a = 1) => {
    g.lineStyle(w, color, a);
    g.beginPath();
    g.moveTo(P[0].x, P[0].y);
    for (let i = 1; i < P.length; i++) g.lineTo(P[i].x, P[i].y);
    g.strokePath();
    g.fillStyle(color, a);
    for (let i = 1; i < P.length - 1; i++) g.fillCircle(P[i].x, P[i].y, w / 2);
  };
  stroke(PATH_W + 12, 0x000000, 0.18);
  stroke(PATH_W + 8, theme.pathEdge);
  stroke(PATH_W, theme.path);
  // línea discontinua central
  g.lineStyle(2, 0xffffff, 0.35);
  for (let d = 0; d < track.total; d += 26) {
    const a = { x: 0, y: 0 }, b = { x: 0, y: 0 };
    track.at(d, a);
    track.at(Math.min(track.total, d + 12), b);
    g.lineBetween(a.x, a.y, b.x, b.y);
  }

  // salida (lanzabolas) y cristal final
  const s = track.pts[0], s2 = track.pts[1];
  const e = track.pts[P.length - 1], e2 = track.pts[P.length - 2];
  const goalPos = clampIn(e.x, e.y, e2.x, e2.y);
  const startPos = clampIn(s.x, s.y, s2.x, s2.y);
  const ang = Math.atan2(e.y - e2.y, e.x - e2.x);
  const gx = goalPos.x, gy = goalPos.y;
  g.save();
  g.translateCanvas(gx, gy);
  g.rotateCanvas(ang + Math.PI / 2);
  g.fillStyle(0x0b2440, 0.8);
  g.fillRect(-40, -8, 80, 16);
  g.lineStyle(5, 0x9be7ff, 1);
  g.lineBetween(-38, 0, 38, 0);
  g.lineStyle(1, 0xffffff, 0.8);
  for (let i = -36; i <= 36; i += 6) g.lineBetween(i, -6, i, 6);
  g.restore();
  const sAng = Math.atan2(s2.y - s.y, s2.x - s.x);
  g.fillStyle(0xffffff, 0.75);
  g.save();
  g.translateCanvas(startPos.x, startPos.y);
  g.rotateCanvas(sAng);
  g.fillTriangle(6, -12, 6, 12, 22, 0);
  g.fillTriangle(-14, -12, -14, 12, 2, 0);
  g.restore();
}

function clampIn(x: number, y: number, px: number, py: number): { x: number; y: number } {
  // punto donde el último tramo cruza el borde visible del mapa
  const minY = 64, maxY = MAP_H - 20, minX = 20, maxX = MAP_W - 20;
  let t = 1;
  const dx = x - px, dy = y - py;
  if (x < minX && dx) t = Math.min(t, (minX - px) / dx);
  if (x > maxX && dx) t = Math.min(t, (maxX - px) / dx);
  if (y < minY && dy) t = Math.min(t, (minY - py) / dy);
  if (y > maxY && dy) t = Math.min(t, (maxY - py) / dy);
  return { x: px + dx * t, y: py + dy * t };
}

function drawDeco(g: Phaser.GameObjects.Graphics, theme: Theme, x: number, y: number, rnd: Phaser.Math.RandomDataGenerator): void {
  switch (theme.deco) {
    case 'club':
    case 'park': {
      const r = rnd.between(9, 15);
      g.fillStyle(0x000000, 0.2);
      g.fillCircle(x + 3, y + 4, r);
      g.fillStyle(theme.deco === 'club' ? 0x2e6b2b : 0x356f35, 1);
      g.fillCircle(x, y, r);
      g.fillStyle(0x5fa356, 1);
      g.fillCircle(x - r * 0.3, y - r * 0.3, r * 0.5);
      break;
    }
    case 'beach': {
      if (rnd.frac() < 0.5) {
        g.fillStyle(0x000000, 0.18);
        g.fillCircle(x + 4, y + 4, 13);
        g.fillStyle(0x2e7d32, 1);
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          g.fillEllipse(x + Math.cos(a) * 8, y + Math.sin(a) * 8, 16, 7);
        }
        g.fillStyle(0x795548, 1);
        g.fillCircle(x, y, 3.5);
      } else {
        const c = rnd.pick([0xff5252, 0x40c4ff, 0xffeb3b, 0xff80ab]);
        g.fillStyle(0x000000, 0.18);
        g.fillCircle(x + 3, y + 3, 11);
        g.fillStyle(c, 1);
        g.fillCircle(x, y, 11);
        g.fillStyle(0xffffff, 1);
        g.slice(x, y, 11, 0, Math.PI / 3, false);
        g.fillPath();
        g.slice(x, y, 11, Math.PI * (2 / 3), Math.PI, false);
        g.fillPath();
        g.slice(x, y, 11, Math.PI * (4 / 3), Math.PI * (5 / 3), false);
        g.fillPath();
      }
      break;
    }
    case 'desert': {
      g.fillStyle(shade(theme.ground, 1.12), 1);
      g.fillEllipse(x, y, rnd.between(30, 60), rnd.between(12, 22));
      g.fillStyle(shade(theme.ground, 0.8), 1);
      g.fillEllipse(x + 4, y + 5, rnd.between(16, 30), 5);
      if (rnd.frac() < 0.3) {
        g.fillStyle(0x4f7942, 1);
        g.fillRoundedRect(x - 3, y - 14, 6, 18, 3);
        g.fillRoundedRect(x - 9, y - 8, 5, 8, 2);
      }
      break;
    }
    case 'city': {
      const w = rnd.between(18, 30), h = rnd.between(18, 30);
      g.fillStyle(0x000000, 0.25);
      g.fillRect(x - w / 2 + 5, y - h / 2 + 5, w, h);
      g.fillStyle(rnd.pick([0x78909c, 0x8d6e63, 0x90a4ae, 0x6d7d8b]), 1);
      g.fillRect(x - w / 2, y - h / 2, w, h);
      g.fillStyle(0xcfd8dc, 1);
      g.fillRect(x - 4, y - 4, 7, 6);
      break;
    }
    case 'stadium': {
      g.fillStyle(rnd.pick([0xff5252, 0x40c4ff, 0xffffff]), 0.8);
      g.fillCircle(x, y, 3);
      break;
    }
  }
}
