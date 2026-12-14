import Phaser from 'phaser';
import { ballArt } from '../systems/art';
import { Button, txt, panel, backdrop } from '../systems/ui';
import { setupCamera, go } from '../systems/view';
import { PLAYERS, PlayerDef } from '../data/players';
import { SHOT_INFO, describeFx } from '../data/shots';
import { ENEMIES } from '../data/enemies';
import { TOURNAMENTS, TIER_LABEL } from '../data/tournaments';
import { highestUnlocked } from '../systems/save';

export class GalleryScene extends Phaser.Scene {
  private detail!: Phaser.GameObjects.Container;

  constructor() {
    super('Gallery');
  }

  create(): void {
    setupCamera(this);
    this.input.enabled = true;
    backdrop(this, 0x0c2a52, 0x1a1040);
    txt(this, 640, 36, 'JUGADORES Y GOLPES', 36, '#e6ff3a', true).setOrigin(0.5);
    new Button(this, 90, 36, 140, 44, '← Menú', 0x37474f, () => go(this, 'Menu'), { size: 17 });

    panel(this, 20, 80, 300, 620);
    const top = highestUnlocked();
    PLAYERS.forEach((p, i) => {
      const y = 112 + i * 66;
      const open = top >= p.unlockAt;
      const b = new Button(this, 170, y, 280, 58, open ? p.name : '???', open ? p.look.shirt : 0x37474f, () => this.showPlayer(p), {
        size: 15,
        sub: open ? p.role : `Desbloquea: ${TIER_LABEL[TOURNAMENTS[p.unlockAt].tier]} ${TOURNAMENTS[p.unlockAt].city}`,
        subSize: 11
      });
      b.label.setX(20);
      b.sub?.setX(20);
      const face = this.add.image(-106, -27, 'pt_' + p.id).setOrigin(0.5, 0);
      const sc = 62 / face.width;
      face.setScale(sc).setCrop(0, 0, face.width, 52 / sc);
      if (!open) face.setTint(0x0a101c);
      b.addFace(face);
    });
    new Button(this, 170, 112 + 8 * 66 + 4, 280, 50, 'Bolas rivales', 0xc62828, () => this.showBalls(), { size: 16 });

    this.detail = this.add.container(0, 0);
    this.showPlayer(PLAYERS[0]);
  }

  private clear(): void {
    this.detail.removeAll(true);
    this.detail.add(panel(this, 340, 80, 920, 620));
  }

  private showPlayer(p: PlayerDef): void {
    this.clear();
    const d = this.detail;
    const open = highestUnlocked() >= p.unlockAt;
    const pt = this.add.image(470, 318, 'pt_' + p.id).setOrigin(0.5, 1);
    pt.setScale(Math.min(240 / pt.width, 220 / pt.height));
    if (!open) pt.setTint(0x111722);
    d.add(pt);
    if (!open) {
      d.add(txt(this, 600, 160, 'Jugador bloqueado', 30, '#ffffff', true));
      d.add(txt(this, 600, 210, `Gana el torneo anterior a ${TIER_LABEL[TOURNAMENTS[p.unlockAt].tier]} ${TOURNAMENTS[p.unlockAt].city} para ficharlo.`, 18, '#bfe9ff').setWordWrapWidth(620));
      return;
    }
    d.add(txt(this, 600, 110, p.name, 34, '#ffffff', true));
    d.add(txt(this, 600, 156, `"${p.nick}" · ${p.role}`, 18, '#ffd54f', true));
    d.add(txt(this, 600, 190, p.desc, 17, '#d7ecff').setWordWrapWidth(620));
    const innate = describeFx(p.base);
    d.add(txt(this, 600, 250, `Precio ${p.cost} · Daño ${p.dmg} · ${p.rate} golpes/s · Alcance ${p.range}${innate ? ' · ' + innate : ''}`, 15, '#9be7ff').setWordWrapWidth(640));
    ['Ruta A', 'Ruta B'].forEach((label, k) => {
      const x = 370 + k * 450;
      d.add(txt(this, x, 330, label, 20, '#e6ff3a', true));
      p.paths[k].forEach((s, j) => {
        const y = 370 + j * 76;
        const box = this.add.graphics();
        box.fillStyle(0x163e69, 1);
        box.fillRoundedRect(x, y, 420, 66, 10);
        d.add(box);
        d.add(txt(this, x + 12, y + 6, `${j + 1}. ${SHOT_INFO[s.id].name}`, 17, '#ffffff', true));
        d.add(txt(this, x + 408, y + 8, `${s.cost}`, 16, '#ffd54f', true).setOrigin(1, 0));
        d.add(txt(this, x + 12, y + 30, describeFx(s.fx), 13, '#9be7ff'));
        d.add(txt(this, x + 12, y + 47, SHOT_INFO[s.id].flavor, 12, '#b9c9da'));
      });
    });
    d.add(txt(this, 370, 680, 'Máximo 4 golpes por ruta y 6 en total por jugador.', 13, '#8fb3d6'));
  }

  private showBalls(): void {
    this.clear();
    const d = this.detail;
    d.add(txt(this, 370, 100, 'Bolas rivales', 30, '#ffffff', true));
    Object.values(ENEMIES)
      .filter((e) => e.id !== 'mini')
      .forEach((e, i) => {
        const col = i % 2, row = Math.floor(i / 2);
        const x = 370 + col * 450, y = 160 + row * 128;
        const box = this.add.graphics();
        box.fillStyle(0x163e69, 1);
        box.fillRoundedRect(x, y, 420, 116, 10);
        d.add(box);
        if (e.boss) {
          const im = this.add.image(x + 50, y + 58, 'art_jefe');
          im.setScale(104 / im.height);
          d.add(im);
        } else {
          const ba = ballArt(this, e.id, 70);
          d.add(this.add.image(x + 50, y + 58, ba.key).setScale(ba.scale));
        }
        d.add(txt(this, x + 100, y + 10, e.name, 18, '#ffffff', true));
        d.add(txt(this, x + 100, y + 38, e.desc, 13, '#d7ecff').setWordWrapWidth(300));
        d.add(txt(this, x + 100, y + 80, `Vida ${e.hp} · Vel ${e.speed}${e.armor ? ' · Blindaje ' + e.armor : ''} · Quita ${e.lives}♥`, 13, '#9be7ff'));
      });
  }
}
