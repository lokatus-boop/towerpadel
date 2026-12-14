import Phaser from 'phaser';
import { Button, txt, FONT_BOLD } from '../systems/ui';
import { save, persist, DIFF, Difficulty, rankingPoints, resetProgress } from '../systems/save';
import { sfx } from '../systems/audio';
import { setupCamera, go, TS, RES, bake } from '../systems/view';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(): void {
    setupCamera(this);
    this.input.enabled = true;
    const W = 1280, H = 720;
    const g = this.add.graphics();
    // cielo nocturno
    g.fillGradientStyle(0x0a1a3d, 0x0a1a3d, 0x2a1b55, 0x2a1b55, 1);
    g.fillRect(0, 0, W, 300);
    // gradas con público
    const rnd = new Phaser.Math.RandomDataGenerator(['menu']);
    const cols = [0xff5252, 0xffd740, 0x40c4ff, 0xffffff, 0x69f0ae, 0xff80ab, 0xffab40, 0xb388ff];
    for (let row = 0; row < 14; row++) {
      const y = 120 + row * 14;
      const dim = 0.35 + row * 0.045;
      g.fillStyle(0x141c33, 1);
      g.fillRect(0, y + 4, W, 10);
      for (let x = 4 + (row % 2) * 6; x < W; x += 12) {
        if (rnd.frac() < 0.1) continue;
        const c = Phaser.Display.Color.IntegerToColor(rnd.pick(cols));
        g.fillStyle(Phaser.Display.Color.GetColor(c.red * dim, c.green * dim, c.blue * dim), 1);
        g.fillCircle(x, y + 2, 4.2);
      }
    }
    g.fillStyle(0x0a1426, 1);
    g.fillRect(0, 312, W, 18);
    // pista en perspectiva
    const vx = W / 2;
    const persp = (u: number, v: number) => {
      // u: -1..1 a lo ancho, v: 0 (fondo) .. 1 (frente)
      const y = 330 + v * v * 420;
      const half = 330 + v * 520;
      return new Phaser.Math.Vector2(vx + u * half, y);
    };
    const quad = (u0: number, v0: number, u1: number, v1: number, color: number, a = 1) => {
      const p = [persp(u0, v0), persp(u1, v0), persp(u1, v1), persp(u0, v1)];
      g.fillStyle(color, a);
      g.fillPoints(p, true);
    };
    quad(-1.15, 0, 1.15, 1, 0x1b2a3a);
    quad(-1, 0.03, 1, 1, 0x1d63b8);
    for (let i = 0; i < 10; i++) if (i % 2) quad(-1 + i * 0.2, 0.03, -1 + (i + 1) * 0.2, 1, 0xffffff, 0.04);
    g.lineStyle(3, 0xffffff, 0.9);
    const ln = (u0: number, v0: number, u1: number, v1: number) => {
      const a = persp(u0, v0), b = persp(u1, v1);
      g.lineBetween(a.x, a.y, b.x, b.y);
    };
    ln(-1, 0.03, 1, 0.03);
    ln(-1, 0.03, -1, 1);
    ln(1, 0.03, 1, 1);
    ln(-1, 0.2, 1, 0.2);
    ln(0, 0.2, 0, 1);
    // red
    const n0 = persp(-1.08, 0.42), n1 = persp(1.08, 0.42);
    g.fillStyle(0x000000, 0.3);
    g.fillRect(n0.x, n0.y + 4, n1.x - n0.x, 8);
    g.fillStyle(0x0d0d0d, 0.85);
    g.fillRect(n0.x, n0.y - 34, n1.x - n0.x, 34);
    g.lineStyle(1, 0x555555, 0.8);
    for (let x = n0.x; x < n1.x; x += 8) g.lineBetween(x, n0.y - 34, x, n0.y);
    for (let y = n0.y - 34; y < n0.y; y += 8) g.lineBetween(n0.x, y, n1.x, y);
    g.fillStyle(0xf5f5f5, 1);
    g.fillRect(n0.x, n0.y - 38, n1.x - n0.x, 5);
    g.fillStyle(0x263238, 1);
    g.fillRect(n0.x - 6, n0.y - 44, 8, 46);
    g.fillRect(n1.x - 2, n0.y - 44, 8, 46);
    // cristales laterales
    g.fillStyle(0x9be7ff, 0.1);
    g.fillPoints([persp(-1.12, 0), persp(-1.12, 1), new Phaser.Math.Vector2(persp(-1.12, 1).x, 150), new Phaser.Math.Vector2(persp(-1.12, 0).x, 230)], true);
    g.fillPoints([persp(1.12, 0), persp(1.12, 1), new Phaser.Math.Vector2(persp(1.12, 1).x, 150), new Phaser.Math.Vector2(persp(1.12, 0).x, 230)], true);
    bake(this, g);

    // focos
    for (const [x, ang] of [[120, 0.35], [W - 120, -0.35], [420, 0.1], [W - 420, -0.1]] as [number, number][]) {
      const beam = this.add.graphics({ x, y: -20 }).setBlendMode(Phaser.BlendModes.ADD);
      beam.fillStyle(0xfff3c4, 0.09);
      beam.fillTriangle(0, 0, -130, 760, 130, 760);
      beam.fillStyle(0xfff3c4, 0.06);
      beam.fillTriangle(0, 0, -60, 760, 60, 760);
      beam.setRotation(ang);
      this.tweens.add({ targets: beam, rotation: ang + (ang > 0 ? -0.12 : 0.12), duration: 3200 + Math.random() * 1500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      this.add.image(x, 8, 'glow').setScale(1.6 * TS).setBlendMode(Phaser.BlendModes.ADD).setTint(0xfff3c4);
    }
    // destellos de flashes en la grada
    this.time.addEvent({
      delay: 140,
      loop: true,
      callback: () => {
        const f = this.add.image(Phaser.Math.Between(0, W), Phaser.Math.Between(120, 300), 'glow').setScale(0.25 * TS).setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({ targets: f, alpha: 0, scale: 0.05, duration: 260, onComplete: () => f.destroy() });
      }
    });

    // jugadores peloteando
    const left = this.add.image(250, 600, 'p_tapon').setScale(1.35);
    const right = this.add.image(W - 250, 600, 'p_josemariposa').setScale(1.35).setFlipX(true);
    const rl = this.add.image(320, 606, 'r_tapon').setScale(1.2).setOrigin(0.5, 0.9).setAngle(30);
    const rr = this.add.image(W - 320, 606, 'r_josemariposa').setScale(1.2).setOrigin(0.5, 0.9).setAngle(-30);
    for (const p of [left, right]) this.tweens.add({ targets: p, scaleY: 1.39, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const shadow = this.add.image(320, 690, 'bshadow').setScale(0.6 * TS);
    const ball = this.add.image(330, 520, 'ball_normal').setScale(1.4 * TS);
    const trail = this.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    const hist: Phaser.Math.Vector2[] = [];
    this.events.on('update', () => {
      hist.unshift(new Phaser.Math.Vector2(ball.x, ball.y));
      if (hist.length > 10) hist.pop();
      trail.clear();
      hist.forEach((p, i) => {
        trail.fillStyle(0xeaff6a, 0.25 * (1 - i / 10));
        trail.fillCircle(p.x, p.y, 9 * (1 - i / 12));
      });
      shadow.x = ball.x;
    });
    const rally = () => {
      const toRight = ball.x < W / 2;
      const tx = toRight ? W - 330 : 330;
      this.tweens.add({ targets: toRight ? rl : rr, angle: toRight ? 100 : -100, duration: 110, yoyo: true });
      sfx.pock();
      this.tweens.add({ targets: ball, x: tx, duration: 1500, ease: 'Linear', onComplete: rally });
      this.tweens.add({ targets: ball, y: 300, duration: 750, ease: 'Quad.easeOut', yoyo: true });
      this.tweens.add({ targets: ball, angle: ball.angle + 900, duration: 1500 });
      this.tweens.add({ targets: shadow, scale: 0.3 * TS, alpha: 0.5, duration: 750, yoyo: true });
    };
    this.time.delayedCall(400, rally);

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
    const t1 = mk('TOWER', 62, 58);
    const t2 = mk('PÁDEL', 138, 112);
    t1.setLetterSpacing(14);
    const logoBall = this.add.image(W / 2 + 230, 88, 'ball_normal').setScale(2.8 * TS);
    this.tweens.add({ targets: logoBall, angle: 360, duration: 4000, repeat: -1 });
    this.tweens.add({ targets: [t1, t2], scale: 1.03, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const tag = txt(this, W / 2, 212, 'Defiende tu cristal en el circuito mundial', 20, '#ffffff', true).setOrigin(0.5);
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
