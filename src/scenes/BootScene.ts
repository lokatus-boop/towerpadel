import Phaser from 'phaser';
import { queueArt, queueIllustrations } from '../systems/art';
import { setupCamera } from '../systems/view';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    setupCamera(this);
    const g = this.add.graphics();
    const t = this.add.text(640, 330, 'TOWER PÁDEL', { fontFamily: '"Lilita One", Arial', fontSize: '56px', color: '#e6ff3a' }).setOrigin(0.5);
    t.setResolution(2);
    this.load.on('progress', (p: number) => {
      g.clear();
      g.fillStyle(0x0a1426, 1);
      g.fillRoundedRect(440, 390, 400, 18, 9);
      g.fillStyle(0xe6ff3a, 1);
      g.fillRoundedRect(443, 393, 394 * p, 12, 6);
    });
    queueArt(this);
    queueIllustrations(this);
  }

  create(): void {
    this.scene.start('Menu');
  }
}
