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
  setupMobile(game);
  // acceso para pruebas automáticas
  (window as unknown as { __game: Phaser.Game }).__game = game;
}

/** En el navegador del móvil: pantalla completa y horizontal al primer toque. */
function setupMobile(game: Phaser.Game): void {
  const refit = () => setTimeout(() => game.scale.refresh(), 120);
  window.addEventListener('resize', refit);
  window.addEventListener('orientationchange', refit);
  document.addEventListener('fullscreenchange', refit);
  const native = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();
  const touch = matchMedia('(pointer: coarse)').matches;
  if (native || !touch || !document.documentElement.requestFullscreen) return;
  const goFull = () => {
    if (document.fullscreenElement) return;
    document.documentElement
      .requestFullscreen({ navigationUI: 'hide' })
      .then(() => (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.('landscape'))
      .catch(() => {
        /* el navegador no lo permite: seguimos en ventana */
      });
  };
  // cada toque vuelve a pedirla si el jugador salió de pantalla completa
  window.addEventListener('pointerup', goFull);
}

void start();
