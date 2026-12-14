import Phaser from 'phaser';
import { Button, txt, panel, hex, backdrop } from '../systems/ui';
import { setupCamera, go, TS } from '../systems/view';
import { TOURNAMENTS, TIER_COLOR, TIER_LABEL, TIER_POINTS, MAPS } from '../data/tournaments';
import { save, isUnlocked, rankingPoints, STAR_SHARE } from '../systems/save';
import { PLAYERS } from '../data/players';
import { sfx } from '../systems/audio';

export class CircuitScene extends Phaser.Scene {
  private endless = false;

  constructor() {
    super('Circuit');
  }

  init(data: { endless?: boolean }): void {
    this.endless = !!data.endless;
  }

  create(): void {
    setupCamera(this);
    this.input.enabled = true;
    const W = 1280;
    backdrop(this);
    txt(this, W / 2, 40, this.endless ? 'PACHANGA INFINITA' : 'CIRCUITO MUNDIAL', 46, '#e6ff3a', true).setOrigin(0.5);
    txt(
      this,
      W / 2,
      80,
      this.endless ? 'Elige sede: aguanta todas las rondas que puedas. Jefe cada 10 rondas.' : `Gana torneos para sumar puntos de ranking y desbloquear jugadores · Ranking: ${rankingPoints()} pts`,
      17,
      '#bfe9ff'
    ).setOrigin(0.5);
    new Button(this, 90, 40, 140, 44, '← Menú', 0x37474f, () => go(this, 'Menu'), { size: 17 });

    const cw = 236, ch = 186, gap = 12;
    const x0 = (W - (cw * 5 + gap * 4)) / 2;
    TOURNAMENTS.forEach((t, i) => {
      const col = i % 5, row = Math.floor(i / 5);
      const x = x0 + col * (cw + gap), y = 110 + row * (ch + 14);
      const unlocked = isUnlocked(i);
      const c = this.add.container(x, y);
      const bg = panel(this, 0, 0, cw, ch, unlocked ? 0x12355c : 0x1b2633, 0.95, 12);
      c.add(bg);
      const head = this.add.graphics();
      head.fillStyle(TIER_COLOR[t.tier], unlocked ? 1 : 0.35);
      head.fillRoundedRect(0, 0, cw, 30, { tl: 12, tr: 12, bl: 0, br: 0 });
      c.add(head);
      c.add(txt(this, 10, 4, TIER_LABEL[t.tier], 17, '#ffffff', true));
      c.add(txt(this, cw - 10, 5, t.flag, 16, '#ffffff', true).setOrigin(1, 0));

      // mini mapa
      const m = MAPS[t.map];
      const mm = this.add.graphics();
      const s = 0.13, mx = (cw - 1040 * s) / 2, my = 38;
      mm.fillStyle(t.theme.ground, unlocked ? 1 : 0.3);
      mm.fillRoundedRect(mx, my, 1040 * s, 720 * s, 6);
      mm.lineStyle(9, t.theme.pathEdge, unlocked ? 1 : 0.3);
      mm.beginPath();
      m.path.forEach(([px, py], k) => {
        const X = mx + Phaser.Math.Clamp(px, 0, 1040) * s, Y = my + Phaser.Math.Clamp(py, 0, 720) * s;
        if (k === 0) mm.moveTo(X, Y);
        else mm.lineTo(X, Y);
      });
      mm.strokePath();
      mm.lineStyle(6, t.theme.path, unlocked ? 1 : 0.3);
      mm.beginPath();
      m.path.forEach(([px, py], k) => {
        const X = mx + Phaser.Math.Clamp(px, 0, 1040) * s, Y = my + Phaser.Math.Clamp(py, 0, 720) * s;
        if (k === 0) mm.moveTo(X, Y);
        else mm.lineTo(X, Y);
      });
      mm.strokePath();
      for (const [cx2, cy2, v] of m.courts) {
        mm.fillStyle(t.theme.court, unlocked ? 1 : 0.3);
        mm.fillRect(mx + (cx2 - (v ? 46 : 88)) * s, my + (cy2 - (v ? 88 : 46)) * s, (v ? 92 : 176) * s, (v ? 176 : 92) * s);
      }
      c.add(mm);

      c.add(txt(this, 12, 134, t.city, 19, unlocked ? '#ffffff' : '#6b7c8f', true));
      c.add(txt(this, 12, 160, t.country, 13, unlocked ? '#9fc6e8' : '#55687c'));

      if (!unlocked) {
        c.add(this.add.image(cw / 2, my + 47, 'lock').setScale(1.6 * TS));
      } else if (this.endless) {
        const best = save.endlessBest[t.id] ?? 0;
        c.add(txt(this, cw - 12, 160, best ? `Récord: ronda ${best}` : 'Sin récord', 13, '#ffd54f', true).setOrigin(1, 0));
      } else {
        const st = save.stars[t.id] ?? 0;
        for (let k = 0; k < 3; k++) c.add(this.add.image(cw - 60 + k * 22, 146, 'star').setScale(0.62 * TS).setAlpha(k < st ? 1 : 0.18));
        const pts = Math.round(TIER_POINTS[t.tier] * STAR_SHARE[st]);
        c.add(txt(this, cw - 12, 162, st ? `${pts}/${TIER_POINTS[t.tier]} pts` : `${TIER_POINTS[t.tier]} pts`, 12, st ? '#ffd54f' : '#9fc6e8').setOrigin(1, 0));
        const newP = PLAYERS.find((p) => p.unlockAt === i && i > 0);
        if (newP) c.add(txt(this, cw - 8, 112, `Nuevo: ${newP.name.split(' ')[0]}`, 11, hex(0xffeb3b), true).setOrigin(1, 0));
      }

      if (unlocked) {
        const hit = this.add.rectangle(cw / 2, ch / 2, cw, ch, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
        c.add(hit);
        hit.on('pointerover', () => c.setScale(1.03));
        hit.on('pointerout', () => c.setScale(1));
        hit.on('pointerdown', () => {
          sfx.unlock();
          sfx.click();
          go(this, 'Game', { tIndex: i, endless: this.endless });
        });
      }
    });
  }
}
