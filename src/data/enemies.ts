// Bolas enemigas: ruedan por el pasillo hasta tu cristal de fondo.

export interface EnemyDef {
  id: string;
  name: string;
  desc: string;
  hp: number;
  speed: number; // px/s
  armor: number; // reducción plana de daño
  reward: number;
  lives: number; // vidas que quita si llega al cristal
  radius: number;
  regen?: number; // hp/s
  split?: { id: string; count: number };
  spawn?: { id: string; every: number }; // jefes que lanzan bolas
  boss?: boolean;
  knockResist?: number; // 0..1
}

export const ENEMIES: Record<string, EnemyDef> = {
  normal: { id: 'normal', name: 'Bola de entreno', desc: 'La de toda la vida.', hp: 30, speed: 58, armor: 0, reward: 5, lives: 1, radius: 10 },
  mini: { id: 'mini', name: 'Bolita', desc: 'Sale de las bolas racimo.', hp: 14, speed: 82, armor: 0, reward: 2, lives: 1, radius: 7 },
  rapida: { id: 'rapida', name: 'Bola recién abierta', desc: 'Con toda la presión: vuela.', hp: 22, speed: 95, armor: 0, reward: 6, lives: 1, radius: 9 },
  pesada: { id: 'pesada', name: 'Bola de plomo', desc: 'Blindada: los golpes flojos no le hacen nada.', hp: 120, speed: 40, armor: 3, reward: 12, lives: 2, radius: 12, knockResist: 0.4 },
  racimo: { id: 'racimo', name: 'Bola racimo', desc: 'Al romperse suelta tres bolitas.', hp: 60, speed: 52, armor: 0, reward: 8, lives: 2, radius: 12, split: { id: 'mini', count: 3 } },
  efecto: { id: 'efecto', name: 'Bola con efecto', desc: 'Se recupera sola si no la rematas.', hp: 75, speed: 64, armor: 0, reward: 9, lives: 1, radius: 10, regen: 4 },
  gigante: { id: 'gigante', name: 'Bola gigante', desc: 'Lenta, enorme y durísima.', hp: 420, speed: 30, armor: 2, reward: 32, lives: 3, radius: 19, knockResist: 0.7 },
  jefe: { id: 'jefe', name: 'Lanzabolas 3000', desc: 'Jefe final: dispara bolas mientras avanza.', hp: 2600, speed: 22, armor: 4, reward: 220, lives: 12, radius: 30, spawn: { id: 'rapida', every: 2.8 }, boss: true, knockResist: 0.9 }
};
