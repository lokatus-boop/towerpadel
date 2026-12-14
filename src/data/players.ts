// Jugadores = torres. Nombres caricaturizados y aspecto inventado:
// cualquier parecido con figuras reales del circuito es pura parodia.
import { Shot, ShotFx, shot } from './shots';

export type HairStyle = 'short' | 'long' | 'pony' | 'bald' | 'curly' | 'cap' | 'mohawk';

export interface Look {
  shirt: number;
  shorts: number;
  skin: number;
  hair: number;
  style: HairStyle;
  band: number; // cinta / gorra
  racket: number;
  beard?: boolean;
}

export interface PlayerDef {
  id: string;
  name: string;
  nick: string;
  role: string;
  desc: string;
  cost: number;
  range: number;
  rate: number; // golpes por segundo
  dmg: number;
  projSpeed: number;
  base: ShotFx; // capacidades innatas
  look: Look;
  unlockAt: number; // índice del torneo que lo desbloquea
  paths: [Shot[], Shot[]];
}

export const MAX_PATH = 4;
export const MAX_TOTAL = 6;

export const PLAYERS: PlayerDef[] = [
  {
    id: 'tapon',
    name: 'Agus Tapón',
    nick: 'El Ilusionista',
    role: 'Todoterreno rápido',
    desc: 'Cadencia altísima y golpes imposibles. La torre básica perfecta.',
    cost: 100,
    range: 125,
    rate: 1.8,
    dmg: 9,
    projSpeed: 520,
    base: {},
    look: { shirt: 0x1e88e5, shorts: 0x0d2a4a, skin: 0xe9b98f, hair: 0x2b1b10, style: 'short', band: 0xffffff, racket: 0xff7043 },
    unlockAt: 0,
    paths: [
      [shot('derecha', 70, { dmg: 0.35 }), shot('volea', 120, { rate: 0.3, range: 0.1 }), shot('contrapared', 260, { chain: 2 }), shot('x3', 520, { splash: 55, dmg: 0.4 })],
      [shot('reves', 80, { rate: 0.3 }), shot('bajada', 150, { crit: 0.25 }), shot('vibora', 280, { dot: 12 }), shot('x4', 600, { knock: 60, dmg: 0.3 })]
    ]
  },
  {
    id: 'chinchetto',
    name: 'Fede Chinchetto',
    nick: 'La Muralla',
    role: 'Control y freno',
    desc: 'No falla una. Sus bolas frenan a todo lo que se mueve.',
    cost: 120,
    range: 115,
    rate: 1.2,
    dmg: 6,
    projSpeed: 460,
    base: { slow: 0.25, slowTime: 1200 },
    look: { shirt: 0x43a047, shorts: 0x1b3b1d, skin: 0xd9a37a, hair: 0x1a1a1a, style: 'cap', band: 0xfdd835, racket: 0x26c6da },
    unlockAt: 0,
    paths: [
      [shot('chiquita', 70, { slow: 0.4, slowTime: 1600 }), shot('dejada', 140, { slow: 0.55, slowTime: 2000 }), shot('cuchilla', 260, { multi: 2 }), shot('globo', 420, { range: 0.4, slow: 0.65 })],
      [shot('salida', 80, { range: 0.2, rate: 0.15 }), shot('volea', 140, { rate: 0.35 }), shot('bandeja', 240, { multi: 1, dmg: 0.5 }), shot('x4', 520, { knock: 45, splash: 40 })]
    ]
  },
  {
    id: 'conejo',
    name: 'Arturo Conejo',
    nick: 'El Cañón',
    role: 'Remate de largo alcance',
    desc: 'Lento pero demoledor. Cada bola que pilla, desaparece.',
    cost: 180,
    range: 210,
    rate: 0.55,
    dmg: 42,
    projSpeed: 900,
    base: {},
    look: { shirt: 0xe53935, shorts: 0x2a2a2a, skin: 0xf0c39a, hair: 0x6d4c41, style: 'short', band: 0x000000, racket: 0xfafafa },
    unlockAt: 1,
    paths: [
      [shot('remate', 150, { dmg: 0.5 }), shot('smash', 260, { dmg: 0.6, rate: 0.15 }), shot('rulo', 380, { pierce: true, dmg: 0.4 }), shot('x4', 800, { knock: 110, dmg: 0.8 })],
      [shot('globo', 120, { range: 0.25 }), shot('bajada', 220, { crit: 0.3 }), shot('gancho', 340, { rate: 0.45 }), shot('x3', 700, { splash: 70, dmg: 0.5 })]
    ]
  },
  {
    id: 'josemariposa',
    name: 'Paula Josemariposa',
    nick: 'La Mariposa',
    role: 'Multiobjetivo',
    desc: 'Vuela por la pista y reparte bandejas a varias bolas a la vez.',
    cost: 160,
    range: 135,
    rate: 1.1,
    dmg: 11,
    projSpeed: 560,
    base: { multi: 1 },
    look: { shirt: 0xab47bc, shorts: 0x4a148c, skin: 0xf3c9a5, hair: 0xd7a85a, style: 'pony', band: 0xff80ab, racket: 0x7e57c2 },
    unlockAt: 2,
    paths: [
      [shot('bandeja', 110, { multi: 1 }), shot('gancho', 200, { dmg: 0.4, rate: 0.2 }), shot('cuchilla', 320, { multi: 2, slow: 0.2, slowTime: 900 }), shot('x3', 560, { splash: 50, dmg: 0.5 })],
      [shot('volea', 90, { rate: 0.3 }), shot('vibora', 210, { dot: 10 }), shot('bajada', 300, { crit: 0.3 }), shot('smash', 520, { dmg: 0.9 })]
    ]
  },
  {
    id: 'galante',
    name: 'Ale Galante',
    nick: 'El Galáctico',
    role: 'Daño en área',
    desc: 'Especialista en sacar la bola por 3: revienta grupos enteros.',
    cost: 220,
    range: 140,
    rate: 0.8,
    dmg: 16,
    projSpeed: 480,
    base: { splash: 45 },
    look: { shirt: 0xfb8c00, shorts: 0x263238, skin: 0xe2ad84, hair: 0x3e2723, style: 'long', band: 0x212121, racket: 0x212121, beard: true },
    unlockAt: 3,
    paths: [
      [shot('x3', 160, { splash: 20, dmg: 0.25 }), shot('remate', 260, { dmg: 0.5 }), shot('rulo', 360, { pierce: true }), shot('x4', 760, { knock: 50, splash: 30, dmg: 0.4 })],
      [shot('reves', 130, { rate: 0.3 }), shot('chiquita', 200, { slow: 0.3, slowTime: 1200 }), shot('gancho', 330, { rate: 0.35, dmg: 0.2 }), shot('vibora', 600, { dot: 25 })]
    ]
  },
  {
    id: 'sanchoz',
    name: 'Ari Sanchoz',
    nick: 'La Rebotadora',
    role: 'Rebotes en cadena',
    desc: 'Juega con los cristales como nadie: cada bola rebota a otra.',
    cost: 200,
    range: 130,
    rate: 1.0,
    dmg: 14,
    projSpeed: 600,
    base: { chain: 2 },
    look: { shirt: 0x00acc1, shorts: 0x004d57, skin: 0xf1c7a1, hair: 0x5d4037, style: 'pony', band: 0x00e5ff, racket: 0xffeb3b },
    unlockAt: 4,
    paths: [
      [shot('contrapared', 150, { chain: 2 }), shot('salida', 220, { range: 0.2, dmg: 0.25 }), shot('bajada', 340, { crit: 0.25, chain: 1 }), shot('x3', 650, { splash: 45, chain: 2 })],
      [shot('derecha', 120, { dmg: 0.4 }), shot('reves', 190, { rate: 0.35 }), shot('vibora', 320, { dot: 14 }), shot('rulo', 560, { pierce: true, dmg: 0.6 })]
    ]
  },
  {
    id: 'navajo',
    name: 'Paquito Navajo',
    nick: 'El Showman',
    role: 'Espectáculo y monedas',
    desc: 'Cada punto suyo es un show: genera monedas extra y hace críticos.',
    cost: 190,
    range: 120,
    rate: 1.0,
    dmg: 12,
    projSpeed: 540,
    base: { money: 1, crit: 0.1 },
    look: { shirt: 0xfdd835, shorts: 0x1565c0, skin: 0xd8a077, hair: 0x111111, style: 'mohawk', band: 0xe53935, racket: 0x43a047, beard: true },
    unlockAt: 5,
    paths: [
      [shot('americana', 140, { money: 2 }), shot('x4', 260, { knock: 35, money: 1 }), shot('americana', 420, { money: 3 }), shot('magisterio', 700, { money: 4, dmg: 0.5 })],
      [shot('bajada', 140, { crit: 0.2 }), shot('remate', 240, { dmg: 0.6 }), shot('x3', 380, { splash: 45 }), shot('smash', 650, { crit: 0.25, dmg: 0.6 })]
    ]
  },
  {
    id: 'bellotaguin',
    name: 'Fernando Bellotaguín',
    nick: 'El Eterno',
    role: 'Leyenda de apoyo',
    desc: 'Leyenda viva. Motiva a los compañeros cercanos: más cadencia para todos.',
    cost: 260,
    range: 120,
    rate: 0.9,
    dmg: 10,
    projSpeed: 520,
    base: { aura: 0.15 },
    look: { shirt: 0x37474f, shorts: 0x101820, skin: 0xe0b089, hair: 0x9e9e9e, style: 'bald', band: 0xffffff, racket: 0xffd54f },
    unlockAt: 6,
    paths: [
      [shot('magisterio', 200, { aura: 0.1, range: 0.15 }), shot('salida', 320, { range: 0.25 }), shot('magisterio', 480, { aura: 0.15 }), shot('magisterio', 800, { aura: 0.2, range: 0.2 })],
      [shot('bandeja', 150, { multi: 1 }), shot('vibora', 250, { dot: 12 }), shot('dejada', 350, { slow: 0.45, slowTime: 1500 }), shot('x4', 700, { knock: 70, dmg: 0.8 })]
    ]
  }
];

export function playerById(id: string): PlayerDef {
  const p = PLAYERS.find((x) => x.id === id);
  if (!p) throw new Error('Jugador desconocido: ' + id);
  return p;
}
