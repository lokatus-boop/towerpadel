// Trucos al estilo de los juegos de toda la vida: se teclean en cualquier pantalla.
// Repetir un código lo desactiva.
import Phaser from 'phaser';
import { save, persist } from './save';
import { sfx } from './audio';

type CheatKey = keyof typeof save.cheats;

const CODES: { seq: string; key: CheatKey; on: string; off: string }[] = [
  { seq: 'UUDDLRLRBA', key: 'torneos', on: '¡TODOS LOS TORNEOS ABIERTOS!', off: 'Torneos: vuelta a la normalidad' },
  { seq: 'FICHAJES', key: 'jugadores', on: '¡TODOS LOS JUGADORES FICHADOS!', off: 'Jugadores: vuelta a la normalidad' },
  { seq: 'PASTAGANSA', key: 'pasta', on: '¡DINERO INFINITO!', off: 'Dinero: vuelta a la normalidad' }
];
const ARROWS: Record<string, string> = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R' };

function toast(text: string): void {
  const el = document.createElement('div');
  el.textContent = text;
  el.style.cssText =
    'position:fixed;left:50%;top:14%;transform:translateX(-50%) scale(0.6);z-index:9999;pointer-events:none;' +
    'font:28px "Lilita One",sans-serif;color:#e6ff3a;background:#0a1426;border:4px solid #e6ff3a;border-radius:14px;' +
    'padding:12px 26px;letter-spacing:2px;text-shadow:3px 3px 0 #000;box-shadow:0 0 0 4px #0a1426,0 10px 30px rgba(0,0,0,.6);' +
    'transition:transform .18s cubic-bezier(.3,1.6,.6,1),opacity .4s;opacity:1';
  document.body.appendChild(el);
  requestAnimationFrame(() => (el.style.transform = 'translateX(-50%) scale(1)'));
  setTimeout(() => (el.style.opacity = '0'), 1800);
  setTimeout(() => el.remove(), 2300);
}

export function installCheats(game: Phaser.Game): void {
  let buf = '';
  window.addEventListener('keydown', (ev) => {
    const k = ARROWS[ev.key] ?? (ev.key.length === 1 ? ev.key.toUpperCase() : '');
    if (!k) return;
    buf = (buf + k).slice(-16);
    for (const c of CODES) {
      if (!buf.endsWith(c.seq)) continue;
      buf = '';
      save.cheats[c.key] = !save.cheats[c.key];
      persist();
      sfx.unlock();
      toast(save.cheats[c.key] ? c.on : c.off);
      // refrescar la pantalla actual (en partida solo el marcador, para no perderla)
      for (const s of game.scene.getScenes(true)) {
        const key = s.scene.key;
        if (key === 'Game') (s as unknown as { refreshHud(): void }).refreshHud();
        else if (key === 'Menu' || key === 'Circuit' || key === 'Gallery') s.scene.restart(s.scene.settings.data as object);
      }
    }
  });
}
