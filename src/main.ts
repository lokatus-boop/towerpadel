import Phaser from 'phaser';
import '@fontsource/lilita-one/latin-400.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-900.css';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { CircuitScene } from './scenes/CircuitScene';
import { GalleryScene } from './scenes/GalleryScene';
import { GameScene } from './scenes/GameScene';
import { RES, W, H } from './systems/view';
import { installCheats } from './systems/cheats';

async function start(): Promise<void> {
  try {
    await Promise.all([document.fonts.load('40px "Lilita One"'), document.fonts.load('700 16px Nunito'), document.fonts.load('900 16px Nunito')]);
  } catch {
    /* seguimos con fuentes del sistema */
  }
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: W * RES,
    height: H * RES,
    backgroundColor: '#06121f',
    antialias: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    input: { activePointers: 2 },
    scene: [BootScene, MenuScene, CircuitScene, GalleryScene, GameScene]
  });
  installCheats(game);
  // acceso para pruebas automáticas
  (window as unknown as { __game: Phaser.Game }).__game = game;
}

void start();
