// Golpes de pádel = mejoras de las torres.

export interface ShotFx {
  dmg?: number; // +% de daño (0.3 = +30 %)
  rate?: number; // +% de cadencia
  range?: number; // +% de alcance
  slow?: number; // ralentización (0..1)
  slowTime?: number; // duración de la ralentización (ms)
  splash?: number; // radio de daño en área (px)
  multi?: number; // objetivos extra por disparo
  chain?: number; // rebotes a otros objetivos
  crit?: number; // probabilidad de crítico (x2)
  knock?: number; // empuje hacia atrás (px de recorrido)
  dot?: number; // daño por segundo de efecto (veneno)
  pierce?: boolean; // ignora el blindaje
  money?: number; // monedas extra por bola eliminada
  aura?: number; // +% cadencia a las torres cercanas
}

export interface ShotInfo {
  name: string;
  flavor: string;
}

export const SHOT_INFO: Record<string, ShotInfo> = {
  derecha: { name: 'Derecha', flavor: 'Golpe plano y con peso.' },
  reves: { name: 'Revés', flavor: 'Más rápido de lo que parece.' },
  volea: { name: 'Volea', flavor: 'Pegada en la red, sin dejar botar.' },
  chiquita: { name: 'Chiquita', flavor: 'Bola baja a los pies: frena al rival.' },
  dejada: { name: 'Dejada', flavor: 'Muere junto a la red: frenazo total.' },
  globo: { name: 'Globo', flavor: 'Por encima de todos: mucho más alcance.' },
  bajada: { name: 'Bajada de pared', flavor: 'Aprovecha el rebote: golpes críticos.' },
  bandeja: { name: 'Bandeja', flavor: 'Control desde el fondo: más objetivos.' },
  vibora: { name: 'Víbora', flavor: 'Corte lateral que envenena la bola.' },
  remate: { name: 'Remate', flavor: 'Potencia pura desde arriba.' },
  x3: { name: 'Por 3', flavor: 'La bola sale por encima de la valla: daño en área.' },
  x4: { name: 'Por 4', flavor: 'Sale por la puerta: manda las bolas hacia atrás.' },
  contrapared: { name: 'Contrapared', flavor: 'Rebota en el cristal y encadena objetivos.' },
  rulo: { name: 'Rulo', flavor: 'Remate liftado que atraviesa el blindaje.' },
  gancho: { name: 'Gancho', flavor: 'Bandeja agresiva al lateral: daño y ritmo.' },
  salida: { name: 'Salida de pared', flavor: 'Lee el cristal: más alcance y precisión.' },
  smash: { name: 'Smash', flavor: 'Remate plano a la cara del rival.' },
  cuchilla: { name: 'Cuchilla', flavor: 'Bandeja cortada que corta y frena.' },
  americana: { name: 'Americana', flavor: 'El público se vuelve loco: más premio.' },
  magisterio: { name: 'Magisterio', flavor: 'Veinte años en la pista enseñan mucho.' }
};

export interface Shot {
  id: string;
  cost: number;
  fx: ShotFx;
}

export function shot(id: string, cost: number, fx: ShotFx): Shot {
  if (!SHOT_INFO[id]) throw new Error('Golpe desconocido: ' + id);
  // ajuste global de equilibrio: los golpes de daño y ritmo pegan un 50 % más
  const f: ShotFx = { ...fx };
  if (f.dmg) f.dmg = Math.round(f.dmg * 150) / 100;
  if (f.rate) f.rate = Math.round(f.rate * 150) / 100;
  return { id, cost, fx: f };
}

/** Texto corto que describe el efecto de una mejora. */
export function describeFx(fx: ShotFx): string {
  const p: string[] = [];
  const pct = (v: number) => `${v > 0 ? '+' : ''}${Math.round(v * 100)}%`;
  if (fx.dmg) p.push(`${pct(fx.dmg)} daño`);
  if (fx.rate) p.push(`${pct(fx.rate)} cadencia`);
  if (fx.range) p.push(`${pct(fx.range)} alcance`);
  if (fx.slow) p.push(`frena ${Math.round(fx.slow * 100)}%`);
  if (fx.splash) p.push(`área ${fx.splash}`);
  if (fx.multi) p.push(`+${fx.multi} objetivo${fx.multi > 1 ? 's' : ''}`);
  if (fx.chain) p.push(`+${fx.chain} rebote${fx.chain > 1 ? 's' : ''}`);
  if (fx.crit) p.push(`${Math.round(fx.crit * 100)}% crítico`);
  if (fx.knock) p.push(`empuja ${fx.knock}`);
  if (fx.dot) p.push(`veneno ${fx.dot}/s`);
  if (fx.pierce) p.push('atraviesa blindaje');
  if (fx.money) p.push(`+${fx.money} monedas/bola`);
  if (fx.aura) p.push(`aura ${pct(fx.aura)} cadencia`);
  return p.join(', ');
}
