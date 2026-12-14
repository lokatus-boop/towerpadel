// Renderizado nítido: el lienzo se crea a 2x en pantallas grandes y cada escena
// hace zoom de cámara, así que el mundo lógico sigue siendo 1280x720.
import Phaser from 'phaser';

export const W = 1280;
export const H = 720;

function pickRes(): number {
  const px = Math.max(window.innerWidth, window.innerHeight) * (window.devicePixelRatio || 1);
  return px > 1500 ? 2 : 1;
}

export const RES = pickRes();
/** Las texturas vectoriales se rasterizan a 2x: escala base para mostrarlas a tamaño lógico. */
export const TS = 0.5;

export function setupCamera(scene: Phaser.Scene): void {
  const cam = scene.cameras.main;
  cam.setZoom(RES);
  cam.centerOn(W / 2, H / 2);
  cam.fadeIn(250, 6, 18, 31);
}

export function go(scene: Phaser.Scene, key: string, data?: object): void {
  const cam = scene.cameras.main;
  scene.input.enabled = false;
  cam.fadeOut(200, 6, 18, 31);
  cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => scene.scene.start(key, data));
}

/** Convierte un Graphics estático en una textura (a 2x) para no re-teselarlo cada frame. */
export function bake(scene: Phaser.Scene, g: Phaser.GameObjects.Graphics, depth = 0): Phaser.GameObjects.RenderTexture {
  const rt = scene.add.renderTexture(0, 0, W * 2, H * 2).setOrigin(0).setScale(0.5).setDepth(depth);
  g.setScale(2);
  rt.draw(g, 0, 0);
  g.destroy();
  return rt;
}
