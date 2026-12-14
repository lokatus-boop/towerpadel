// Circuito: torneos inspirados en el calendario oficial FIP (Cupra FIP Tour y
// Premier Padel 2026). Solo se usan categorías y ciudades sede; sin logos ni marcas.

export type Tier = 'Bronze' | 'Silver' | 'Gold' | 'Platinum' | 'P2' | 'P1' | 'Major' | 'Finals' | 'Mundial';
export type Deco = 'club' | 'beach' | 'desert' | 'city' | 'stadium' | 'park';

export interface Theme {
  ground: number;
  ground2: number;
  court: number;
  path: number;
  pathEdge: number;
  deco: Deco;
}

export interface MapDef {
  id: string;
  name: string;
  paths: [number, number][][]; // una o varias entradas; todas acaban en el mismo cristal
  courts: [number, number, boolean][]; // x, y, vertical
}

export interface Tournament {
  id: string;
  tier: Tier;
  city: string;
  country: string;
  flag: string;
  map: string;
  theme: Theme;
  waves: number;
  money: number;
  boss: boolean;
  blurb: string;
}

export const TIER_POINTS: Record<Tier, number> = {
  Bronze: 50,
  Silver: 100,
  Gold: 200,
  Platinum: 300,
  P2: 500,
  P1: 1000,
  Major: 2000,
  Finals: 1500,
  Mundial: 2500
};

export const TIER_COLOR: Record<Tier, number> = {
  Bronze: 0xcd7f32,
  Silver: 0xc0c7cf,
  Gold: 0xf5c542,
  Platinum: 0x9fe3e8,
  P2: 0x66bb6a,
  P1: 0x42a5f5,
  Major: 0xab47bc,
  Finals: 0xff7043,
  Mundial: 0xffd700
};

export const TIER_LABEL: Record<Tier, string> = {
  Bronze: 'FIP Bronze',
  Silver: 'FIP Silver',
  Gold: 'FIP Gold',
  Platinum: 'FIP Platinum',
  P2: 'P2',
  P1: 'P1',
  Major: 'Major',
  Finals: 'Finales',
  Mundial: 'Mundial FIP'
};

// Zona de juego: 0..1040 x 0..720 (la franja superior 0..44 es el marcador).
export const MAPS: Record<string, MapDef> = {
  ese: {
    id: 'ese',
    name: 'La Ese',
    paths: [[[-40, 150], [820, 150], [820, 360], [210, 360], [210, 580], [1080, 580]]],
    courts: [[500, 255, false], [620, 470, false], [930, 330, true]]
  },
  zigzag: {
    id: 'zigzag',
    name: 'Zigzag',
    paths: [[[130, -40], [130, 600], [390, 600], [390, 160], [650, 160], [650, 600], [910, 600], [910, -40]]],
    courts: [[260, 330, true], [520, 400, true], [780, 330, true]]
  },
  doble: {
    id: 'doble',
    name: 'Doble bucle',
    paths: [[[-40, 630], [250, 630], [250, 130], [520, 130], [520, 630], [800, 630], [800, 130], [1080, 130]]],
    courts: [[385, 380, true], [660, 380, true], [930, 420, true]]
  },
  serpiente: {
    id: 'serpiente',
    name: 'La Serpiente',
    paths: [[[-40, 110], [950, 110], [950, 270], [90, 270], [90, 430], [950, 430], [950, 590], [90, 590], [90, 760]]],
    courts: [[520, 190, false], [520, 350, false], [520, 510, false]]
  },
  cruz: {
    id: 'cruz',
    name: 'Cruce de pistas',
    paths: [[[520, -40], [520, 250], [150, 250], [150, 520], [880, 520], [880, 250], [680, 250], [680, 760]]],
    courts: [[320, 390, false], [800, 390, true], [270, 120, false]]
  },
  espiral: {
    id: 'espiral',
    name: 'Espiral',
    paths: [[[-40, 100], [960, 100], [960, 650], [90, 650], [90, 240], [820, 240], [820, 510], [240, 510], [240, 380], [600, 380]]],
    courts: [[520, 170, false], [520, 580, false], [430, 445, false]]
  },
  // Recorridos con varias entradas (P1, Majors, Finales y Mundial): ramales cortos
  // que se juntan pronto en un tramo común largo, para que se pueda defender el cruce.
  horquilla: {
    id: 'horquilla',
    name: 'La Horquilla',
    paths: [
      [[-40, 110], [500, 110], [500, 270], [90, 270], [90, 430], [950, 430], [950, 590], [90, 590], [90, 760]],
      [[1080, 110], [500, 110], [500, 270], [90, 270], [90, 430], [950, 430], [950, 590], [90, 590], [90, 760]]
    ],
    courts: [[300, 190, false], [770, 270, false], [520, 510, false]]
  },
  embudo: {
    id: 'embudo',
    name: 'El Embudo',
    paths: [
      [[200, -40], [200, 110], [520, 110], [520, 270], [950, 270], [950, 590], [90, 590], [90, 270], [300, 270], [300, 430], [760, 430]],
      [[840, -40], [840, 110], [520, 110], [520, 270], [950, 270], [950, 590], [90, 590], [90, 270], [300, 270], [300, 430], [760, 430]]
    ],
    courts: [[520, 510, false], [190, 430, true], [740, 190, false], [855, 430, true]]
  },
  tenazas: {
    id: 'tenazas',
    name: 'Las Tenazas',
    paths: [
      [[-40, 590], [520, 590], [520, 430], [90, 430], [90, 110], [950, 110], [950, 430], [740, 430], [740, 270], [300, 270]],
      [[1080, 590], [520, 590], [520, 430], [90, 430], [90, 110], [950, 110], [950, 430], [740, 430], [740, 270], [300, 270]]
    ],
    courts: [[270, 510, false], [790, 510, false], [520, 190, false]]
  },
  coliseo: {
    id: 'coliseo',
    name: 'El Coliseo',
    paths: [
      [[-40, 110], [200, 110], [200, 350], [380, 350], [380, 110], [560, 110], [560, 590], [740, 590], [740, 110], [920, 110], [920, 760]],
      [[-40, 590], [200, 590], [200, 350], [380, 350], [380, 110], [560, 110], [560, 590], [740, 590], [740, 110], [920, 110], [920, 760]]
    ],
    courts: [[290, 500, true], [470, 350, true], [650, 350, true], [830, 400, true]]
  },
  pinza: {
    id: 'pinza',
    name: 'La Pinza',
    paths: [
      [[860, -40], [860, 350], [680, 350], [680, 110], [500, 110], [500, 590], [320, 590], [320, 110], [140, 110], [140, 760]],
      [[860, 760], [860, 350], [680, 350], [680, 110], [500, 110], [500, 590], [320, 590], [320, 110], [140, 110], [140, 760]]
    ],
    courts: [[770, 200, true], [590, 400, true], [410, 330, true], [230, 400, true]]
  },
  codo: {
    id: 'codo',
    name: 'El Caracol',
    paths: [
      [[-40, 350], [200, 350], [200, 600], [940, 600], [940, 110], [400, 110], [400, 430], [760, 430], [760, 270], [580, 270]],
      [[200, -40], [200, 350], [200, 600], [940, 600], [940, 110], [400, 110], [400, 430], [760, 430], [760, 270], [580, 270]]
    ],
    courts: [[300, 230, true], [600, 515, false], [850, 350, true]]
  },
  ola: {
    id: 'ola',
    name: 'La Ola',
    paths: [
      [[-40, 270], [160, 270], [160, 110], [880, 110], [880, 270], [340, 270], [340, 430], [880, 430], [880, 590], [340, 590]],
      [[160, 760], [160, 270], [160, 110], [880, 110], [880, 270], [340, 270], [340, 430], [880, 430], [880, 590], [340, 590]]
    ],
    courts: [[520, 190, false], [610, 350, false], [610, 510, false]]
  },
  granfinal: {
    id: 'granfinal',
    name: 'La Gran Final',
    paths: [
      [[-40, 110], [520, 110], [520, 270], [90, 270], [90, 590], [950, 590], [950, 270], [700, 270], [700, 430], [300, 430]],
      [[1080, 110], [520, 110], [520, 270], [90, 270], [90, 590], [950, 590], [950, 270], [700, 270], [700, 430], [300, 430]]
    ],
    courts: [[300, 190, false], [740, 190, false], [500, 510, false]]
  },
  tridente: {
    id: 'tridente',
    name: 'El Tridente',
    paths: [
      [[-40, 110], [300, 110], [300, 270], [520, 270], [520, 430], [90, 430], [90, 590], [950, 590], [950, 430], [740, 430]],
      [[520, -40], [520, 270], [520, 430], [90, 430], [90, 590], [950, 590], [950, 430], [740, 430]],
      [[1080, 110], [740, 110], [740, 270], [520, 270], [520, 430], [90, 430], [90, 590], [950, 590], [950, 430], [740, 430]]
    ],
    courts: [[150, 270, true], [890, 270, true], [520, 510, false]]
  }
};

const T = (ground: number, ground2: number, court: number, path: number, pathEdge: number, deco: Deco): Theme => ({ ground, ground2, court, path, pathEdge, deco });

export const TOURNAMENTS: Tournament[] = [
  { id: 'bronze-alicante', tier: 'Bronze', city: 'Alicante', country: 'España', flag: 'ES', map: 'ese', theme: T(0x3f7f3a, 0x4a8c44, 0x1f5fae, 0xc6693f, 0x8d4527, 'club'), waves: 8, money: 320, boss: false, blurb: 'Tu primer torneo FIP. A sumar los primeros puntos de ranking.' },
  { id: 'silver-oporto', tier: 'Silver', city: 'Oporto', country: 'Portugal', flag: 'PT', map: 'zigzag', theme: T(0x5b7f3a, 0x678c44, 0x2a6fb5, 0xc77b4a, 0x8a4d2a, 'park'), waves: 9, money: 330, boss: false, blurb: 'Pistas junto al Duero. Llegan las bolas rápidas.' },
  { id: 'gold-shanghai', tier: 'Gold', city: 'Shanghái', country: 'China', flag: 'CN', map: 'doble', theme: T(0x4a4f5c, 0x555b69, 0x1e6e5b, 0x9c4f45, 0x62302a, 'city'), waves: 10, money: 340, boss: false, blurb: 'Rascacielos y bolas de plomo. Ojo con el blindaje.' },
  { id: 'platinum-marsella', tier: 'Platinum', city: 'Marsella', country: 'Francia', flag: 'FR', map: 'serpiente', theme: T(0x8a9a5b, 0x97a766, 0x2464a8, 0xc9a06a, 0x8c6a3d, 'beach'), waves: 11, money: 360, boss: false, blurb: 'Brisa mediterránea y bolas racimo que se multiplican.' },
  { id: 'p2-gijon', tier: 'P2', city: 'Gijón', country: 'España', flag: 'ES', map: 'cruz', theme: T(0x3d7d55, 0x468a5f, 0x1d5fa5, 0x5c6e7d, 0x37444f, 'park'), waves: 12, money: 380, boss: false, blurb: 'Primer torneo del circuito profesional. Bolas con efecto.' },
  { id: 'p2-cancun', tier: 'P2', city: 'Cancún', country: 'México', flag: 'MX', map: 'espiral', theme: T(0xd9c48f, 0xe3cf9a, 0x0f8a8a, 0x2e9cb3, 0x1b6577, 'beach'), waves: 12, money: 390, boss: false, blurb: 'Pista frente al Caribe. La arena frena… a ti no.' },
  { id: 'p1-riad', tier: 'P1', city: 'Riad', country: 'Arabia Saudí', flag: 'SA', map: 'horquilla', theme: T(0xc9a66b, 0xd4b378, 0x1c5aa8, 0x9e6b3a, 0x6b4421, 'desert'), waves: 13, money: 400, boss: false, blurb: 'Arranca la temporada grande en el desierto. Bolas gigantes.' },
  { id: 'p1-miami', tier: 'P1', city: 'Miami', country: 'EE. UU.', flag: 'US', map: 'embudo', theme: T(0xe6d3a3, 0xf0ddb0, 0x6a2fa0, 0xff6f91, 0xb2456a, 'beach'), waves: 13, money: 460, boss: false, blurb: 'Neón, palmeras y una pista morada espectacular.' },
  { id: 'p1-buenosaires', tier: 'P1', city: 'Buenos Aires', country: 'Argentina', flag: 'AR', map: 'tenazas', theme: T(0x3f6f8f, 0x4a7b9b, 0x1a4f8f, 0xc5784a, 0x83492a, 'stadium'), waves: 13, money: 420, boss: false, blurb: 'La cuna de los grandes zurdos. Grada llena y mucha presión.' },
  { id: 'major-roma', tier: 'Major', city: 'Roma', country: 'Italia', flag: 'IT', map: 'coliseo', theme: T(0xb7a17a, 0xc2ad87, 0xb34a2e, 0x8a7356, 0x5c4a34, 'stadium'), waves: 15, money: 450, boss: true, blurb: 'Primer Major del año, en pleno Foro. Aparece el Lanzabolas 3000.' },
  { id: 'p1-valencia', tier: 'P1', city: 'Valencia', country: 'España', flag: 'ES', map: 'pinza', theme: T(0x5d8a4a, 0x699655, 0x1c63b0, 0xe08a3c, 0x9c5a1f, 'city'), waves: 14, money: 480, boss: false, blurb: 'Luz, paella y bolas por todas partes.' },
  { id: 'major-paris', tier: 'Major', city: 'París', country: 'Francia', flag: 'FR', map: 'codo', theme: T(0x8a5a3c, 0x956547, 0x1f4f9c, 0xd2784a, 0x8e4a26, 'stadium'), waves: 15, money: 460, boss: true, blurb: 'Sobre tierra batida legendaria. Un Major de los duros.' },
  { id: 'major-mexico', tier: 'Major', city: 'Acapulco', country: 'México', flag: 'MX', map: 'ola', theme: T(0x3e8f6e, 0x4a9b79, 0x0e6f9e, 0xd6a35c, 0x8f6a35, 'beach'), waves: 15, money: 520, boss: true, blurb: 'Calor, humedad y un público entregado.' },
  { id: 'finals', tier: 'Finals', city: 'Finales', country: 'Top 8 del año', flag: 'WT', map: 'granfinal', theme: T(0x1d2b45, 0x243452, 0x0b3d91, 0xffb300, 0x9c6c00, 'stadium'), waves: 16, money: 500, boss: true, blurb: 'Solo los ocho mejores del ranking. Todo o nada.' },
  { id: 'mundial', tier: 'Mundial', city: 'Mundial FIP', country: 'Selecciones', flag: 'WC', map: 'tridente', theme: T(0x2c1d45, 0x352452, 0x8c1c2c, 0xffd54f, 0xa1861f, 'stadium'), waves: 18, money: 520, boss: true, blurb: 'El campeonato del mundo por países. El reto definitivo.' }
];

export function waveLabel(w: number, total: number): string {
  if (!isFinite(total)) return `Ronda ${w + 1}`;
  const fromEnd = total - 1 - w;
  if (fromEnd === 0) return 'FINAL';
  if (fromEnd === 1) return 'Semifinal';
  if (fromEnd === 2) return 'Cuartos';
  if (fromEnd === 3) return 'Octavos';
  if (fromEnd === 4) return 'Dieciseisavos';
  return `Previa ${w + 1}`;
}

export interface SpawnGroup {
  type: string;
  count: number;
  gap: number; // s
  delay: number; // s
}

export interface Wave {
  groups: SpawnGroup[];
  hpMult: number;
}

const GAP: Record<string, number> = { normal: 0.7, rapida: 0.45, pesada: 1.3, racimo: 1.1, efecto: 0.9, gigante: 3.2, jefe: 1, mini: 0.3 };

/** Genera la ola `w` de un torneo de dificultad `lvl` (0..14). */
export function makeWave(lvl: number, w: number, total: number, boss: boolean): Wave {
  const c = 5 + w * 1.3 + lvl * 0.3;
  const groups: SpawnGroup[] = [];
  let delay = 0;
  const add = (type: string, count: number) => {
    count = Math.max(0, Math.round(count));
    if (!count) return;
    groups.push({ type, count, gap: GAP[type], delay });
    delay += Math.min(6, count * GAP[type] * 0.55) + 0.8;
  };
  const mix: [string, number][] = [];
  if (lvl >= 1 && w >= 2) mix.push(['rapida', 0.3]);
  if (lvl >= 2 && w >= 3) mix.push(['pesada', 0.16]);
  if (lvl >= 3 && w >= 4) mix.push(['racimo', 0.14]);
  if (lvl >= 4 && w >= 5) mix.push(['efecto', 0.16]);
  const rest = 1 - mix.reduce((a, [, f]) => a + f, 0);
  add('normal', c * rest);
  for (const [type, f] of mix) add(type, c * f);
  if ((lvl >= 6 && w >= 8) || (lvl >= 3 && w === total - 1)) add('gigante', 1 + Math.floor(Math.max(0, w - 8) / 3));
  if (boss && w === total - 1) add('jefe', 1 + (lvl >= 13 ? 1 : 0));
  const hpMult = (1 + 0.1 * w + 0.01 * w * w) * (1 + 0.03 * lvl);
  return { groups, hpMult };
}

/** Modo infinito: dificultad creciente sin fin, jefe cada 10 rondas. */
export function makeEndlessWave(w: number): Wave {
  const lvl = Math.min(14, Math.floor(w / 3));
  const wave = makeWave(lvl, Math.min(w, 14), 99, false);
  if ((w + 1) % 10 === 0) wave.groups.push({ type: 'jefe', count: Math.ceil((w + 1) / 20), gap: 4, delay: 2 });
  wave.hpMult *= 1 + Math.max(0, w - 14) * 0.12;
  return wave;
}
