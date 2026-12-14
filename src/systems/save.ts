// Progreso guardado en localStorage (funciona igual en web, Electron y Android).
import { TOURNAMENTS, TIER_POINTS } from '../data/tournaments';

export type Difficulty = 'amateur' | 'pro' | 'leyenda';

export interface SaveData {
  stars: Record<string, number>;
  endlessBest: Record<string, number>;
  difficulty: Difficulty;
  sound: boolean;
  cheats: { torneos: boolean; jugadores: boolean; pasta: boolean };
}

const KEY = 'towerpadel-save-v1';

function load(): SaveData {
  const def: SaveData = { stars: {}, endlessBest: {}, difficulty: 'pro', sound: true, cheats: { torneos: false, jugadores: false, pasta: false } };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = { ...def, ...JSON.parse(raw) };
      d.cheats = { ...def.cheats, ...d.cheats };
      return d;
    }
  } catch {
    /* almacenamiento no disponible */
  }
  return def;
}

export const save: SaveData = load();

export function persist(): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    /* ignorar */
  }
}

export function resetProgress(): void {
  save.stars = {};
  save.endlessBest = {};
  save.cheats = { torneos: false, jugadores: false, pasta: false };
  persist();
}

export function isUnlocked(index: number): boolean {
  if (index <= 0 || save.cheats.torneos) return true;
  return (save.stars[TOURNAMENTS[index - 1].id] ?? 0) > 0;
}

export function highestUnlocked(): number {
  let i = 0;
  while (i + 1 < TOURNAMENTS.length && isUnlocked(i + 1)) i++;
  return i;
}

export const STAR_SHARE = [0, 0.36, 0.6, 1];

export function rankingPoints(): number {
  let total = 0;
  for (const t of TOURNAMENTS) total += Math.round(TIER_POINTS[t.tier] * STAR_SHARE[save.stars[t.id] ?? 0]);
  return total;
}

export const DIFF = {
  amateur: { label: 'Amateur', hp: 0.8, money: 1.2, lives: 25 },
  pro: { label: 'Profesional', hp: 1, money: 1, lives: 20 },
  leyenda: { label: 'Leyenda', hp: 1.35, money: 0.9, lives: 10 }
} as const;

/** Hasta qué torneo están fichables los jugadores (el truco los abre todos). */
export function playersTop(): number {
  return save.cheats.jugadores ? Infinity : highestUnlocked();
}
