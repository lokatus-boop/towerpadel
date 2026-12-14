import Phaser from 'phaser';
import { makeTextures } from '../systems/art';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    makeTextures(this);
    this.scene.start('Menu');
  }
}
