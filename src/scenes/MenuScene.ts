import Phaser from 'phaser';
import { Button, txt, FONT_BOLD } from '../systems/ui';
import { save, persist, DIFF, Difficulty, rankingPoints, resetProgress } from '../systems/save';
import { sfx } from '../systems/audio';
import { setupCamera, go, TS, RES } from '../systems/view';
import { cover, ballArt } from '../systems/art';
import { openCheatPanel } from '../systems/cheats';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(): void {
    setupCamera(this);
    this.input.enabled = true;
    const W = 1280, H = 720;
    // ilustración de fondo con un velo para que se lean el logo y los botones
    const bg = cover(this.add.image(W / 2, H / 2, 'art_menu'), W, H);
    this.tweens.add({ targets: bg, scale: bg.scale * 1.04, duration: 14000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const veil = this.add.graphics();
    veil.fillGradientStyle(0x050d1c, 0x050d1c, 0x050d1c, 0x050d1c, 0.55, 0.55, 0.1, 0.1);
    veil.fillRect(0, 0, W, 260);
    veil.fillGradientStyle(0x050d1c, 0x050d1c, 0x050d1c, 0x050d1c, 0.1, 0.1, 0.7, 0.7);
    veil.fillRect(0, 460, W, 260);
    veil.fillStyle(0x050d1c, 0.35);
    veil.fillRoundedRect(W / 2 - 230, 250, 460, 310, 26);
    // destellos de flashes en la grada
    this.time.addEvent({
      delay: 160,
      loop: true,
      callback: () => {
        const f = this.add.image(Phaser.Math.Between(0, W), Phaser.Math.Between(60, 360), 'glow').setScale(0.22 * TS).setBlendMode(Phaser.BlendModes.ADD).setDepth(1);
        this.tweens.add({ targets: f, alpha: 0, scale: 0.05, duration: 260, onComplete: () => f.destroy() });
      }
    });

    // logotipo
    const mk = (s: string, y: number, size: number) => {
      const t = this.add
        .text(W / 2, y, s, { fontFamily: FONT_BOLD, fontSize: `${size}px`, color: '#e6ff3a', stroke: '#0a1426', strokeThickness: size / 6, resolution: RES, padding: { x: 10, y: 10 } })
        .setOrigin(0.5);
      const grd = t.context.createLinearGradient(0, 0, 0, t.height);
      grd.addColorStop(0.15, '#fbffb8');
      grd.addColorStop(0.55, '#e6ff3a');
      grd.addColorStop(0.9, '#8bc34a');
      t.setFill(grd);
      t.setShadow(0, size / 10, '#000000', 0, true, true);
      return t;
    };
    const t1 = mk('TOWER', 46, 54);
    const t2 = mk('PÁDEL', 144, 112);
    t1.setLetterSpacing(14);
    const ba = ballArt(this, 'normal', 74);
    const logoBall = this.add.image(W / 2 + 222, 62, ba.key).setScale(ba.scale).setAngle(-12);
    this.tweens.add({ targets: logoBall, y: 52, angle: 12, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    // secreto: 7 toques seguidos en la pelota abren el panel de códigos (para móvil)
    let taps = 0, lastTap = 0;
    logoBall.setInteractive({ useHandCursor: false }).on('pointerdown', () => {
      const now = this.time.now;
      taps = now - lastTap < 600 ? taps + 1 : 1;
      lastTap = now;
      this.tweens.add({ targets: logoBall, scale: ba.scale * 1.15, duration: 60, yoyo: true });
      if (taps >= 7) {
        taps = 0;
        openCheatPanel();
      }
    });
    this.tweens.add({ targets: [t1, t2], scale: 1.03, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const tag = txt(this, W / 2, 224, 'Defiende tu cristal en el circuito mundial', 20, '#ffffff', true).setOrigin(0.5);
    tag.setStroke('#0a1426', 5);

    const cx = W / 2;
    new Button(this, cx, 296, 400, 66, 'CIRCUITO MUNDIAL', 0x1e88e5, () => go(this, 'Circuit', { endless: false }), { size: 28 });
    new Button(this, cx, 374, 400, 60, 'Pachanga infinita', 0x43a047, () => go(this, 'Circuit', { endless: true }), { size: 24 });
    new Button(this, cx, 446, 400, 60, 'Jugadores y golpes', 0x8e24aa, () => go(this, 'Gallery'), { size: 24 });

    const order: Difficulty[] = ['amateur', 'pro', 'leyenda'];
    const diffBtn = new Button(this, cx - 102, 520, 196, 54, DIFF[save.difficulty].label, 0xf57c00, () => {
      save.difficulty = order[(order.indexOf(save.difficulty) + 1) % order.length];
      persist();
      diffBtn.label.setText(DIFF[save.difficulty].label);
    }, { size: 18, sub: 'Dificultad', subSize: 11 });
    const soundBtn = new Button(this, cx + 102, 520, 196, 54, save.sound ? 'Activado' : 'Silencio', 0x546e7a, () => {
      save.sound = !save.sound;
      persist();
      soundBtn.label.setText(save.sound ? 'Activado' : 'Silencio');
      sfx.click();
    }, { size: 18, sub: 'Sonido', subSize: 11 });

    const pill = this.add.graphics();
    pill.fillStyle(0x0a1426, 0.85);
    pill.fillRoundedRect(16, H - 52, 250, 38, 19);
    this.add.image(40, H - 33, 'star').setScale(0.7 * TS);
    txt(this, 60, H - 46, `Ranking: ${rankingPoints()} pts`, 20, '#ffd54f', true);
    let armed = false;
    const reset = new Button(this, W - 120, H - 34, 200, 40, 'Borrar progreso', 0x8e2b2b, () => {
      if (!armed) {
        armed = true;
        reset.label.setText('¿Seguro? Otra vez');
        return;
      }
      resetProgress();
      this.scene.restart();
    }, { size: 15 });
    txt(this, W / 2, H - 18, 'Parodia sin licencia oficial · nombres caricaturizados', 12, '#cfe3ff').setOrigin(0.5).setAlpha(0.7);
  }
}
