// Ilustración vectorial (SVG) de jugadores, palas, bolas, pistas y decorado.
// Se rasteriza a 2x al arrancar y se usa como textura normal de Phaser.
import { Look } from '../data/players';

export const OL = '#18203a'; // color de contorno
const SW = 1.4; // grosor de contorno

export function hx(c: number): string {
  return '#' + c.toString(16).padStart(6, '0');
}

export function mix(c: number, f: number): string {
  // f > 1 aclara hacia blanco, f < 1 oscurece
  let r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
  if (f >= 1) {
    const t = Math.min(1, f - 1);
    r += (255 - r) * t;
    g += (255 - g) * t;
    b += (255 - b) * t;
  } else {
    r *= f;
    g *= f;
    b *= f;
  }
  return '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
}

export function svgDoc(w: number, h: number, body: string, scale = 2): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w * scale}" height="${h * scale}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
}

let uid = 0;
const id = (p: string) => `${p}${uid++}`;

function lin(gid: string, a: string, b: string, x2 = 1, y2 = 1): string {
  return `<linearGradient id="${gid}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
}
function rad(gid: string, a: string, b: string, cx = 0.38, cy = 0.32, r = 0.8): string {
  return `<radialGradient id="${gid}" cx="${cx}" cy="${cy}" r="${r}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`;
}

// ------------------------------------------------------------------ Jugador
export const PW = 64;
export const PH = 80;

export function playerSvg(L: Look, silhouette = false): string {
  const S = (c: number, f: number) => (silhouette ? (f > 1 ? '#3a4458' : '#262e3e') : mix(c, f));
  const g = { sh: id('sh'), sk: id('sk'), hr: id('hr'), pt: id('pt'), sho: id('so') };
  const skinL = S(L.skin, 1.12), skinD = S(L.skin, 0.82), skin = S(L.skin, 1);
  const hairL = S(L.hair, 1.35), hairD = S(L.hair, 0.75);
  const band = S(L.band, 1), bandD = S(L.band, 0.75);
  const defs = `<defs>${lin(g.sh, S(L.shirt, 1.25), S(L.shirt, 0.72))}${rad(g.sk, skinL, skinD)}${lin(g.hr, hairL, hairD, 0.4, 1)}${lin(g.pt, S(L.shorts, 1.2), S(L.shorts, 0.7))}${lin(g.sho, '#ffffff', '#c9d3e0', 0, 1)}</defs>`;
  const o = `stroke="${OL}" stroke-width="${SW}" stroke-linejoin="round"`;
  const p: string[] = [defs];
  // sombra
  p.push(`<ellipse cx="32" cy="75" rx="19" ry="4.6" fill="#000" opacity="0.32"/>`);
  // pelo largo / coleta (detrás de la cabeza)
  if (L.style === 'long') p.push(`<path d="M16.5 19 Q16 4 32 4 Q48 4 47.5 19 L48 36 Q44 40 40.5 35 L40 27 H24 L23.5 35 Q20 40 16 36 Z" fill="url(#${g.hr})" ${o}/>`);
  if (L.style === 'pony') p.push(`<path d="M42 11 Q55 11 55 25 Q55 34 49 39 Q51 29 45 24 Z" fill="url(#${g.hr})" ${o}/><circle cx="45.5" cy="13.5" r="2.6" fill="${band}" ${o}/>`);
  // piernas
  p.push(`<rect x="23" y="54" width="7" height="15" rx="3.2" fill="url(#${g.sk})" ${o}/>`);
  p.push(`<rect x="34" y="54" width="7" height="15" rx="3.2" fill="url(#${g.sk})" ${o}/>`);
  p.push(`<rect x="23.6" y="63" width="5.8" height="4" fill="${silhouette ? '#30394b' : '#ffffff'}"/><rect x="34.6" y="63" width="5.8" height="4" fill="${silhouette ? '#30394b' : '#ffffff'}"/>`);
  // zapatillas
  const shoe = (x: number, flip: number) =>
    `<path d="M${x} 72.5 Q${x} 67 ${x + 4 * flip} 67 H${x + 8 * flip} Q${x + 10 * flip} 67 ${x + 10 * flip} 70.5 V72 Q${x + 10 * flip} 73.6 ${x + 8.5 * flip} 73.6 H${x + 1.5 * flip} Q${x} 73.6 ${x} 72.5 Z" fill="url(#${g.sho})" ${o}/><path d="M${x + 2.5 * flip} 70.2 H${x + 8 * flip}" stroke="${S(L.racket, 1)}" stroke-width="1.6" stroke-linecap="round"/>`;
  p.push(shoe(21, 1), shoe(43, -1));
  // pantalón o falda
  if (L.style === 'pony')
    p.push(`<path d="M20.5 46 H43.5 L47 57.5 Q32 61 17 57.5 Z" fill="url(#${g.pt})" ${o}/><path d="M26 47 L25 58 M32 47 V59 M38 47 L39 58" stroke="${S(L.shorts, 0.6)}" stroke-width="0.8"/>`);
  else
    p.push(`<path d="M20.5 46 H43.5 L45 57 Q39.5 58.5 34 57 L32 52 L30 57 Q24.5 58.5 19 57 Z" fill="url(#${g.pt})" ${o}/><path d="M21 49 H43" stroke="${S(L.shorts, 1.45)}" stroke-width="1.2" opacity="0.6"/>`);
  // brazo izquierdo (colgando)
  p.push(`<path d="M17.5 36 Q12.5 43 14.5 51" fill="none" stroke="${OL}" stroke-width="7.6" stroke-linecap="round"/><path d="M17.5 36 Q12.5 43 14.5 51" fill="none" stroke="${skin}" stroke-width="5" stroke-linecap="round"/>`);
  p.push(`<rect x="11.6" y="46" width="6" height="3.4" rx="1.2" fill="${band}" stroke="${OL}" stroke-width="1" stroke-linejoin="round"/>`);
  // brazo derecho (hacia la pala)
  p.push(`<path d="M46 35.5 Q52 38 53.5 45" fill="none" stroke="${OL}" stroke-width="7.6" stroke-linecap="round"/><path d="M46 35.5 Q52 38 53.5 45" fill="none" stroke="${skin}" stroke-width="5" stroke-linecap="round"/>`);
  p.push(`<rect x="50.4" y="40.5" width="6" height="3.4" rx="1.2" fill="${band}" stroke="${OL}" stroke-width="1" stroke-linejoin="round" transform="rotate(-20 53.4 42.2)"/>`);
  // torso
  p.push(`<path d="M19.5 32.5 Q32 26.5 44.5 32.5 L46 48 Q32 51.5 18 48 Z" fill="url(#${g.sh})" ${o}/>`);
  p.push(`<path d="M19.6 32.6 Q14.5 34 13.6 40.5 L19.2 41.6 Z" fill="${S(L.shirt, 0.9)}" ${o}/><path d="M44.4 32.6 Q49.5 34 50.4 40.5 L44.8 41.6 Z" fill="${S(L.shirt, 0.9)}" ${o}/>`);
  p.push(`<path d="M19 40.5 Q32 44.5 45.4 40.5" fill="none" stroke="${S(L.band, 1)}" stroke-width="2.4" opacity="0.9"/>`);
  p.push(`<path d="M27.5 30.2 L32 35.5 L36.5 30.2" fill="${skin}" stroke="${OL}" stroke-width="1" stroke-linejoin="round"/>`);
  p.push(`<circle cx="38.5" cy="36.8" r="2.2" fill="${S(L.racket, 1.2)}" stroke="${OL}" stroke-width="0.8"/>`);
  p.push(`<path d="M22 34 Q24 38 22.5 45" stroke="#ffffff" stroke-width="1.6" fill="none" opacity="${silhouette ? 0 : 0.3}" stroke-linecap="round"/>`);
  // orejas y cabeza
  p.push(`<circle cx="17.8" cy="20.5" r="3.4" fill="${skin}" ${o}/><circle cx="46.2" cy="20.5" r="3.4" fill="${skin}" ${o}/>`);
  p.push(`<circle cx="32" cy="19" r="14.6" fill="url(#${g.sk})" ${o}/>`);
  // pelo / gorra
  switch (L.style) {
    case 'short':
    case 'long':
    case 'pony':
      p.push(`<path d="M17.4 18.5 Q16.8 4.2 32 4.2 Q47.2 4.2 46.6 18.5 Q44 12.4 38.5 11.6 Q33 15 23.5 12.6 Q19.4 13.8 17.4 18.5 Z" fill="url(#${g.hr})" ${o}/>`);
      p.push(`<path d="M24 7.5 Q30 5.2 36 6.8" stroke="${hairL}" stroke-width="1.6" fill="none" stroke-linecap="round" opacity="0.8"/>`);
      break;
    case 'curly':
      for (const [x, y, r] of [[20, 13, 5], [25, 8.5, 5.5], [32, 6.5, 6], [39, 8.5, 5.5], [44, 13, 5]])
        p.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${g.hr})" ${o}/>`);
      break;
    case 'mohawk':
      p.push(`<path d="M18 17 Q18.5 10 24 8.6 L40 8.6 Q45.5 10 46 17 Q40 13.5 32 13.5 Q24 13.5 18 17 Z" fill="${hairD}" opacity="0.55"/>`);
      p.push(`<path d="M27.5 13 Q26 1 32 -1 Q38 1 36.5 13 Z" fill="url(#${g.hr})" ${o}/>`);
      break;
    case 'bald':
      p.push(`<path d="M17.6 21 Q17.4 15.5 20 13.5 L21 22 Z M46.4 21 Q46.6 15.5 44 13.5 L43 22 Z" fill="url(#${g.hr})" stroke="${OL}" stroke-width="1" stroke-linejoin="round"/>`);
      p.push(`<ellipse cx="26.5" cy="9.5" rx="5.5" ry="2.6" fill="#ffffff" opacity="${silhouette ? 0 : 0.45}" transform="rotate(-18 26.5 9.5)"/>`);
      break;
    case 'cap':
      p.push(`<path d="M17.2 17.6 Q17.2 3.6 32 3.6 Q46.8 3.6 46.8 17.6 Z" fill="${band}" ${o}/>`);
      p.push(`<path d="M22 8.6 Q32 3 42 8.6" stroke="#ffffff" stroke-width="1.4" fill="none" opacity="0.5"/>`);
      p.push(`<path d="M29 15.4 Q42 12.5 52.5 17.2 Q44 21 29.5 18.4 Z" fill="${bandD}" ${o}/>`);
      p.push(`<circle cx="32" cy="4.4" r="1.7" fill="${bandD}" stroke="${OL}" stroke-width="0.8" stroke-linejoin="round"/>`);
      break;
  }
  // cinta
  if (L.style !== 'cap') {
    p.push(`<path d="M17.6 13.6 Q32 7.4 46.4 13.6 L46.6 17.6 Q32 11.6 17.4 17.6 Z" fill="${band}" stroke="${OL}" stroke-width="1.1" stroke-linejoin="round"/>`);
    p.push(`<path d="M17.8 15.5 L11 13 L12.8 18.4 Z" fill="${bandD}" stroke="${OL}" stroke-width="1" stroke-linejoin="round"/>`);
  }
  if (!silhouette) {
    // barba
    if (L.beard)
      p.push(`<path d="M18.2 20.5 Q18.6 33.8 32 33.8 Q45.4 33.8 45.8 20.5 Q43.6 27.4 39 27.4 Q35.6 24.8 32 24.8 Q28.4 24.8 25 27.4 Q20.4 27.4 18.2 20.5 Z" fill="url(#${g.hr})" stroke="${OL}" stroke-width="1"/>`);
    // cejas
    p.push(`<path d="M23.4 15.8 Q26.4 14.2 29.2 15.6" stroke="${hairD}" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M34.8 15.6 Q37.6 14.2 40.6 15.8" stroke="${hairD}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`);
    // ojos
    for (const x of [26.4, 37.6]) {
      p.push(`<ellipse cx="${x}" cy="20.2" rx="3" ry="3.5" fill="#ffffff" stroke="${OL}" stroke-width="0.9"/>`);
      p.push(`<circle cx="${x + 0.9}" cy="20.7" r="2" fill="#2b1c14"/><circle cx="${x + 1.6}" cy="19.7" r="0.8" fill="#ffffff"/>`);
    }
    // nariz, mejillas y boca
    p.push(`<path d="M32 22.6 Q33.6 24.6 31.8 25.4" stroke="${skinD}" stroke-width="1.1" fill="none" stroke-linecap="round"/>`);
    p.push(`<ellipse cx="22.4" cy="25" rx="2.6" ry="1.5" fill="#ff7b7b" opacity="0.4"/><ellipse cx="41.6" cy="25" rx="2.6" ry="1.5" fill="#ff7b7b" opacity="0.4"/>`);
    p.push(`<path d="M27.6 27 Q32 31.4 36.6 26.6 Q32 28.4 27.6 27 Z" fill="#7a2730" stroke="${OL}" stroke-width="0.8" stroke-linejoin="round"/><path d="M29 27.5 Q32 28.6 35.2 27.3 L35 28.3 Q32 29.4 29.3 28.4 Z" fill="#ffffff"/>`);
  }
  return svgDoc(PW, PH, p.join(''));
}

// ------------------------------------------------------------------ Pala
export const RW = 28;
export const RH = 46;

export function racketSvg(color: number): string {
  const f = id('rf');
  return svgDoc(
    RW,
    RH,
    `<defs>${rad(f, mix(color, 1.45), mix(color, 0.85), 0.35, 0.3, 0.85)}</defs>
    <rect x="11" y="28" width="6" height="16" rx="2.6" fill="#2a2a33" stroke="${OL}" stroke-width="${SW}"/>
    <path d="M11.6 31 L16.4 33 M11.6 34.5 L16.4 36.5 M11.6 38 L16.4 40" stroke="#ffffff" stroke-width="1" opacity="0.55"/>
    <path d="M14 1.8 C25 1.8 26.4 10 26.4 16.4 C26.4 24.6 20.4 30 14 31.2 C7.6 30 1.6 24.6 1.6 16.4 C1.6 10 3 1.8 14 1.8 Z" fill="${mix(color, 0.55)}" stroke="${OL}" stroke-width="${SW}"/>
    <path d="M14 4 C22.8 4 24.2 10.6 24.2 16.4 C24.2 23.2 19.4 27.6 14 28.6 C8.6 27.6 3.8 23.2 3.8 16.4 C3.8 10.6 5.2 4 14 4 Z" fill="url(#${f})"/>
    <g fill="#000" opacity="0.28">${[0, 1, 2, 3, 4].map((r) => [0, 1, 2, 3, 4].map((c) => (Math.abs(r - 2) + Math.abs(c - 2) <= 3 ? `<circle cx="${6.8 + c * 3.6}" cy="${8.6 + r * 3.6}" r="0.95"/>` : '')).join('')).join('')}</g>
    <path d="M12.2 25.6 L14 28.2 L15.8 25.6 Z" fill="#000" opacity="0.45"/>
    <path d="M6.6 9.4 Q12 4.6 18 5.4" stroke="#ffffff" stroke-width="1.6" fill="none" opacity="0.6" stroke-linecap="round"/>`
  );
}

// ------------------------------------------------------------------ Bolas
export interface BallStyle {
  r: number;
  a: string;
  b: string;
  seam: string;
  extra?: (c: number, r: number) => string;
}

export function ballSvg(s: BallStyle): string {
  const size = s.r * 2 + 6;
  const c = size / 2;
  const f = id('bf');
  const r = s.r;
  return svgDoc(
    size,
    size,
    `<defs>${rad(f, s.a, s.b, 0.36, 0.3, 0.85)}</defs>
    <circle cx="${c}" cy="${c}" r="${r}" fill="url(#${f})" stroke="${OL}" stroke-width="${Math.max(1, r * 0.1)}"/>
    <path d="M${c - r * 0.62} ${c - r * 0.78} Q${c + r * 0.15} ${c} ${c - r * 0.62} ${c + r * 0.78}" stroke="${s.seam}" stroke-width="${Math.max(1.1, r * 0.17)}" fill="none" stroke-linecap="round"/>
    <path d="M${c + r * 0.62} ${c - r * 0.78} Q${c - r * 0.15} ${c} ${c + r * 0.62} ${c + r * 0.78}" stroke="${s.seam}" stroke-width="${Math.max(1.1, r * 0.17)}" fill="none" stroke-linecap="round"/>
    ${s.extra ? s.extra(c, r) : ''}
    <ellipse cx="${c - r * 0.35}" cy="${c - r * 0.42}" rx="${r * 0.34}" ry="${r * 0.2}" fill="#ffffff" opacity="0.55" transform="rotate(-30 ${c - r * 0.35} ${c - r * 0.42})"/>`
  );
}

export const BALL_STYLES: Record<string, BallStyle> = {
  normal: { r: 10, a: '#f6ff8a', b: '#b9cc00', seam: '#ffffff' },
  mini: { r: 7, a: '#fbffb0', b: '#cddc39', seam: '#ffffff' },
  rapida: {
    r: 9,
    a: '#d4ff9a',
    b: '#5fd400',
    seam: '#ffffff',
    extra: (c, r) => `<path d="M${c - r * 0.2} ${c - r * 0.55} l${r * 0.5} 0 l-${r * 0.35} ${r * 0.45} l${r * 0.4} 0 l-${r * 0.75} ${r * 0.7} l${r * 0.2} -${r * 0.5} l-${r * 0.35} 0 z" fill="#fff59d" stroke="${OL}" stroke-width="0.7"/>`
  },
  pesada: {
    r: 12,
    a: '#e3ebf2',
    b: '#5f6f80',
    seam: '#37474f',
    extra: (c, r) =>
      `<circle cx="${c}" cy="${c}" r="${r * 0.78}" fill="none" stroke="#37474f" stroke-width="1.6" stroke-dasharray="3 2"/>` +
      [45, 135, 225, 315].map((a) => `<circle cx="${c + Math.cos((a * Math.PI) / 180) * r * 0.62}" cy="${c + Math.sin((a * Math.PI) / 180) * r * 0.62}" r="1.5" fill="#263238"/>`).join('')
  },
  racimo: {
    r: 12,
    a: '#ffe082',
    b: '#ff8f00',
    seam: '#ffffff',
    extra: (c, r) => [[-0.38, -0.25], [0.38, -0.25], [0, 0.4]].map(([dx, dy]) => `<circle cx="${c + dx * r}" cy="${c + dy * r}" r="${r * 0.3}" fill="#e65100" stroke="${OL}" stroke-width="0.8"/><circle cx="${c + dx * r - 1}" cy="${c + dy * r - 1}" r="${r * 0.1}" fill="#fff" opacity="0.6"/>`).join('')
  },
  efecto: {
    r: 10,
    a: '#ff9be0',
    b: '#c2187a',
    seam: '#7cf9ff',
    extra: (c, r) => `<path d="M${c} ${c} m-${r * 0.5} 0 a${r * 0.5} ${r * 0.5} 0 1 1 ${r * 0.5} ${r * 0.5} a${r * 0.3} ${r * 0.3} 0 1 1 -${r * 0.3} -${r * 0.3}" stroke="#ffffff" stroke-width="1.6" fill="none" stroke-linecap="round"/>`
  },
  gigante: {
    r: 19,
    a: '#fff59d',
    b: '#e0a800',
    seam: '#ffffff',
    extra: (c, r) => `<circle cx="${c}" cy="${c}" r="${r - 3}" fill="none" stroke="#8a6d00" stroke-width="1.2" opacity="0.5"/><text x="${c}" y="${c + 4}" font-family="Arial Black, Arial" font-weight="900" font-size="11" fill="#8a5a00" text-anchor="middle" opacity="0.8">XL</text>`
  }
};

export function bossSvg(): string {
  const w = 84, h = 84;
  const b = id('bb'), m = id('bm');
  return svgDoc(
    w,
    h,
    `<defs>${lin(b, '#78909c', '#263238', 0, 1)}${lin(m, '#ffecb3', '#ff6f00', 0, 1)}</defs>
    <ellipse cx="42" cy="78" rx="34" ry="6" fill="#000" opacity="0.35"/>
    <circle cx="16" cy="68" r="9" fill="#1c1c22" stroke="${OL}" stroke-width="1.6"/><circle cx="16" cy="68" r="3.5" fill="#9e9e9e"/>
    <circle cx="68" cy="68" r="9" fill="#1c1c22" stroke="${OL}" stroke-width="1.6"/><circle cx="68" cy="68" r="3.5" fill="#9e9e9e"/>
    <path d="M14 22 H70 L60 4 H24 Z" fill="#37474f" stroke="${OL}" stroke-width="1.6"/>
    ${[[30, 14], [42, 11], [54, 14], [36, 19], [48, 19]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.4" fill="#e6f53a" stroke="${OL}" stroke-width="1"/><path d="M${x - 3} ${y - 3.5} Q${x} ${y} ${x - 3} ${y + 3.5}" stroke="#fff" stroke-width="1" fill="none"/>`).join('')}
    <rect x="6" y="22" width="72" height="44" rx="10" fill="url(#${b})" stroke="${OL}" stroke-width="1.8"/>
    <path d="M6 54 H78 V58 Q78 66 70 66 H14 Q6 66 6 58 Z" fill="#ffc400" stroke="${OL}" stroke-width="1.4"/>
    ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M${10 + i * 10} 54 l6 0 l-6 12 l-6 0 z" fill="#212121" opacity="0.85"/>`).join('')}
    <rect x="12" y="27" width="60" height="9" rx="4" fill="#90a4ae" opacity="0.6"/>
    <circle cx="42" cy="44" r="13" fill="#212121" stroke="${OL}" stroke-width="1.6"/>
    <circle cx="42" cy="44" r="8.5" fill="#000"/><circle cx="42" cy="44" r="4" fill="url(#${m})"/>
    <path d="M14 34 L24 38" stroke="#ff1744" stroke-width="3.4" stroke-linecap="round"/><path d="M70 34 L60 38" stroke="#ff1744" stroke-width="3.4" stroke-linecap="round"/>
    <circle cx="19" cy="42" r="3" fill="#ff5252"/><circle cx="65" cy="42" r="3" fill="#ff5252"/>`
  );
}

// ------------------------------------------------------------------ Iconos
export const ICONS: Record<string, [number, number, string]> = {
  coin: [24, 24, `<circle cx="12" cy="12.6" r="10.4" fill="#b7791f" stroke="${OL}" stroke-width="1.3"/><circle cx="12" cy="11.4" r="9.4" fill="#ffd54f" stroke="${OL}" stroke-width="1.1"/><circle cx="12" cy="11.4" r="6.6" fill="none" stroke="#f59e0b" stroke-width="1.4"/><path d="M10.4 7.4 H13.6 V15.4 H10.4 Z" fill="#f59e0b"/><ellipse cx="8.6" cy="7.6" rx="2.6" ry="1.4" fill="#fff" opacity="0.6" transform="rotate(-35 8.6 7.6)"/>`],
  heart: [24, 22, `<path d="M12 20.4 C4 14.6 1.4 11.2 1.4 7.2 C1.4 3.8 4 1.6 6.8 1.6 C9 1.6 10.8 2.8 12 4.6 C13.2 2.8 15 1.6 17.2 1.6 C20 1.6 22.6 3.8 22.6 7.2 C22.6 11.2 20 14.6 12 20.4 Z" fill="#ff3d5a" stroke="${OL}" stroke-width="1.3"/><ellipse cx="7" cy="6.4" rx="2.6" ry="1.6" fill="#fff" opacity="0.6" transform="rotate(-30 7 6.4)"/>`],
  lock: [24, 28, `<path d="M6 13 V9 Q6 3 12 3 Q18 3 18 9 V13" fill="none" stroke="${OL}" stroke-width="5"/><path d="M6 13 V9 Q6 3 12 3 Q18 3 18 9 V13" fill="none" stroke="#b0bec5" stroke-width="2.6"/><rect x="2.6" y="12" width="18.8" height="14" rx="3.4" fill="#cfd8dc" stroke="${OL}" stroke-width="1.4"/><circle cx="12" cy="18" r="2" fill="${OL}"/><rect x="11.2" y="18.6" width="1.6" height="4" fill="${OL}"/>`],
  star: [34, 34, `<path d="M17 2.4 L21.3 11.6 L31.4 12.7 L23.9 19.6 L26 29.6 L17 24.5 L8 29.6 L10.1 19.6 L2.6 12.7 L12.7 11.6 Z" fill="#ffd54f" stroke="${OL}" stroke-width="1.6" stroke-linejoin="round"/><path d="M17 7 L19.6 12.8 L13 13.4 Z" fill="#fff" opacity="0.55"/>`],
  spark: [12, 12, `<circle cx="6" cy="6" r="5" fill="#ffffff"/>`],
  proj: [14, 14, `<circle cx="7" cy="7" r="5" fill="#ecff4a" stroke="${OL}" stroke-width="1"/><path d="M4.4 3.6 Q7.4 7 4.4 10.4" stroke="#fff" stroke-width="1" fill="none"/><path d="M9.6 3.6 Q6.6 7 9.6 10.4" stroke="#fff" stroke-width="1" fill="none"/>`],
  bshadow: [40, 16, `<defs><radialGradient id="bs"><stop offset="0" stop-color="#000" stop-opacity="0.45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs><ellipse cx="20" cy="8" rx="20" ry="8" fill="url(#bs)"/>`],
  glow: [64, 64, `<defs><radialGradient id="gl"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="0.35" stop-color="#fff" stop-opacity="0.45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><circle cx="32" cy="32" r="32" fill="url(#gl)"/>`],
  ring: [64, 64, `<circle cx="32" cy="32" r="29" fill="none" stroke="#ffffff" stroke-width="4"/>`],
  bubble: [10, 10, `<circle cx="5" cy="5" r="4" fill="#b2ff59" fill-opacity="0.55" stroke="#33691e" stroke-width="0.8"/><circle cx="3.6" cy="3.6" r="1" fill="#fff"/>`],
  flake: [12, 12, `<path d="M6 0.5 V11.5 M1.2 3.2 L10.8 8.8 M1.2 8.8 L10.8 3.2" stroke="#e1f5fe" stroke-width="1.6" stroke-linecap="round"/>`],
  crack: [90, 60, `<g stroke="#e0f7ff" stroke-width="1.6" fill="none" stroke-linecap="round"><path d="M45 30 L20 8 M45 30 L8 34 M45 30 L22 56 M45 30 L60 4 M45 30 L86 22 M45 30 L74 54 M45 30 L50 58"/><path d="M30 17 L24 30 L32 44 L52 46 L64 34 L58 16 Z" stroke-width="1"/></g>`],
  confetti: [8, 5, `<rect width="8" height="5" rx="1" fill="#ffffff"/>`]
};

// ------------------------------------------------------------------ Pista
export const CW = 200;
export const CH = 112;

export function courtSvg(color: number): string {
  const t = id('ct'), gl = id('gl');
  const x0 = 12, y0 = 10, w = 176, h = 92;
  const s1 = x0 + w * 0.15, s2 = x0 + w * 0.85, cx = x0 + w / 2, cy = y0 + h / 2;
  const stripes = Array.from({ length: 11 }, (_, i) => (i % 2 ? `<rect x="${x0 + i * 16}" y="${y0}" width="16" height="${h}" fill="#ffffff" opacity="0.05"/>` : '')).join('');
  const mesh = (x: number, y: number, ww: number, hh: number) => `<rect x="${x}" y="${y}" width="${ww}" height="${hh}" fill="url(#mesh)" opacity="0.9"/>`;
  return svgDoc(
    CW,
    CH,
    `<defs>${lin(t, mix(color, 1.12), mix(color, 0.88), 1, 1)}${lin(gl, '#e8fbff', '#7fdcff', 1, 0)}
      <pattern id="mesh" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 0 L3 3 M3 0 L0 3" stroke="#1e2a36" stroke-width="0.5"/></pattern></defs>
    <rect x="2" y="2" width="196" height="108" rx="6" fill="#28323e"/>
    <rect x="4" y="4" width="192" height="104" rx="5" fill="#3a4654"/>
    <rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="url(#${t})"/>
    ${stripes}
    <g stroke="#ffffff" stroke-width="1.6" fill="none" opacity="0.95">
      <path d="M${s1} ${y0} V${y0 + h} M${s2} ${y0} V${y0 + h} M${s1} ${cy} H${s2}"/>
    </g>
    <rect x="${cx - 1}" y="${y0 - 6}" width="2" height="${h + 12}" fill="#000" opacity="0.25" transform="translate(3 2)"/>
    <rect x="${cx - 1.4}" y="${y0 - 5}" width="2.8" height="${h + 10}" fill="#f5f5f5" stroke="${OL}" stroke-width="0.8"/>
    <path d="M${cx} ${y0} V${y0 + h}" stroke="#1b1b1b" stroke-width="0.6" stroke-dasharray="1 1"/>
    <rect x="${cx - 2.6}" y="${y0 - 7}" width="5.2" height="4" rx="1" fill="#263238"/><rect x="${cx - 2.6}" y="${y0 + h + 3}" width="5.2" height="4" rx="1" fill="#263238"/>
    <!-- cristales de fondo -->
    <rect x="${x0 - 4}" y="${y0 - 2}" width="4" height="${h + 4}" fill="url(#${gl})" opacity="0.85"/>
    <rect x="${x0 + w}" y="${y0 - 2}" width="4" height="${h + 4}" fill="url(#${gl})" opacity="0.85"/>
    <!-- laterales: cristal en los extremos y malla en el centro -->
    <rect x="${x0}" y="${y0 - 4}" width="${w * 0.2}" height="4" fill="url(#${gl})" opacity="0.8"/>
    <rect x="${x0 + w * 0.8}" y="${y0 - 4}" width="${w * 0.2}" height="4" fill="url(#${gl})" opacity="0.8"/>
    <rect x="${x0}" y="${y0 + h}" width="${w * 0.2}" height="4" fill="url(#${gl})" opacity="0.8"/>
    <rect x="${x0 + w * 0.8}" y="${y0 + h}" width="${w * 0.2}" height="4" fill="url(#${gl})" opacity="0.8"/>
    ${mesh(x0 + w * 0.2, y0 - 4, w * 0.6, 4)}${mesh(x0 + w * 0.2, y0 + h, w * 0.6, 4)}
    ${[x0 - 4, x0 + w * 0.2, x0 + w * 0.4, cx, x0 + w * 0.6, x0 + w * 0.8, x0 + w].map((x) => `<rect x="${x - 0.5}" y="${y0 - 5}" width="3" height="6" fill="#1c2530"/><rect x="${x - 0.5}" y="${y0 + h - 1}" width="3" height="6" fill="#1c2530"/>`).join('')}
    <path d="M${x0 + 4} ${y0 + 6} L${x0 + 30} ${y0 + 2}" stroke="#ffffff" stroke-width="3" opacity="0.08"/>
    ${[[6, 6], [194, 6], [6, 106], [194, 106]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2" fill="#fff9c4" stroke="${OL}" stroke-width="0.8"/>`).join('')}`
  );
}

// ------------------------------------------------------------------ Decorado
export const PROPS: Record<string, [number, number, string]> = {
  tree: [44, 44, `<circle cx="24" cy="25" r="18" fill="#000" opacity="0.25"/><circle cx="22" cy="22" r="18" fill="#2e7d32" stroke="#1b5e20" stroke-width="1.4"/><circle cx="16" cy="18" r="9" fill="#43a047"/><circle cx="27" cy="14" r="7" fill="#4caf50"/><circle cx="26" cy="27" r="8" fill="#388e3c"/><circle cx="14" cy="14" r="3.4" fill="#81c784" opacity="0.8"/>`],
  bush: [30, 24, `<ellipse cx="16" cy="14" rx="13" ry="9" fill="#000" opacity="0.22"/><circle cx="10" cy="12" r="7.5" fill="#388e3c" stroke="#1b5e20" stroke-width="1"/><circle cx="19" cy="10" r="8" fill="#43a047" stroke="#1b5e20" stroke-width="1"/><circle cx="16" cy="8" r="3" fill="#a5d6a7" opacity="0.7"/><circle cx="8" cy="9" r="1.6" fill="#ff8a80"/><circle cx="22" cy="14" r="1.6" fill="#fff59d"/>`],
  palm: [52, 52, `<ellipse cx="29" cy="29" rx="20" ry="18" fill="#000" opacity="0.2"/>${Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * 360; return `<path d="M26 26 Q34 20 47 24 Q36 27 26 26 Z" fill="${i % 2 ? '#2e7d32' : '#43a047'}" stroke="#1b5e20" stroke-width="0.9" transform="rotate(${a} 26 26)"/>`; }).join('')}<circle cx="26" cy="26" r="4.2" fill="#8d6e63" stroke="#4e342e" stroke-width="1"/><circle cx="24" cy="28" r="1.8" fill="#5d4037"/><circle cx="28" cy="27" r="1.8" fill="#5d4037"/>`],
  parasol: [40, 40, `<circle cx="22" cy="22" r="17" fill="#000" opacity="0.2"/>${Array.from({ length: 8 }, (_, i) => `<path d="M20 20 L${20 + 17 * Math.cos((i * Math.PI) / 4)} ${20 + 17 * Math.sin((i * Math.PI) / 4)} A17 17 0 0 1 ${20 + 17 * Math.cos(((i + 1) * Math.PI) / 4)} ${20 + 17 * Math.sin(((i + 1) * Math.PI) / 4)} Z" fill="${i % 2 ? '#ffffff' : 'COL'}" stroke="${OL}" stroke-width="0.8"/>`).join('')}<circle cx="20" cy="20" r="2.4" fill="#fff" stroke="${OL}" stroke-width="0.8"/>`],
  towel: [22, 34, `<rect x="2" y="2" width="18" height="30" rx="2" fill="COL" stroke="${OL}" stroke-width="1"/><path d="M2 9 H20 M2 25 H20" stroke="#fff" stroke-width="2.2"/>`],
  dune: [70, 30, `<ellipse cx="35" cy="17" rx="34" ry="12" fill="#000" opacity="0.08"/><path d="M2 22 Q20 2 38 10 Q55 2 68 22 Z" fill="#e8c88a" stroke="#c9a15e" stroke-width="1"/><path d="M14 16 Q24 10 34 14" stroke="#fff6dc" stroke-width="1.6" fill="none" opacity="0.7"/>`],
  cactus: [24, 34, `<ellipse cx="13" cy="30" rx="9" ry="3" fill="#000" opacity="0.25"/><rect x="9" y="4" width="7" height="26" rx="3.5" fill="#4f7942" stroke="#2e4a27" stroke-width="1"/><path d="M9 16 H5 Q3 16 3 13 V9" stroke="#2e4a27" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M9 16 H5 Q3 16 3 13 V9" stroke="#4f7942" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M16 20 H20 Q22 20 22 17 V12" stroke="#2e4a27" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M16 20 H20 Q22 20 22 17 V12" stroke="#4f7942" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="12.5" cy="4.5" r="2" fill="#ff80ab"/>`],
  rock: [26, 18, `<ellipse cx="14" cy="12" rx="12" ry="5" fill="#000" opacity="0.2"/><path d="M3 12 Q4 4 11 3 Q20 2 23 9 Q23 14 14 14 Q5 15 3 12 Z" fill="#a1887f" stroke="#5d4037" stroke-width="1"/><path d="M8 6 Q12 4 16 5" stroke="#d7ccc8" stroke-width="1.4" fill="none"/>`],
  building: [60, 50, `<rect x="5" y="5" width="54" height="44" fill="#000" opacity="0.3"/><rect x="2" y="2" width="54" height="44" fill="COL" stroke="${OL}" stroke-width="1.2"/><rect x="6" y="6" width="46" height="36" fill="#ffffff" opacity="0.08"/><rect x="9" y="9" width="12" height="9" fill="#cfd8dc" stroke="${OL}" stroke-width="0.8"/><circle cx="40" cy="28" r="7" fill="#b0bec5" stroke="${OL}" stroke-width="0.8"/><circle cx="40" cy="28" r="2.5" fill="#78909c"/><rect x="10" y="26" width="16" height="14" fill="#90a4ae" stroke="${OL}" stroke-width="0.8"/><path d="M10 30 H26 M10 34 H26" stroke="#607d8b" stroke-width="0.8"/>`],
  stand: [120, 34, `<rect x="2" y="2" width="116" height="30" rx="3" fill="#37474f" stroke="${OL}" stroke-width="1.2"/>CROWD`],
  flood: [26, 26, `<circle cx="14" cy="15" r="10" fill="#000" opacity="0.3"/><rect x="5" y="6" width="16" height="12" rx="2" fill="#455a64" stroke="${OL}" stroke-width="1"/>${[0, 1, 2].map((r) => [0, 1, 2].map((c) => `<circle cx="${8.5 + c * 4.5}" cy="${9 + r * 3}" r="1.4" fill="#fffde7"/>`).join('')).join('')}`],
  board: [70, 16, `<rect x="2" y="3" width="68" height="13" fill="#000" opacity="0.3"/><rect x="0" y="0" width="68" height="13" rx="2" fill="COL" stroke="${OL}" stroke-width="1"/><text x="34" y="10" font-family="Arial Black, Arial" font-weight="900" font-size="8.6" fill="#ffffff" text-anchor="middle">TXT</text>`],
  basket: [22, 22, `<circle cx="12" cy="12" r="9" fill="#000" opacity="0.25"/><circle cx="11" cy="11" r="9" fill="#90a4ae" stroke="${OL}" stroke-width="1.2"/>${[[8, 8], [14, 8], [11, 13], [7, 14], [15, 14], [11, 5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#e6f53a" stroke="${OL}" stroke-width="0.6"/>`).join('')}`],
  bench: [40, 14, `<rect x="3" y="4" width="36" height="9" fill="#000" opacity="0.25"/><rect x="1" y="2" width="36" height="9" rx="2" fill="#8d6e63" stroke="${OL}" stroke-width="1"/><path d="M1 5 H37 M1 8 H37" stroke="#5d4037" stroke-width="0.8"/>`],
  flowers: [34, 22, `<ellipse cx="17" cy="13" rx="15" ry="8" fill="#5d4037" stroke="#3e2723" stroke-width="1"/>${[[8, 10, '#ff5252'], [14, 8, '#ffeb3b'], [20, 11, '#e040fb'], [26, 9, '#ff9800'], [11, 15, '#ffffff'], [22, 15, '#ff4081']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${c}" stroke="${OL}" stroke-width="0.5"/>`).join('')}`]
};
