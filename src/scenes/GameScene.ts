import Phaser from 'phaser';
import { PLAYERS, PlayerDef, MAX_PATH, MAX_TOTAL } from '../data/players';
import { ShotFx, SHOT_INFO, describeFx } from '../data/shots';
import { ENEMIES, EnemyDef } from '../data/enemies';
import { TOURNAMENTS, MAPS, Tournament, TIER_LABEL, TIER_COLOR, TIER_POINTS, Wave, makeWave, makeEndlessWave, waveLabel } from '../data/tournaments';
import { PathTrack, drawMap, MAP_W, MAP_H, PATH_W } from '../systems/mapdraw';
import { Button, txt, panel, hex } from '../systems/ui';
import { save, persist, DIFF, highestUnlocked, STAR_SHARE } from '../systems/save';
import { sfx } from '../systems/audio';

type Targeting = 'first' | 'last' | 'strong' | 'close';
const TARGET_LABEL: Record<Targeting, string> = { first: 'Primera', last: 'Última', strong: 'Más fuerte', close: 'Cercana' };
const TARGET_ORDER: Targeting[] = ['first', 'last', 'strong', 'close'];

interface Stats {
  dmg: number;
  rate: number;
  range: number;
  slow: number;
  slowTime: number;
  splash: number;
  multi: number;
  chain: number;
  crit: number;
  knock: number;
  dot: number;
  pierce: boolean;
  money: number;
  aura: number;
}

interface Enemy {
  def: EnemyDef;
  hp: number;
  maxHp: number;
  dist: number;
  x: number;
  y: number;
  slowUntil: number;
  slowF: number;
  dotUntil: number;
  dotDps: number;
  dotSrc?: Tower;
  spawnT: number;
  sprite: Phaser.GameObjects.Image;
  alive: boolean;
  wob: number;
  mult: number;
}

interface Tower {
  def: PlayerDef;
  x: number;
  y: number;
  levels: [number, number];
  invested: number;
  cd: number;
  stats: Stats;
  auraMult: number;
  target: Targeting;
  sprite: Phaser.GameObjects.Image;
  racket: Phaser.GameObjects.Image;
  pips: Phaser.GameObjects.Graphics;
  kills: number;
}

interface Proj {
  sprite: Phaser.GameObjects.Image;
  target: Enemy | null;
  tx: number;
  ty: number;
  speed: number;
  dmg: number;
  tower: Tower;
  chainLeft: number;
  hit: Set<Enemy>;
}

interface Spawner {
  type: string;
  left: number;
  gap: number;
  t: number;
  hpMult: number;
}

const SIDE_X = MAP_W;

export class GameScene extends Phaser.Scene {
  private t!: Tournament;
  private tIndex = 0;
  private endless = false;
  private track!: PathTrack;
  private money = 0;
  private lives = 0;
  private maxLives = 0;
  private wave = 0; // olas lanzadas
  private totalWaves = 0;
  private gt = 0; // tiempo de juego (s)
  private speed = 1;
  private paused = false;
  private over = false;
  private autoNext = false;
  private autoTimer = -1;

  private enemies: Enemy[] = [];
  private towers: Tower[] = [];
  private projs: Proj[] = [];
  private spawners: Spawner[] = [];

  private placing: PlayerDef | null = null;
  private selected: Tower | null = null;
  private ghost!: Phaser.GameObjects.Image;
  private overlay!: Phaser.GameObjects.Graphics;
  private bars!: Phaser.GameObjects.Graphics;
  private layerEnemies!: Phaser.GameObjects.Layer;
  private layerTowers!: Phaser.GameObjects.Layer;
  private layerFx!: Phaser.GameObjects.Layer;

  private moneyTxt!: Phaser.GameObjects.Text;
  private livesTxt!: Phaser.GameObjects.Text;
  private waveTxt!: Phaser.GameObjects.Text;
  private roundTxt!: Phaser.GameObjects.Text;
  private shopBtns: { def: PlayerDef; btn: Button; open: boolean }[] = [];
  private info!: Phaser.GameObjects.Container;
  private upBtns: { btn: Button; path: number }[] = [];
  private nextBtn!: Button;
  private speedBtn!: Button;
  private autoBtn!: Button;
  private modal: Phaser.GameObjects.Container | null = null;
  private emitter!: Phaser.GameObjects.Particles.ParticleEmitter;
  private diff = DIFF.pro as (typeof DIFF)[keyof typeof DIFF];

  constructor() {
    super('Game');
  }

  init(data: { tIndex: number; endless: boolean }): void {
    this.tIndex = data.tIndex ?? 0;
    this.endless = !!data.endless;
    this.t = TOURNAMENTS[this.tIndex];
    this.diff = DIFF[save.difficulty];
    this.enemies = [];
    this.towers = [];
    this.projs = [];
    this.spawners = [];
    this.shopBtns = [];
    this.upBtns = [];
    this.placing = null;
    this.selected = null;
    this.modal = null;
    this.wave = 0;
    this.gt = 0;
    this.speed = 1;
    this.paused = false;
    this.over = false;
    this.autoNext = false;
    this.autoTimer = -1;
    this.totalWaves = this.endless ? Infinity : this.t.waves;
    this.money = Math.round(this.t.money * (this.endless ? 1.1 : 1) * this.diff.money);
    this.lives = this.maxLives = this.diff.lives;
  }

  create(): void {
    const map = MAPS[this.t.map];
    this.track = new PathTrack(map.path);
    drawMap(this, map, this.t.theme, this.track, this.t.id);

    this.overlay = this.add.graphics();
    this.layerTowers = this.add.layer();
    this.layerEnemies = this.add.layer();
    this.layerFx = this.add.layer();
    this.bars = this.add.graphics();
    this.emitter = this.add.particles(0, 0, 'spark', {
      speed: { min: 40, max: 160 },
      lifespan: 380,
      scale: { start: 0.9, end: 0 },
      alpha: { start: 1, end: 0 },
      emitting: false
    });
    this.layerFx.add(this.emitter);
    this.ghost = this.add.image(0, 0, 'p_tapon').setOrigin(0.5, 0.71).setAlpha(0.7).setVisible(false);

    this.buildHud();
    this.buildSidebar();
    this.bindInput();
    this.intro();
  }

  // ---------------------------------------------------------------- HUD / UI
  private buildHud(): void {
    const g = this.add.graphics();
    g.fillStyle(0x06121f, 0.72);
    g.fillRect(0, 0, MAP_W, 44);
    g.fillStyle(TIER_COLOR[this.t.tier], 1);
    g.fillRoundedRect(10, 8, 128, 28, 8);
    txt(this, 74, 22, TIER_LABEL[this.t.tier], 15, '#0b1a2b', true).setOrigin(0.5).setStroke('#fff', 0);
    txt(this, 150, 10, `${this.t.city}${this.endless ? ' · Pachanga infinita' : ''}`, 20, '#ffffff', true);
    this.waveTxt = txt(this, MAP_W - 16, 10, '', 20, '#e6ff3a', true).setOrigin(1, 0);
    this.roundTxt = txt(this, MAP_W / 2 + 120, 12, '', 17, '#bfe9ff', true).setOrigin(0.5, 0);
  }

  private buildSidebar(): void {
    const x = SIDE_X;
    const g = this.add.graphics();
    g.fillGradientStyle(0x0b2440, 0x0b2440, 0x081a30, 0x081a30, 1);
    g.fillRect(x, 0, 240, 720);
    g.lineStyle(3, 0x9be7ff, 0.4);
    g.lineBetween(x + 1, 0, x + 1, 720);

    this.add.image(x + 24, 26, 'coin').setScale(1.1);
    this.moneyTxt = txt(this, x + 42, 12, '', 24, '#ffd54f', true);
    this.add.image(x + 152, 26, 'heart').setScale(1.1);
    this.livesTxt = txt(this, x + 170, 12, '', 24, '#ff8a9a', true);
    txt(this, x + 120, 52, 'Fichajes', 15, '#9be7ff', true).setOrigin(0.5, 0);

    const top = this.endless ? Math.max(highestUnlocked(), this.tIndex) : this.tIndex;
    PLAYERS.forEach((p, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const bx = x + 62 + col * 116, by = 120 + row * 86;
      const open = top >= p.unlockAt;
      const btn = new Button(this, bx, by, 110, 80, open ? `${p.cost}` : '', open ? 0x163e69 : 0x1b2633, () => {
        if (!open) {
          this.showLockedInfo(p);
          return;
        }
        if (this.placing === p) this.cancelPlacing();
        else this.startPlacing(p);
      }, { size: 15 });
      btn.label.setPosition(14, 28).setColor('#ffd54f');
      btn.add(this.add.image(-24, 2, (open ? 'p_' : 'sil_') + p.id).setScale(0.95));
      if (open) btn.add(txt(this, 26, -32, p.name.split(' ')[0], 13, '#ffffff', true).setOrigin(0.5, 0));
      else btn.add(this.add.image(24, 0, 'lock'));
      this.shopBtns.push({ def: p, btn, open });
    });

    this.info = this.add.container(0, 0);
    this.showHint();

    this.nextBtn = new Button(this, x + 66, 690, 116, 48, '▶ Ola', 0x2e7d32, () => this.callWave(), { size: 18 });
    this.speedBtn = new Button(this, x + 151, 690, 46, 48, 'x1', 0x455a64, () => {
      this.speed = this.speed === 1 ? 2 : this.speed === 2 ? 3 : 1;
      this.speedBtn.label.setText('x' + this.speed);
    }, { size: 16 });
    new Button(this, x + 204, 690, 46, 48, 'II', 0x455a64, () => this.openPause(), { size: 16 });
    this.autoBtn = new Button(this, x + 66, 636, 116, 40, 'Auto: no', 0x37474f, () => {
      this.autoNext = !this.autoNext;
      this.autoBtn.label.setText(this.autoNext ? 'Auto: sí' : 'Auto: no');
      this.autoBtn.setFill(this.autoNext ? 0x00838f : 0x37474f);
    }, { size: 14 });
    this.refreshHud();
  }

  private clearInfo(): void {
    this.info.removeAll(true);
    this.upBtns = [];
    this.info.add(panel(this, SIDE_X + 8, 466, 224, 146, 0x0f2f52, 0.95, 10));
  }

  private showHint(): void {
    this.clearInfo();
    const x = SIDE_X + 20;
    this.info.add(txt(this, x, 476, 'Cómo jugar', 16, '#e6ff3a', true));
    this.info.add(
      txt(this, x, 500, 'Ficha un jugador y colócalo junto al pasillo. Tócalo para mejorar sus golpes. Que ninguna bola llegue a tu cristal.', 13, '#d7ecff').setWordWrapWidth(200)
    );
  }

  private showLockedInfo(p: PlayerDef): void {
    this.clearInfo();
    const x = SIDE_X + 20;
    const t = TOURNAMENTS[p.unlockAt];
    this.info.add(txt(this, x, 476, 'Jugador bloqueado', 16, '#ffffff', true));
    this.info.add(txt(this, x, 502, `Se ficha al llegar a ${TIER_LABEL[t.tier]} ${t.city}.`, 13, '#d7ecff').setWordWrapWidth(200));
  }

  private showPlayerInfo(p: PlayerDef): void {
    this.clearInfo();
    const x = SIDE_X + 20;
    this.info.add(txt(this, x, 474, p.name, 16, '#ffffff', true));
    this.info.add(txt(this, x, 496, `${p.nick} · ${p.role}`, 12, '#ffd54f', true));
    this.info.add(txt(this, x, 516, p.desc, 12, '#d7ecff').setWordWrapWidth(200));
    const innate = describeFx(p.base);
    this.info.add(txt(this, x, 566, `Daño ${p.dmg} · ${p.rate}/s · Alc. ${p.range}${innate ? '\n' + innate : ''}`, 12, '#9be7ff').setWordWrapWidth(205));
  }

  private showTowerInfo(tw: Tower): void {
    this.clearInfo();
    const x = SIDE_X + 18;
    const s = tw.stats;
    this.info.add(txt(this, x, 472, tw.def.name, 15, '#ffffff', true));
    const extra = describeFx({ splash: s.splash, multi: s.multi, chain: s.chain, crit: s.crit, knock: s.knock, dot: s.dot, pierce: s.pierce, slow: s.slow, money: s.money, aura: s.aura });
    this.info.add(
      txt(this, x, 492, `Daño ${Math.round(s.dmg)} · ${s.rate.toFixed(2)}/s · Alc. ${Math.round(s.range)}${extra ? '\n' + extra : ''}`, 11, '#9be7ff').setWordWrapWidth(210)
    );
    const total = tw.levels[0] + tw.levels[1];
    [0, 1].forEach((k) => {
      const lvl = tw.levels[k];
      const by = 540 + k * 40;
      const next = tw.def.paths[k][lvl];
      let label: string, sub: string;
      if (!next) {
        label = `Ruta ${'AB'[k]}: completa`;
        sub = '★★★★';
      } else if (total >= MAX_TOTAL) {
        label = `${SHOT_INFO[next.id].name}`;
        sub = 'Límite de 6 golpes';
      } else {
        label = `${SHOT_INFO[next.id].name} · ${next.cost}`;
        sub = describeFx(next.fx);
      }
      const btn = new Button(this, SIDE_X + 120, by, 216, 36, label, k ? 0x6a1b9a : 0x1565c0, () => this.upgrade(tw, k), { size: 13, sub, subSize: 10 });
      btn.label.setY(-8);
      btn.sub?.setY(9);
      // pips de nivel
      const pg = this.add.graphics();
      for (let j = 0; j < MAX_PATH; j++) {
        pg.fillStyle(j < lvl ? 0xe6ff3a : 0x000000, j < lvl ? 1 : 0.35);
        pg.fillCircle(-98 + j * 7, -10, 2.6);
      }
      btn.add(pg);
      this.info.add(btn);
      this.upBtns.push({ btn, path: k });
    });
    const sellVal = Math.floor(tw.invested * 0.7);
    this.info.add(new Button(this, SIDE_X + 66, 618, 108, 28, `Vender ${sellVal}`, 0x8e2b2b, () => this.sell(tw), { size: 12 }));
    const tb = new Button(this, SIDE_X + 178, 618, 100, 28, TARGET_LABEL[tw.target], 0x37474f, () => {
      tw.target = TARGET_ORDER[(TARGET_ORDER.indexOf(tw.target) + 1) % TARGET_ORDER.length];
      tb.label.setText(TARGET_LABEL[tw.target]);
    }, { size: 12 });
    this.info.add(tb);
    this.autoBtn.setVisible(false);
    this.refreshHud();
  }

  private refreshHud(): void {
    this.moneyTxt.setText(`${this.money}`);
    this.livesTxt.setText(`${Math.max(0, this.lives)}`);
    const tot = this.endless ? '∞' : `${this.totalWaves}`;
    this.waveTxt.setText(`Ola ${Math.max(1, this.wave)}/${tot}`);
    this.roundTxt.setText(this.wave > 0 ? waveLabel(this.wave - 1, this.totalWaves) : 'Calentamiento');
    for (const s of this.shopBtns) if (s.open) s.btn.setEnabled(this.money >= s.def.cost || this.placing === s.def);
    if (this.selected) {
      const tw = this.selected;
      const total = tw.levels[0] + tw.levels[1];
      for (const u of this.upBtns) {
        const next = tw.def.paths[u.path][tw.levels[u.path]];
        u.btn.setEnabled(!!next && total < MAX_TOTAL && this.money >= next.cost);
      }
    }
    const canCall = this.spawners.length === 0 && this.wave < this.totalWaves && !this.over;
    this.nextBtn.setEnabled(canCall);
    if (this.wave === 0) this.nextBtn.label.setText('▶ Empezar');
    else this.nextBtn.label.setText(this.enemies.length ? '▶▶ Ola +' : '▶ Ola');
  }

  // ---------------------------------------------------------------- Entrada
  private bindInput(): void {
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (this.placing && p.x < MAP_W) {
        this.ghost.setPosition(p.x, p.y).setVisible(true);
      }
    });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      sfx.unlock();
      if (this.modal || this.over) return;
      if (p.x >= MAP_W) return;
      if (p.rightButtonDown()) {
        this.cancelPlacing();
        this.select(null);
        return;
      }
      if (this.placing) {
        this.ghost.setPosition(p.x, p.y).setVisible(true);
        if (this.canPlace(p.x, p.y)) this.place(this.placing, p.x, p.y);
        return;
      }
      const tw = this.towers.find((t) => Phaser.Math.Distance.Between(t.x, t.y, p.x, p.y) < 26);
      this.select(tw ?? null);
    });
    this.input.mouse?.disableContextMenu();
    this.input.keyboard?.on('keydown-ESC', () => {
      if (this.placing) this.cancelPlacing();
      else if (this.selected) this.select(null);
      else this.openPause();
    });
    this.input.keyboard?.on('keydown-SPACE', () => this.callWave());
  }

  private startPlacing(p: PlayerDef): void {
    if (this.money < p.cost) return;
    this.select(null);
    this.placing = p;
    this.ghost.setTexture('p_' + p.id).setVisible(false);
    this.showPlayerInfo(p);
    this.refreshHud();
  }

  private cancelPlacing(): void {
    this.placing = null;
    this.ghost.setVisible(false);
    this.showHint();
    this.refreshHud();
  }

  private canPlace(x: number, y: number): boolean {
    if (x < 22 || x > MAP_W - 22 || y < 66 || y > MAP_H - 20) return false;
    if (this.track.distTo(x, y) < PATH_W / 2 + 15) return false;
    return !this.towers.some((t) => Phaser.Math.Distance.Between(t.x, t.y, x, y) < 38);
  }

  private place(p: PlayerDef, x: number, y: number): void {
    if (this.money < p.cost) return;
    this.money -= p.cost;
    const sprite = this.add.image(x, y - 14, 'p_' + p.id);
    const racket = this.add.image(x + 15, y - 6, 'r_' + p.id).setOrigin(0.5, 0.9).setAngle(20);
    const pips = this.add.graphics();
    this.layerTowers.add([sprite, racket, pips]);
    const tw: Tower = { def: p, x, y, levels: [0, 0], invested: p.cost, cd: 0.3, stats: this.calcStats(p, [0, 0]), auraMult: 1, target: 'first', sprite, racket, pips, kills: 0 };
    this.towers.push(tw);
    sprite.setDepth(y);
    racket.setDepth(y + 1);
    pips.setDepth(y + 2);
    sprite.setScale(0.2);
    this.tweens.add({ targets: sprite, scale: 1, duration: 260, ease: 'Back.easeOut' });
    sfx.build();
    // seguir colocando si se pulsa Mayús; si no, seleccionar la torre nueva
    const shift = this.input.keyboard?.addKey('SHIFT').isDown;
    if (shift && this.money >= p.cost) {
      this.refreshHud();
      return;
    }
    this.placing = null;
    this.ghost.setVisible(false);
    this.select(tw);
  }

  private select(tw: Tower | null): void {
    this.selected = tw;
    if (tw) this.showTowerInfo(tw);
    else {
      this.showHint();
      this.autoBtn.setVisible(true);
    }
    this.refreshHud();
  }

  private calcStats(p: PlayerDef, levels: [number, number]): Stats {
    const fx: ShotFx[] = [p.base];
    for (let k = 0; k < 2; k++) for (let j = 0; j < levels[k]; j++) fx.push(p.paths[k][j].fx);
    const s: Stats = { dmg: 0, rate: 0, range: 0, slow: 0, slowTime: 0, splash: 0, multi: 0, chain: 0, crit: 0, knock: 0, dot: 0, pierce: false, money: 0, aura: 0 };
    let dmgB = 1, rateB = 1, rangeB = 1;
    for (const f of fx) {
      dmgB += f.dmg ?? 0;
      rateB += f.rate ?? 0;
      rangeB += f.range ?? 0;
      s.slow = Math.max(s.slow, f.slow ?? 0);
      s.slowTime = Math.max(s.slowTime, f.slowTime ?? 0);
      s.splash += f.splash ?? 0;
      s.multi += f.multi ?? 0;
      s.chain += f.chain ?? 0;
      s.crit += f.crit ?? 0;
      s.knock += f.knock ?? 0;
      s.dot += f.dot ?? 0;
      s.pierce = s.pierce || !!f.pierce;
      s.money += f.money ?? 0;
      s.aura += f.aura ?? 0;
    }
    if (s.slow && !s.slowTime) s.slowTime = 1200;
    s.dmg = p.dmg * dmgB;
    s.rate = p.rate * rateB;
    s.range = p.range * rangeB;
    return s;
  }

  private upgrade(tw: Tower, k: number): void {
    const lvl = tw.levels[k];
    const next = tw.def.paths[k][lvl];
    if (!next || tw.levels[0] + tw.levels[1] >= MAX_TOTAL || this.money < next.cost) return;
    this.money -= next.cost;
    tw.invested += next.cost;
    tw.levels[k]++;
    tw.stats = this.calcStats(tw.def, tw.levels);
    this.drawPips(tw);
    sfx.build();
    this.floatText(tw.x, tw.y - 44, `¡${SHOT_INFO[next.id].name}!`, '#e6ff3a', 18);
    this.tweens.killTweensOf(tw.sprite);
    tw.sprite.setScale(1);
    this.tweens.add({ targets: tw.sprite, scale: 1.18, duration: 120, yoyo: true });
    this.showTowerInfo(tw);
  }

  private drawPips(tw: Tower): void {
    const g = tw.pips;
    g.clear();
    const total = tw.levels[0] + tw.levels[1];
    if (!total) return;
    const w = total * 8;
    g.fillStyle(0x06121f, 0.75);
    g.fillRoundedRect(tw.x - w / 2 - 3, tw.y + 20, w + 6, 9, 4);
    for (let i = 0; i < total; i++) {
      g.fillStyle(i < tw.levels[0] ? 0x42a5f5 : 0xce93d8, 1);
      g.fillCircle(tw.x - w / 2 + 4 + i * 8, tw.y + 24.5, 3);
    }
  }

  private sell(tw: Tower): void {
    this.money += Math.floor(tw.invested * 0.7);
    tw.sprite.destroy();
    tw.racket.destroy();
    tw.pips.destroy();
    this.towers = this.towers.filter((t) => t !== tw);
    sfx.coin();
    this.select(null);
  }

  // ---------------------------------------------------------------- Olas
  private intro(): void {
    const c = this.add.container(MAP_W / 2, 360);
    const w = 640, h = 220;
    c.add(panel(this, -w / 2, -h / 2, w, h, 0x0b2440, 0.94));
    c.add(txt(this, 0, -80, `${TIER_LABEL[this.t.tier]} · ${this.t.city}`, 34, hex(TIER_COLOR[this.t.tier]), true).setOrigin(0.5));
    c.add(txt(this, 0, -36, this.endless ? 'Pachanga infinita: ¿cuántas rondas aguantas?' : this.t.blurb, 17, '#d7ecff').setOrigin(0.5).setWordWrapWidth(580).setAlign('center'));
    const newP = PLAYERS.find((p) => p.unlockAt === this.tIndex && this.tIndex > 0);
    let y = 10;
    if (newP && !this.endless) {
      c.add(this.add.image(-200, 40, 'p_' + newP.id).setScale(1.3));
      c.add(txt(this, -160, 22, `¡Nuevo fichaje: ${newP.name}!`, 18, '#e6ff3a', true));
      c.add(txt(this, -160, 48, newP.role, 14, '#ffd54f'));
      y = 90;
    } else {
      c.add(
        txt(this, 0, 20, `${this.endless ? 'Sin límite de olas' : this.totalWaves + ' olas'} · ${this.diff.label} · ${this.maxLives} vidas`, 18, '#ffd54f', true).setOrigin(0.5)
      );
      y = 70;
    }
    c.add(txt(this, 0, y, 'Coloca jugadores y pulsa ▶ Empezar', 14, '#9be7ff').setOrigin(0.5));
    c.setScale(0.7).setAlpha(0);
    this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 300, ease: 'Back.easeOut' });
    this.time.delayedCall(3200, () => this.tweens.add({ targets: c, alpha: 0, duration: 400, onComplete: () => c.destroy() }));
  }

  private callWave(): void {
    if (this.over || this.modal || this.spawners.length || this.wave >= this.totalWaves) return;
    if (this.enemies.length && this.wave > 0) {
      const bonus = 10 + this.wave * 2;
      this.money += bonus;
      this.floatText(MAP_W / 2, 80, `+${bonus} por adelantar`, '#ffd54f', 18);
    }
    const w: Wave = this.endless ? makeEndlessWave(this.wave) : makeWave(this.tIndex, this.wave, this.totalWaves, this.t.boss);
    const hpMult = w.hpMult * this.diff.hp;
    for (const gr of w.groups) this.spawners.push({ type: gr.type, left: gr.count, gap: gr.gap, t: gr.delay, hpMult });
    this.wave++;
    this.autoTimer = -1;
    sfx.whistle();
    const label = waveLabel(this.wave - 1, this.totalWaves);
    this.banner(label === 'FINAL' ? '¡¡FINAL!!' : label);
    this.refreshHud();
  }

  private banner(s: string): void {
    const t = txt(this, MAP_W / 2, 300, s, 56, '#e6ff3a', true).setOrigin(0.5).setAlpha(0).setScale(0.5);
    this.tweens.add({ targets: t, alpha: 1, scale: 1, duration: 250, ease: 'Back.easeOut', hold: 600, yoyo: true, onComplete: () => t.destroy() });
  }

  private spawn(type: string, hpMult: number, dist = 0): Enemy {
    const def = ENEMIES[type];
    const hp = def.hp * hpMult;
    const sprite = this.add.image(-100, -100, 'ball_' + type);
    this.layerEnemies.add(sprite);
    const e: Enemy = { def, hp, maxHp: hp, dist, x: 0, y: 0, slowUntil: 0, slowF: 0, dotUntil: 0, dotDps: 0, spawnT: def.spawn?.every ?? 0, sprite, alive: true, wob: Math.random() * 6, mult: hpMult };
    this.track.at(dist, e);
    sprite.setPosition(e.x, e.y);
    this.enemies.push(e);
    return e;
  }

  // ---------------------------------------------------------------- Bucle
  update(_time: number, delta: number): void {
    if (this.paused || this.over) {
      this.drawOverlay();
      return;
    }
    const steps = this.speed;
    const dt = Math.min(delta, 50) / 1000;
    for (let i = 0; i < steps; i++) this.step(dt);
    this.drawOverlay();
    this.drawBars();
  }

  private step(dt: number): void {
    this.gt += dt;
    // aparición de bolas
    for (const s of this.spawners) {
      s.t -= dt;
      while (s.t <= 0 && s.left > 0) {
        this.spawn(s.type, s.hpMult);
        s.left--;
        s.t += s.gap;
      }
    }
    const before = this.spawners.length;
    this.spawners = this.spawners.filter((s) => s.left > 0);
    if (before !== this.spawners.length) this.refreshHud();

    // bolas
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const slowed = e.slowUntil > this.gt;
      const v = e.def.speed * (slowed ? 1 - e.slowF : 1);
      e.dist += v * dt;
      if (e.def.regen && e.hp < e.maxHp) e.hp = Math.min(e.maxHp, e.hp + e.def.regen * dt * (e.maxHp / e.def.hp));
      if (e.dotUntil > this.gt) {
        e.hp -= e.dotDps * dt;
        if (e.hp <= 0) {
          this.kill(e, e.dotSrc);
          continue;
        }
      }
      if (e.def.spawn) {
        e.spawnT -= dt;
        if (e.spawnT <= 0) {
          e.spawnT = e.def.spawn.every;
          const child = this.spawn(e.def.spawn.id, (e.maxHp / e.def.hp) * 0.5, Math.max(0, e.dist - 10));
          child.dist = e.dist;
        }
      }
      if (e.dist >= this.track.total) {
        this.leak(e);
        continue;
      }
      this.track.at(e.dist, e);
      e.wob += dt * 8;
      const bob = e.def.boss ? 0 : Math.sin(e.wob) * 1.5;
      e.sprite.setPosition(e.x, e.y + bob);
      if (!e.def.boss) e.sprite.rotation += (v * dt) / e.def.radius;
      if (slowed) e.sprite.setTint(0x9fd8ff);
      else if (e.dotUntil > this.gt) e.sprite.setTint(0xb7ff9f);
      else e.sprite.clearTint();
    }
    this.enemies = this.enemies.filter((e) => e.alive);

    // auras
    for (const t of this.towers) t.auraMult = 1;
    for (const a of this.towers) {
      if (!a.stats.aura) continue;
      for (const t of this.towers) {
        if (t !== a && Phaser.Math.Distance.Between(a.x, a.y, t.x, t.y) <= a.stats.range) t.auraMult += a.stats.aura;
      }
    }

    // torres
    for (const t of this.towers) {
      t.cd -= dt * t.stats.rate * t.auraMult;
      if (t.cd > 0) continue;
      const targets = this.pickTargets(t, 1 + t.stats.multi);
      if (!targets.length) {
        t.cd = 0;
        continue;
      }
      t.cd = 1;
      for (const e of targets) this.fire(t, e);
      const dir = targets[0].x < t.x ? -1 : 1;
      t.sprite.setFlipX(dir < 0);
      t.racket.setX(t.x + 15 * dir).setFlipX(dir < 0);
      this.tweens.add({ targets: t.racket, angle: { from: -60 * dir, to: 40 * dir }, duration: 120, ease: 'Quad.easeOut' });
      sfx.pock();
    }

    // proyectiles
    for (const p of this.projs) {
      if (p.target && p.target.alive) {
        p.tx = p.target.x;
        p.ty = p.target.y;
      }
      const dx = p.tx - p.sprite.x, dy = p.ty - p.sprite.y;
      const d = Math.hypot(dx, dy);
      const stepLen = p.speed * dt;
      if (d <= stepLen + 4) {
        p.sprite.setPosition(p.tx, p.ty);
        this.impact(p);
      } else {
        p.sprite.x += (dx / d) * stepLen;
        p.sprite.y += (dy / d) * stepLen;
        p.sprite.rotation += dt * 20;
      }
    }
    this.projs = this.projs.filter((p) => p.sprite.active);

    // fin de ola / victoria
    if (!this.spawners.length && !this.enemies.length && this.wave > 0 && !this.over) {
      if (this.wave >= this.totalWaves) {
        this.victory();
      } else if (this.autoTimer < 0) {
        const bonus = Math.round((20 + this.wave * 3) * this.diff.money);
        this.money += bonus;
        this.floatText(MAP_W / 2, 80, `Ola superada +${bonus}`, '#9cff8f', 20);
        sfx.coin();
        this.autoTimer = this.autoNext ? 1.5 : Infinity;
        if (this.endless) {
          const best = save.endlessBest[this.t.id] ?? 0;
          if (this.wave > best) {
            save.endlessBest[this.t.id] = this.wave;
            persist();
          }
        }
        this.refreshHud();
      } else if (this.autoTimer !== Infinity) {
        this.autoTimer -= dt;
        if (this.autoTimer <= 0) this.callWave();
      } else if (this.autoNext) {
        this.autoTimer = 1.5;
      }
    }
  }

  private pickTargets(t: Tower, n: number): Enemy[] {
    const r2 = t.stats.range * t.stats.range;
    const inRange = this.enemies.filter((e) => e.alive && (e.x - t.x) ** 2 + (e.y - t.y) ** 2 <= r2);
    if (!inRange.length) return [];
    const key: Record<Targeting, (e: Enemy) => number> = {
      first: (e) => -e.dist,
      last: (e) => e.dist,
      strong: (e) => -e.hp,
      close: (e) => (e.x - t.x) ** 2 + (e.y - t.y) ** 2
    };
    inRange.sort((a, b) => key[t.target](a) - key[t.target](b));
    return inRange.slice(0, n);
  }

  private fire(t: Tower, e: Enemy): void {
    const sprite = this.add.image(t.racket.x, t.y - 22, 'proj');
    this.layerFx.add(sprite);
    const crit = Math.random() < t.stats.crit;
    if (crit) sprite.setTint(0xff5252).setScale(1.4);
    this.projs.push({ sprite, target: e, tx: e.x, ty: e.y, speed: t.def.projSpeed, dmg: t.stats.dmg * (crit ? 2 : 1), tower: t, chainLeft: t.stats.chain, hit: new Set() });
  }

  private impact(p: Proj): void {
    const s = p.tower.stats;
    const e = p.target && p.target.alive ? p.target : null;
    if (e) {
      p.hit.add(e);
      this.damage(e, p.dmg, p.tower);
      if (e.alive) this.applyEffects(e, p.tower);
    }
    if (s.splash > 0) {
      this.emitter.setParticleTint(0xffe082);
      this.emitter.explode(8, p.tx, p.ty);
      const ring = this.add.circle(p.tx, p.ty, s.splash, 0xfff59d, 0.25);
      this.layerFx.add(ring);
      this.tweens.add({ targets: ring, alpha: 0, scale: 1.2, duration: 220, onComplete: () => ring.destroy() });
      for (const o of this.enemies) {
        if (o === e || !o.alive) continue;
        if ((o.x - p.tx) ** 2 + (o.y - p.ty) ** 2 <= s.splash * s.splash) {
          this.damage(o, p.dmg * 0.6, p.tower);
          if (o.alive) this.applyEffects(o, p.tower);
        }
      }
    }
    // rebotes
    if (p.chainLeft > 0) {
      let best: Enemy | null = null, bd = 150 * 150;
      for (const o of this.enemies) {
        if (!o.alive || p.hit.has(o)) continue;
        const d = (o.x - p.tx) ** 2 + (o.y - p.ty) ** 2;
        if (d < bd) {
          bd = d;
          best = o;
        }
      }
      if (best) {
        p.chainLeft--;
        p.target = best;
        p.tx = best.x;
        p.ty = best.y;
        p.dmg *= 0.8;
        return;
      }
    }
    p.sprite.destroy();
  }

  private applyEffects(e: Enemy, t: Tower): void {
    const s = t.stats;
    const resist = e.def.knockResist ?? 0;
    if (s.slow > 0) {
      const f = s.slow * (e.def.boss ? 0.5 : 1);
      if (f >= e.slowF || e.slowUntil < this.gt) e.slowF = f;
      e.slowUntil = Math.max(e.slowUntil, this.gt + s.slowTime / 1000);
    }
    if (s.dot > 0) {
      e.dotDps = Math.max(e.dotDps * (e.dotUntil > this.gt ? 1 : 0), s.dot);
      e.dotUntil = this.gt + 3;
      e.dotSrc = t;
    }
    if (s.knock > 0 && resist < 1) {
      e.dist = Math.max(0, e.dist - s.knock * (1 - resist) * (0.5 + Math.random() * 0.5));
    }
  }

  private damage(e: Enemy, amount: number, t?: Tower): void {
    const armor = t?.stats.pierce ? 0 : e.def.armor;
    const real = Math.max(amount * 0.35, amount - armor);
    e.hp -= real;
    if (e.hp <= 0) this.kill(e, t);
  }

  private kill(e: Enemy, t?: Tower): void {
    if (!e.alive) return;
    e.alive = false;
    const reward = Math.max(1, Math.round(e.def.reward * this.diff.money * Math.sqrt(e.mult))) + (t?.stats.money ?? 0);
    this.money += reward;
    if (t) {
      t.kills++;
      if (t.stats.money) this.floatText(e.x, e.y - 12, `+${reward}`, '#ffd54f', 13);
    }
    this.emitter.setParticleTint(e.def.boss ? 0xff7043 : 0xe6ff3a);
    this.emitter.explode(e.def.boss ? 40 : 10, e.x, e.y);
    e.sprite.destroy();
    sfx.pop();
    if (e.def.split) {
      for (let i = 0; i < e.def.split.count; i++) {
        const c = this.spawn(e.def.split.id, e.maxHp / e.def.hp, Math.max(0, e.dist - i * 14));
        c.sprite.setPosition(c.x, c.y);
      }
    }
    if (e.def.boss) {
      this.cameras.main.shake(300, 0.01);
      this.floatText(e.x, e.y - 30, '¡JEFE ELIMINADO!', '#ff7043', 26);
    }
    this.refreshHud();
  }

  private leak(e: Enemy): void {
    e.alive = false;
    e.sprite.destroy();
    this.lives -= e.def.lives;
    sfx.glass();
    this.cameras.main.shake(150, 0.006);
    const flash = this.add.rectangle(MAP_W / 2, MAP_H / 2, MAP_W, MAP_H, 0xff1744, 0.18);
    this.tweens.add({ targets: flash, alpha: 0, duration: 300, onComplete: () => flash.destroy() });
    this.refreshHud();
    if (this.lives <= 0) this.defeat();
  }

  private floatText(x: number, y: number, s: string, color: string, size: number): void {
    const t = txt(this, x, y, s, size, color, true).setOrigin(0.5);
    this.tweens.add({ targets: t, y: y - 36, alpha: 0, duration: 900, ease: 'Quad.easeOut', onComplete: () => t.destroy() });
  }

  private drawOverlay(): void {
    const g = this.overlay;
    g.clear();
    if (this.selected) {
      const t = this.selected;
      g.fillStyle(0xffffff, 0.1);
      g.fillCircle(t.x, t.y, t.stats.range);
      g.lineStyle(2, 0xffffff, 0.6);
      g.strokeCircle(t.x, t.y, t.stats.range);
    }
    if (this.placing && this.ghost.visible) {
      const ok = this.canPlace(this.ghost.x, this.ghost.y) && this.money >= this.placing.cost;
      const r = this.placing.range;
      g.fillStyle(ok ? 0x76ff03 : 0xff1744, 0.16);
      g.fillCircle(this.ghost.x, this.ghost.y, r);
      g.lineStyle(2, ok ? 0x76ff03 : 0xff1744, 0.8);
      g.strokeCircle(this.ghost.x, this.ghost.y, r);
      this.ghost.setTint(ok ? 0xffffff : 0xff8080);
    }
    for (const t of this.towers) {
      if (t.auraMult > 1) {
        g.lineStyle(2, 0xffd54f, 0.5);
        g.strokeCircle(t.x, t.y + 16, 14);
      }
    }
  }

  private drawBars(): void {
    const g = this.bars;
    g.clear();
    for (const e of this.enemies) {
      if (e.hp >= e.maxHp) continue;
      const w = e.def.boss ? 64 : Math.max(20, e.def.radius * 2.4);
      const y = e.y - e.def.radius - (e.def.boss ? 14 : 8);
      g.fillStyle(0x000000, 0.6);
      g.fillRect(e.x - w / 2 - 1, y - 1, w + 2, 6);
      const f = Math.max(0, e.hp / e.maxHp);
      g.fillStyle(f > 0.5 ? 0x76ff03 : f > 0.25 ? 0xffc400 : 0xff1744, 1);
      g.fillRect(e.x - w / 2, y, w * f, 4);
    }
  }

  // ---------------------------------------------------------------- Modales
  private openModal(w: number, h: number): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0).setDepth(100);
    const dim = this.add.rectangle(640, 360, 1280, 720, 0x000000, 0.6).setInteractive();
    c.add(dim);
    c.add(panel(this, 640 - w / 2, 360 - h / 2, w, h, 0x0b2440, 0.97));
    this.modal = c;
    return c;
  }

  private openPause(): void {
    if (this.modal || this.over) return;
    this.paused = true;
    const c = this.openModal(420, 340);
    c.add(txt(this, 640, 230, 'Tiempo muerto', 34, '#e6ff3a', true).setOrigin(0.5));
    c.add(new Button(this, 640, 300, 280, 54, 'Seguir jugando', 0x2e7d32, () => this.closeModal(), { size: 20 }));
    c.add(new Button(this, 640, 368, 280, 54, 'Reiniciar torneo', 0xf57c00, () => this.scene.restart({ tIndex: this.tIndex, endless: this.endless }), { size: 20 }));
    c.add(new Button(this, 640, 436, 280, 54, 'Abandonar', 0x8e2b2b, () => this.scene.start('Circuit', { endless: this.endless }), { size: 20 }));
  }

  private closeModal(): void {
    this.modal?.destroy();
    this.modal = null;
    this.paused = false;
  }

  private victory(): void {
    this.over = true;
    const ratio = this.lives / this.maxLives;
    const stars = ratio >= 0.9 ? 3 : ratio >= 0.5 ? 2 : 1;
    const prev = save.stars[this.t.id] ?? 0;
    if (stars > prev) save.stars[this.t.id] = stars;
    persist();
    sfx.win();
    const c = this.openModal(560, 380);
    const title = stars === 3 ? '¡CAMPEÓN!' : stars === 2 ? '¡Finalista!' : 'Semifinalista';
    c.add(txt(this, 640, 220, title, 46, '#e6ff3a', true).setOrigin(0.5));
    c.add(txt(this, 640, 268, `${TIER_LABEL[this.t.tier]} ${this.t.city}`, 22, '#ffffff', true).setOrigin(0.5));
    for (let i = 0; i < 3; i++) {
      const st = this.add.image(580 + i * 60, 324, 'star').setScale(0).setAlpha(i < stars ? 1 : 0.2);
      c.add(st);
      this.tweens.add({ targets: st, scale: 1.5, duration: 300, delay: 200 + i * 180, ease: 'Back.easeOut' });
    }
    const pts = Math.round(TIER_POINTS[this.t.tier] * STAR_SHARE[stars]);
    c.add(txt(this, 640, 372, `+${pts} puntos de ranking · ${this.lives}/${this.maxLives} vidas`, 17, '#ffd54f', true).setOrigin(0.5));
    const nextI = this.tIndex + 1;
    if (nextI < TOURNAMENTS.length) {
      c.add(new Button(this, 520, 450, 220, 54, 'Siguiente torneo', 0x2e7d32, () => this.scene.start('Game', { tIndex: nextI, endless: false }), { size: 18 }));
      c.add(new Button(this, 760, 450, 220, 54, 'Circuito', 0x1565c0, () => this.scene.start('Circuit', { endless: false }), { size: 18 }));
    } else {
      c.add(txt(this, 640, 410, '¡Has completado el circuito mundial! Eres el número 1.', 17, '#9cff8f', true).setOrigin(0.5));
      c.add(new Button(this, 640, 460, 240, 50, 'Circuito', 0x1565c0, () => this.scene.start('Circuit', { endless: false }), { size: 18 }));
    }
  }

  private defeat(): void {
    if (this.over) return;
    this.over = true;
    sfx.lose();
    const c = this.openModal(540, 330);
    c.add(txt(this, 640, 240, this.endless ? 'Fin de la pachanga' : 'Eliminado', 44, '#ff8a9a', true).setOrigin(0.5));
    const where = this.endless ? `Has aguantado hasta la ronda ${this.wave}` : `Caíste en ${waveLabel(this.wave - 1, this.totalWaves)} (${this.wave}/${this.totalWaves})`;
    c.add(txt(this, 640, 300, where, 19, '#ffffff', true).setOrigin(0.5));
    if (this.endless) {
      const best = save.endlessBest[this.t.id] ?? 0;
      if (this.wave - 1 > best) {
        save.endlessBest[this.t.id] = this.wave - 1;
        persist();
      }
      c.add(txt(this, 640, 336, `Récord en esta sede: ronda ${save.endlessBest[this.t.id] ?? 0}`, 16, '#ffd54f').setOrigin(0.5));
    } else {
      c.add(txt(this, 640, 336, 'Consejo: mezcla jugadores de freno, área y remate.', 15, '#9be7ff').setOrigin(0.5));
    }
    c.add(new Button(this, 525, 420, 210, 54, 'Revancha', 0xf57c00, () => this.scene.restart({ tIndex: this.tIndex, endless: this.endless }), { size: 20 }));
    c.add(new Button(this, 755, 420, 210, 54, 'Circuito', 0x1565c0, () => this.scene.start('Circuit', { endless: this.endless }), { size: 20 }));
  }
}
