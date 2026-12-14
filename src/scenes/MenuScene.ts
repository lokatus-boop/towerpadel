import Phaser from 'phaser';
import { Button, txt, FONT_BOLD } from '../systems/ui';
import { drawCourt } from '../systems/mapdraw';
import { save, persist, DIFF, Difficulty, rankingPoints, resetProgress } from '../systems/save';
import { sfx } from '../systems/audio';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(): void {
    const W = 1280, H = 720;
    const g = this.add.graphics();
    g.fillGradientStyle(0x0b2440, 0x0b2440, 0x123d6b, 0x123d6b, 1);
    g.fillRect(0, 0, W, H);
    drawCourt(g, W / 2, 470, false, 0x1f5fae, 3.2);
    g.fillStyle(0x0b2440, 0.45);
    g.fillRect(0, 0, W, H);

    // jugadores decorativos
    const left = this.add.image(170, 520, 'p_tapon').setScale(3);
    const right = this.add.image(W - 170, 520, 'p_conejo').setScale(3).setFlipX(true);
    const rl = this.add.image(230, 520, 'r_tapon').setScale(2.6).setOrigin(0.5, 0.9);
    const rr = this.add.image(W - 230, 520, 'r_conejo').setScale(2.6).setOrigin(0.5, 0.9);
    const ball = this.add.image(250, 430, 'ball_normal').setScale(1.8);
    const rally = () => {
      const toRight = ball.x < W / 2;
      const tx = toRight ? W - 250 : 250;
      this.tweens.add({ targets: toRight ? rl : rr, angle: toRight ? 70 : -70, duration: 120, yoyo: true });
      this.tweens.add({ targets: ball, x: tx, duration: 1300, ease: 'Linear', onComplete: rally });
      this.tweens.add({ targets: ball, y: 250, duration: 650, ease: 'Quad.easeOut', yoyo: true });
      this.tweens.add({ targets: ball, angle: ball.angle + 720, duration: 1300 });
    };
    rally();
    for (const p of [left, right]) this.tweens.add({ targets: p, y: p.y - 8, duration: 500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    const title = this.add
      .text(W / 2, 110, 'TOWER PÁDEL', { fontFamily: FONT_BOLD, fontSize: '92px', color: '#e6ff3a', stroke: '#06121f', strokeThickness: 12 })
      .setOrigin(0.5);
    title.setShadow(0, 8, '#000000', 0, true, true);
    this.tweens.add({ targets: title, scale: 1.04, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    txt(this, W / 2, 178, 'Defiende tu cristal en el circuito mundial', 24, '#bfe9ff', true).setOrigin(0.5);

    const cx = W / 2;
    new Button(this, cx, 270, 380, 62, 'Circuito mundial', 0x1e88e5, () => this.scene.start('Circuit', { endless: false }), { size: 24 });
    new Button(this, cx, 345, 380, 62, 'Pachanga infinita', 0x43a047, () => this.scene.start('Circuit', { endless: true }), { size: 24 });
    new Button(this, cx, 420, 380, 62, 'Jugadores y golpes', 0x8e24aa, () => this.scene.start('Gallery'), { size: 24 });

    const order: Difficulty[] = ['amateur', 'pro', 'leyenda'];
    const diffBtn = new Button(this, cx - 98, 495, 184, 50, '', 0xf57c00, () => {
      save.difficulty = order[(order.indexOf(save.difficulty) + 1) % order.length];
      persist();
      diffBtn.label.setText(DIFF[save.difficulty].label);
    }, { size: 17, sub: 'Dificultad', subSize: 11 });
    diffBtn.label.setText(DIFF[save.difficulty].label);
    const soundBtn = new Button(this, cx + 98, 495, 184, 50, save.sound ? 'Sí' : 'No', 0x546e7a, () => {
      save.sound = !save.sound;
      persist();
      soundBtn.label.setText(save.sound ? 'Sí' : 'No');
      sfx.click();
    }, { size: 17, sub: 'Sonido', subSize: 11 });

    const pts = rankingPoints();
    txt(this, 24, H - 40, `Ranking: ${pts} pts`, 20, '#ffd54f', true);
    let armed = false;
    const reset = new Button(this, W - 120, H - 34, 200, 40, 'Borrar progreso', 0x8e2b2b, () => {
      if (!armed) {
        armed = true;
        reset.label.setText('¿Seguro? Pulsa otra vez');
        reset.label.setFontSize(13);
        return;
      }
      resetProgress();
      this.scene.restart();
    }, { size: 15 });
    txt(this, W / 2, H - 22, 'Parodia sin licencia oficial · nombres caricaturizados · v1.0', 13, '#7fa6c9').setOrigin(0.5);
  }
}
