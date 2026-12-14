import Phaser from 'phaser';
import { sfx } from './audio';
import { shade } from './art';
import { RES, bake } from './view';

export const FONT = 'Nunito, "Segoe UI", Arial, sans-serif';
export const FONT_BOLD = '"Lilita One", "Arial Black", "Segoe UI Black", Arial, sans-serif';

/** Texto con la fuente del juego. bold = titular (Lilita One con contorno). */
export function txt(scene: Phaser.Scene, x: number, y: number, s: string, size = 16, color = '#ffffff', bold = false): Phaser.GameObjects.Text {
  const t = scene.add.text(x, y, s, {
    fontFamily: bold ? FONT_BOLD : FONT,
    fontStyle: bold ? 'normal' : '700',
    fontSize: `${size}px`,
    color,
    stroke: '#0a1426',
    strokeThickness: bold ? Math.max(3, Math.round(size / 6)) : 0,
    resolution: RES
  });
  if (bold) t.setShadow(0, Math.max(2, size / 12), 'rgba(0,0,0,0.45)', 0, true, false);
  return t;
}

export class Button extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Graphics;
  private face: Phaser.GameObjects.Container;
  private hit: Phaser.GameObjects.Rectangle;
  label: Phaser.GameObjects.Text;
  sub?: Phaser.GameObjects.Text;
  enabled = true;
  private hover = false;
  private down = false;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    readonly w: number,
    readonly h: number,
    text: string,
    public fill: number,
    onClick: () => void,
    opts: { size?: number; sub?: string; subSize?: number } = {}
  ) {
    super(scene, x, y);
    this.bg = scene.add.graphics();
    this.add(this.bg);
    this.face = scene.add.container(0, 0);
    this.add(this.face);
    const size = opts.size ?? 18;
    this.label = scene.add
      .text(0, opts.sub ? -h * 0.16 : -1, text, {
        fontFamily: FONT_BOLD,
        fontSize: `${size}px`,
        color: '#ffffff',
        align: 'center',
        stroke: '#0a1426',
        strokeThickness: Math.max(3, Math.round(size / 5)),
        resolution: RES
      })
      .setOrigin(0.5);
    this.face.add(this.label);
    if (opts.sub !== undefined) {
      this.sub = scene.add
        .text(0, h * 0.2, opts.sub, { fontFamily: FONT, fontStyle: '700', fontSize: `${opts.subSize ?? 12}px`, color: '#eef6ff', align: 'center', wordWrap: { width: w - 12 }, resolution: RES })
        .setOrigin(0.5);
      this.face.add(this.sub);
    }
    this.hit = scene.add.rectangle(0, 0, w, h + 4, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
    this.add(this.hit);
    this.hit.on('pointerover', () => {
      this.hover = true;
      this.draw();
    });
    this.hit.on('pointerout', () => {
      this.hover = false;
      this.down = false;
      this.draw();
    });
    this.hit.on('pointerup', () => {
      this.down = false;
      this.draw();
    });
    this.hit.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      if (!this.enabled) return;
      sfx.unlock();
      sfx.click();
      this.down = true;
      this.draw();
      this.scene.time.delayedCall(90, () => {
        this.down = false;
        this.draw();
      });
      onClick();
    });
    this.draw();
    scene.add.existing(this);
  }

  /** Añade contenido (iconos, retratos) que se mueve con la cara del botón. */
  addFace(...objs: Phaser.GameObjects.GameObject[]): this {
    this.face.add(objs);
    return this;
  }

  draw(): void {
    const g = this.bg;
    const { w, h } = this;
    const r = Math.min(14, h / 2.6);
    g.clear();
    const base = this.enabled ? this.fill : 0x3d4756;
    const lift = this.down ? 1 : 4;
    const top = -h / 2 + (this.down ? 3 : 0);
    // sombra y labio inferior
    g.fillStyle(0x000000, 0.3);
    g.fillRoundedRect(-w / 2, -h / 2 + 6, w, h, r);
    g.fillStyle(shade(base, 0.55), 1);
    g.fillRoundedRect(-w / 2, top + lift - (this.down ? 0 : 0), w, h - (this.down ? 3 : 0), r);
    // cara
    const fh = h - lift - (this.down ? 3 : 0) + 1;
    g.fillStyle(shade(base, this.hover && this.enabled ? 1.18 : 1), 1);
    g.fillRoundedRect(-w / 2, top, w, fh, r);
    g.fillStyle(0xffffff, this.enabled ? 0.2 : 0.08);
    g.fillRoundedRect(-w / 2 + 3, top + 3, w - 6, fh * 0.42, { tl: r - 2, tr: r - 2, bl: 4, br: 4 });
    g.lineStyle(2, 0x0a1426, 0.9);
    g.strokeRoundedRect(-w / 2, top, w, fh + lift - 1, r);
    this.face.setY(this.down ? 3 : 0);
    this.face.setAlpha(this.enabled ? 1 : 0.5);
  }

  setEnabled(b: boolean): this {
    if (b !== this.enabled) {
      this.enabled = b;
      this.draw();
    }
    return this;
  }

  setFill(c: number): this {
    this.fill = c;
    this.draw();
    return this;
  }
}

export function panel(scene: Phaser.Scene, x: number, y: number, w: number, h: number, color = 0x0d2747, alpha = 0.94, radius = 16): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.35);
  g.fillRoundedRect(x + 2, y + 6, w, h, radius);
  g.fillStyle(shade(color, 0.7), alpha);
  g.fillRoundedRect(x, y, w, h, radius);
  g.fillStyle(color, alpha);
  g.fillRoundedRect(x + 3, y + 3, w - 6, h - 6, radius - 2);
  g.fillStyle(0xffffff, 0.05);
  g.fillRoundedRect(x + 3, y + 3, w - 6, Math.min(40, h * 0.3), { tl: radius - 2, tr: radius - 2, bl: 0, br: 0 });
  g.lineStyle(2, 0x0a1426, 1);
  g.strokeRoundedRect(x, y, w, h, radius);
  g.lineStyle(1.5, 0x9be7ff, 0.25);
  g.strokeRoundedRect(x + 3, y + 3, w - 6, h - 6, radius - 2);
  return g;
}

/** Fondo común de las pantallas de menú: degradado nocturno con red de pádel sutil. */
export function backdrop(scene: Phaser.Scene, top = 0x0c2a52, bottom = 0x050d1c): Phaser.GameObjects.RenderTexture {
  const g = scene.add.graphics();
  g.fillGradientStyle(top, top, bottom, bottom, 1);
  g.fillRect(0, 0, 1280, 720);
  g.lineStyle(1, 0xffffff, 0.035);
  for (let x = -720; x < 1280; x += 26) g.lineBetween(x, 0, x + 720, 720);
  for (let x = 0; x < 2000; x += 26) g.lineBetween(x, 0, x - 720, 720);
  return bake(scene, g);
}

export function hex(c: number): string {
  return '#' + c.toString(16).padStart(6, '0');
}
