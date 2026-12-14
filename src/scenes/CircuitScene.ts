import Phaser from 'phaser';
import { Button, txt, panel, hex, backdrop } from '../systems/ui';
import { setupCamera, go, TS } from '../systems/view';
import { cover } from '../systems/art';
import { TOURNAMENTS, TIER_COLOR, TIER_LABEL, TIER_POINTS } from '../data/tournaments';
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

      // postal de la sede
      const my = 30;
      const pic = cover(this.add.image(cw / 2, my + 50, 'sede_' + t.id), cw - 6, 100);
      if (!unlocked) pic.setTint(0x3a4250);
      c.add(pic);
      const fade = this.add.graphics();
      fade.fillGradientStyle(0x12355c, 0x12355c, 0x12355c, 0x12355c, 0, 0, unlocked ? 0.9 : 0.6, unlocked ? 0.9 : 0.6);
      fade.fillRect(3, my + 60, cw - 6, 41);
      c.add(fade);

      c.add(txt(this, 12, 124, t.city, 22, unlocked ? '#ffffff' : '#8a98aa', true));
      c.add(txt(this, 12, 160, t.country, 13, unlocked ? '#9fc6e8' : '#55687c'));

      if (!unlocked) {
        c.add(this.add.image(cw / 2, my + 48, 'lock').setScale(1.8 * TS));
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
