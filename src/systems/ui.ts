import Phaser from 'phaser';
import { sfx } from './audio';
import { shade } from './art';

export const FONT = '"Trebuchet MS", "Segoe UI", Arial, sans-serif';
export const FONT_BOLD = '"Arial Black", "Segoe UI Black", "Trebuchet MS", Arial, sans-serif';

export function txt(scene: Phaser.Scene, x: number, y: number, s: string, size = 16, color = '#ffffff', bold = false): Phaser.GameObjects.Text {
  return scene.add.text(x, y, s, {
    fontFamily: bold ? FONT_BOLD : FONT,
    fontSize: `${size}px`,
    color,
    stroke: '#06121f',
    strokeThickness: bold ? 4 : 0
  });
}

export class Button extends Phaser.GameObjects.Container {
  private bg: Phaser.GameObjects.Graphics;
  private hit: Phaser.GameObjects.Rectangle;
  label: Phaser.GameObjects.Text;
  sub?: Phaser.GameObjects.Text;
  enabled = true;
  private hover = false;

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
    const size = opts.size ?? 18;
    this.label = scene.add
      .text(0, opts.sub ? -h * 0.18 : 0, text, { fontFamily: FONT_BOLD, fontSize: `${size}px`, color: '#ffffff', align: 'center', stroke: '#06121f', strokeThickness: 3 })
      .setOrigin(0.5);
    this.add(this.label);
    if (opts.sub !== undefined) {
      this.sub = scene.add
        .text(0, h * 0.2, opts.sub, { fontFamily: FONT, fontSize: `${opts.subSize ?? 12}px`, color: '#e8f1ff', align: 'center', wordWrap: { width: w - 12 } })
        .setOrigin(0.5);
      this.add(this.sub);
    }
    this.hit = scene.add.rectangle(0, 0, w, h, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
    this.add(this.hit);
    this.hit.on('pointerover', () => {
      this.hover = true;
      this.draw();
    });
    this.hit.on('pointerout', () => {
      this.hover = false;
      this.draw();
    });
    this.hit.on('pointerdown', (_p: Phaser.Input.Pointer, _x: number, _y: number, ev: Phaser.Types.Input.EventData) => {
      ev.stopPropagation();
      if (!this.enabled) return;
      sfx.unlock();
      sfx.click();
      this.scene.tweens.add({ targets: this, scale: 0.94, duration: 60, yoyo: true });
      onClick();
    });
    this.draw();
    scene.add.existing(this);
  }

  draw(): void {
    const g = this.bg;
    const { w, h } = this;
    g.clear();
    const base = this.enabled ? this.fill : 0x45505c;
    g.fillStyle(0x000000, 0.35);
    g.fillRoundedRect(-w / 2 + 2, -h / 2 + 4, w, h, 10);
    g.fillStyle(shade(base, this.hover && this.enabled ? 1.2 : 1), 1);
    g.fillRoundedRect(-w / 2, -h / 2, w, h, 10);
    g.fillStyle(0xffffff, 0.14);
    g.fillRoundedRect(-w / 2 + 3, -h / 2 + 3, w - 6, h * 0.42, 8);
    g.lineStyle(2, 0xffffff, this.enabled ? 0.55 : 0.2);
    g.strokeRoundedRect(-w / 2, -h / 2, w, h, 10);
    this.label.setAlpha(this.enabled ? 1 : 0.55);
    this.sub?.setAlpha(this.enabled ? 1 : 0.55);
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

export function panel(scene: Phaser.Scene, x: number, y: number, w: number, h: number, color = 0x0b2440, alpha = 0.92, radius = 14): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  g.fillStyle(0x000000, 0.35);
  g.fillRoundedRect(x + 3, y + 5, w, h, radius);
  g.fillStyle(color, alpha);
  g.fillRoundedRect(x, y, w, h, radius);
  g.lineStyle(2, 0x9be7ff, 0.35);
  g.strokeRoundedRect(x, y, w, h, radius);
  return g;
}

export function hex(c: number): string {
  return '#' + c.toString(16).padStart(6, '0');
}
