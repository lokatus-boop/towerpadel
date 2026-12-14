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

let gameRef: Phaser.Game | null = null;

/** Activa el código si `buf` termina en uno; devuelve si hubo alguno. */
function tryCodes(buf: string): boolean {
  for (const c of CODES) {
    if (!buf.endsWith(c.seq)) continue;
    save.cheats[c.key] = !save.cheats[c.key];
    persist();
    sfx.unlock();
    toast(save.cheats[c.key] ? c.on : c.off);
    // refrescar la pantalla actual (en partida solo el marcador, para no perderla)
    for (const s of gameRef?.scene.getScenes(true) ?? []) {
      const key = s.scene.key;
      if (key === 'Game') (s as unknown as { refreshHud(): void }).refreshHud();
      else if (key === 'Menu' || key === 'Circuit' || key === 'Gallery') s.scene.restart(s.scene.settings.data as object);
    }
    return true;
  }
  return false;
}

export function installCheats(game: Phaser.Game): void {
  gameRef = game;
  let buf = '';
  window.addEventListener('keydown', (ev) => {
    if ((ev.target as HTMLElement)?.tagName === 'INPUT') return;
    const k = ARROWS[ev.key] ?? (ev.key.length === 1 ? ev.key.toUpperCase() : '');
    if (!k) return;
    buf = (buf + k).slice(-16);
    if (tryCodes(buf)) buf = '';
  });
}

const PAD: Record<string, string> = { '↑': 'U', '↓': 'D', '←': 'L', '→': 'R' };

/** Panel secreto para meter los códigos con el dedo (móvil/tablet). */
export function openCheatPanel(): void {
  if (document.getElementById('cheat-panel')) return;
  const wrap = document.createElement('div');
  wrap.id = 'cheat-panel';
  wrap.style.cssText =
    'position:fixed;inset:0;z-index:9998;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.6);font-family:"Lilita One",sans-serif';
  const box = document.createElement('div');
  box.style.cssText =
    'background:#0a1426;border:4px solid #e6ff3a;border-radius:16px;padding:18px 20px;width:min(440px,90vw);text-align:center;color:#e6ff3a;box-shadow:0 12px 40px rgba(0,0,0,.7)';
  const title = document.createElement('div');
  title.textContent = 'INTRODUCE CÓDIGO';
  title.style.cssText = 'font-size:26px;letter-spacing:3px;text-shadow:3px 3px 0 #000;margin-bottom:12px';
  const input = document.createElement('input');
  input.autocapitalize = 'characters';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.style.cssText =
    'width:100%;box-sizing:border-box;font:24px "Lilita One",sans-serif;letter-spacing:3px;text-transform:uppercase;text-align:center;padding:10px;border-radius:10px;border:3px solid #33415c;background:#06101e;color:#fff;outline:none';
  const btn = (label: string, bg: string, fn: () => void): HTMLButtonElement => {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = `font:22px "Lilita One",sans-serif;color:#fff;background:${bg};border:none;border-radius:10px;padding:10px 0;min-width:52px;flex:1;box-shadow:0 4px 0 rgba(0,0,0,.45);cursor:pointer;touch-action:manipulation`;
    b.addEventListener('click', fn);
    return b;
  };
  const row = (els: HTMLElement[]): HTMLDivElement => {
    const r = document.createElement('div');
    r.style.cssText = 'display:flex;gap:8px;margin-top:10px';
    els.forEach((e) => r.appendChild(e));
    return r;
  };
  const add = (ch: string) => () => {
    input.value += ch;
  };
  const close = () => wrap.remove();
  const ok = () => {
    const v = input.value.toUpperCase().replace(/\s+/g, '');
    const norm = [...v].map((ch) => PAD[ch] ?? ch).join('');
    if (tryCodes(norm)) close();
    else {
      toast('CÓDIGO INCORRECTO');
      input.value = '';
    }
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') ok();
    if (e.key === 'Escape') close();
  });
  box.append(
    title,
    input,
    row(['↑', '↓', '←', '→', 'B', 'A'].map((c) => btn(c, '#1e88e5', add(c)))),
    row([btn('Borrar', '#546e7a', () => (input.value = '')), btn('Cancelar', '#c62828', close), btn('OK', '#43a047', ok)])
  );
  wrap.appendChild(box);
  wrap.addEventListener('click', (e) => e.target === wrap && close());
  // que los toques del panel no lleguen al juego que hay debajo
  for (const ev of ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchstart', 'touchend']) wrap.addEventListener(ev, (e) => e.stopPropagation());
  document.body.appendChild(wrap);
}
