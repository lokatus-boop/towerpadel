import Phaser from 'phaser';
import { PLAYERS, PlayerDef, MAX_PATH, MAX_TOTAL } from '../data/players';
import { ShotFx, SHOT_INFO, describeFx } from '../data/shots';
import { ENEMIES, EnemyDef } from '../data/enemies';
import { TOURNAMENTS, MAPS, Tournament, TIER_LABEL, TIER_COLOR, TIER_POINTS, Wave, makeWave, makeEndlessWave, waveLabel } from '../data/tournaments';
import { PathTrack, drawMap, distToAny, MAP_W, MAP_H, PATH_W } from '../systems/mapdraw';
import { Button, txt, panel, hex } from '../systems/ui';
import { save, persist, DIFF, highestUnlocked, playersTop, STAR_SHARE } from '../systems/save';
import { sfx } from '../systems/audio';
import { setupCamera, go, TS } from '../systems/view';
import { cover, ballArt } from '../systems/art';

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
  shadow: Phaser.GameObjects.Image;
  alive: boolean;
  wob: number;
  bs: number;
  track: PathTrack;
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
  bs: number;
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
  hist: { x: number; y: number }[];
  crit: boolean;
}

interface Spawner {
  type: string;
  left: number;
  gap: number;
  t: number;
  hpMult: number;
}

const SIDE_X = MAP_W;
const TOKEN_H = 70;

export class GameScene extends Phaser.Scene {
  private t!: Tournament;
  private tIndex = 0;
  private endless = false;
  private tracks: PathTrack[] = [];
  private lane = 0;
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
  private gx = 0;
  private gy = 0;
  private trails!: Phaser.GameObjects.Graphics;
  private layerShadows!: Phaser.GameObjects.Layer;
  private moneyIcon!: Phaser.GameObjects.Image;
  private overlay!: Phaser.GameObjects.Graphics;
  private bars!: Phaser.GameObjects.Graphics;
  private layerEnemies!: Phaser.GameObjects.Layer;
  private layerTowers!: Phaser.GameObjects.Layer;
  private layerFx!: Phaser.GameObjects.Layer;

  private moneyTxt!: Phaser.GameObjects.Text;
  private livesTxt!: Phaser.GameObjects.Text;
  private waveTxt!: Phaser.GameObjects.Text;
  private roundTxt!: Phaser.GameObjects.Text;
  private shopBtns: { def: PlayerDef; btn: Button; open: boolean; sel: Phaser.GameObjects.Graphics }[] = [];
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
    // más dinero inicial cuando hay que defender varias entradas
    this.money = Math.round(this.t.money * (this.endless ? 1.1 : 1) * this.diff.money * (1 + 0.2 * (MAPS[this.t.map].paths.length - 1)));
    this.lives = this.maxLives = this.diff.lives;
  }

  create(): void {
    const map = MAPS[this.t.map];
    this.tracks = map.paths.map((p) => new PathTrack(p));
    this.lane = 0;
    setupCamera(this);
    this.input.enabled = true;
    drawMap(this, map, this.t.theme, this.tracks, this.t.id);
    this.ambient();

    this.overlay = this.add.graphics();
    this.layerShadows = this.add.layer();
    this.layerTowers = this.add.layer();
    this.layerEnemies = this.add.layer();
    this.trails = this.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
    this.layerFx = this.add.layer();
    this.bars = this.add.graphics();
    this.emitter = this.add.particles(0, 0, 'spark', {
      speed: { min: 60, max: 220 },
      lifespan: 420,
      scale: { start: 0.55, end: 0 },
      alpha: { start: 1, end: 0 },
      blendMode: Phaser.BlendModes.ADD,
      emitting: false
    });
    this.layerFx.add(this.emitter);
    this.ghost = this.add.image(0, 0, 'pt_tapon').setOrigin(0.5, 1).setAlpha(0.75).setVisible(false);

    this.buildHud();
    this.buildSidebar();
    this.bindInput();
    this.intro();
  }

  // ---------------------------------------------------------------- HUD / UI
  private buildHud(): void {
    const g = this.add.graphics();
    g.fillGradientStyle(0x06121f, 0x06121f, 0x06121f, 0x06121f, 0.9, 0.9, 0.55, 0.55);
    g.fillRect(0, 0, MAP_W, 46);
    g.fillStyle(0x9be7ff, 0.25);
    g.fillRect(0, 46, MAP_W, 2);
    g.fillStyle(shadeTier(TIER_COLOR[this.t.tier]), 1);
    g.fillRoundedRect(10, 9, 136, 30, 15);
    g.fillStyle(TIER_COLOR[this.t.tier], 1);
    g.fillRoundedRect(10, 7, 136, 28, 14);
    g.lineStyle(2, 0x0a1426, 1);
    g.strokeRoundedRect(10, 7, 136, 30, 15);
    txt(this, 78, 22, TIER_LABEL[this.t.tier], 17, '#ffffff', true).setOrigin(0.5);
    txt(this, 158, 9, `${this.t.city}${this.endless ? ' · Pachanga infinita' : ''}`, 24, '#ffffff', true);
    this.waveTxt = txt(this, MAP_W - 16, 9, '', 22, '#e6ff3a', true).setOrigin(1, 0);
    this.roundTxt = txt(this, MAP_W / 2 + 150, 11, '', 20, '#bfe9ff', true).setOrigin(0.5, 0);
  }

  private buildSidebar(): void {
    const x = SIDE_X;
    const g = this.add.graphics();
    g.fillGradientStyle(0x12335e, 0x12335e, 0x071428, 0x071428, 1);
    g.fillRect(x, 0, 240, 720);
    g.fillStyle(0x0a1426, 1);
    g.fillRect(x, 0, 4, 720);
    g.fillStyle(0x9be7ff, 0.35);
    g.fillRect(x + 4, 0, 2, 720);
    for (const [px, w] of [[x + 10, 116], [x + 132, 100]] as [number, number][]) {
      g.fillStyle(0x0a1426, 0.9);
      g.fillRoundedRect(px, 8, w, 38, 19);
      g.lineStyle(2, 0x9be7ff, 0.3);
      g.strokeRoundedRect(px, 8, w, 38, 19);
    }
    this.moneyIcon = this.add.image(x + 30, 27, 'coin').setScale(1.15 * TS);
    this.moneyTxt = txt(this, x + 48, 11, '', 26, '#ffd54f', true);
    this.add.image(x + 152, 27, 'heart').setScale(1.15 * TS);
    this.livesTxt = txt(this, x + 170, 11, '', 26, '#ff8a9a', true);
    txt(this, x + 120, 52, 'FICHAJES', 17, '#9be7ff', true).setOrigin(0.5, 0);

    const top = save.cheats.jugadores ? playersTop() : this.endless ? Math.max(highestUnlocked(), this.tIndex) : this.tIndex;
    PLAYERS.forEach((p, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const CW = 112, CH = 94;
      const bx = x + 63 + col * 116, by = 76 + CH / 2 + row * 97;
      const open = top >= p.unlockAt;
      const short = p.name.split(' ').slice(1).join(' ');
      const btn = new Button(this, bx, by, CW, CH, '', open ? p.look.shirt : 0x1c2533, () => {
        if (!open) {
          this.showLockedInfo(p);
          return;
        }
        if (this.placing === p) this.cancelPlacing();
        else this.startPlacing(p);
      }, { size: 15 });
      // retrato ilustrado recortado como cromo
      const pt = this.add.image(0, -CH / 2 + 3, 'pt_' + p.id).setOrigin(0.5, 0);
      const sc = (CW - 4) / pt.width;
      const cw = (CW - 8) / sc, ch = (CH - 30) / sc;
      pt.setScale(sc).setCrop((pt.width - cw) / 2, 0, cw, ch);
      if (!open) pt.setTint(0x0a101c);
      const strip = this.add.graphics();
      strip.fillStyle(0x0a1426, 0.82);
      strip.fillRoundedRect(-CW / 2 + 3, CH / 2 - 30, CW - 6, 24, { tl: 0, tr: 0, bl: 9, br: 9 });
      const items: Phaser.GameObjects.GameObject[] = [pt, strip];
      if (open) {
        items.push(fit(txt(this, 0, CH / 2 - 29, short, 14, '#ffffff', true).setOrigin(0.5, 0), CW - 12));
        const pill = this.add.graphics();
        pill.fillStyle(0x0a1426, 0.9);
        pill.fillRoundedRect(CW / 2 - 52, -CH / 2 + 6, 46, 20, 10);
        items.push(pill, this.add.image(CW / 2 - 42, -CH / 2 + 16, 'coin').setScale(0.55 * TS), txt(this, CW / 2 - 9, -CH / 2 + 6, `${p.cost}`, 14, '#ffe57f', true).setOrigin(1, 0));
      } else {
        const t = TOURNAMENTS[p.unlockAt];
        items.push(
          this.add.image(0, -22, 'lock').setScale(1.1 * TS),
          fit(txt(this, 0, -4, `Se ficha en ${t.city}`, 11, '#c5d3e6', false).setOrigin(0.5, 0), CW - 12),
          fit(txt(this, 0, CH / 2 - 29, short, 14, '#8fa3bd', true).setOrigin(0.5, 0), CW - 12)
        );
      }
      const sel = this.add.graphics();
      sel.lineStyle(4, 0xe6ff3a, 1);
      sel.strokeRoundedRect(-CW / 2 - 3, -CH / 2 - 3, CW + 6, CH + 6, 15);
      sel.setVisible(false);
      items.push(sel);
      btn.addFace(...items);
      this.shopBtns.push({ def: p, btn, open, sel });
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
    if (save.cheats.pasta) this.money = Math.max(this.money, 999999);
    this.moneyTxt.setText(save.cheats.pasta ? '∞' : `${this.money}`);
    this.livesTxt.setText(`${Math.max(0, this.lives)}`);
    const tot = this.endless ? '∞' : `${this.totalWaves}`;
    this.waveTxt.setText(`Ola ${Math.max(1, this.wave)}/${tot}`);
    this.roundTxt.setText(this.wave > 0 ? waveLabel(this.wave - 1, this.totalWaves) : 'Calentamiento');
    for (const s of this.shopBtns) {
      if (s.open) s.btn.setEnabled(this.money >= s.def.cost || this.placing === s.def);
      s.sel.setVisible(this.placing === s.def);
    }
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
      if (this.placing && p.worldX < MAP_W) this.moveGhost(p.worldX, p.worldY);
    });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      sfx.unlock();
      if (this.modal || this.over) return;
      const px = p.worldX, py = p.worldY;
      if (px >= MAP_W) return;
      if (p.rightButtonDown()) {
        this.cancelPlacing();
        this.select(null);
        return;
      }
      if (this.placing) {
        this.moveGhost(px, py);
        if (this.canPlace(px, py)) this.place(this.placing, px, py);
        return;
      }
      const tw = this.towers.find((t) => Phaser.Math.Distance.Between(t.x, t.y, px, py) < 28);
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

  private moveGhost(x: number, y: number): void {
    this.gx = x;
    this.gy = y;
    this.ghost.setPosition(x, y + 14).setVisible(true);
  }

  private startPlacing(p: PlayerDef): void {
    if (this.money < p.cost) return;
    this.select(null);
    this.placing = p;
    this.ghost.setTexture('pt_' + p.id).setVisible(false);
    this.ghost.setScale(TOKEN_H / this.ghost.height);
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
    if (distToAny(this.tracks, x, y) < PATH_W / 2 + 15) return false;
    return !this.towers.some((t) => Phaser.Math.Distance.Between(t.x, t.y, x, y) < 38);
  }

  private place(p: PlayerDef, x: number, y: number): void {
    if (this.money < p.cost) return;
    this.money -= p.cost;
    const sprite = this.add.image(x, y + 14, 'pt_' + p.id).setOrigin(0.5, 1);
    const bs = TOKEN_H / sprite.height;
    const racket = this.add.image(x + 14, y - 30, 'r_' + p.id).setVisible(false);
    const pips = this.add.graphics();
    this.layerTowers.add([sprite, racket, pips]);
    const tw: Tower = { def: p, x, y, levels: [0, 0], invested: p.cost, cd: 0.3, stats: this.calcStats(p, [0, 0]), auraMult: 1, target: 'first', sprite, racket, pips, kills: 0, bs };
    this.drawPips(tw);
    this.towers.push(tw);
    sprite.setDepth(y);
    racket.setDepth(y + 1);
    pips.setDepth(y - 1);
    sprite.setScale(0.2 * bs);
    this.tweens.add({ targets: sprite, scale: bs, duration: 300, ease: 'Back.easeOut', onComplete: () => this.idle(tw) });
    this.dust(x, y + 18);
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
    tw.sprite.setScale(tw.bs).setAngle(0);
    this.tweens.add({ targets: tw.sprite, scale: tw.bs * 1.18, duration: 130, yoyo: true, onComplete: () => this.idle(tw) });
    this.emitter.setParticleTint(0xffd54f);
    this.emitter.explode(18, tw.x, tw.y - 10);
    const ring = this.add.image(tw.x, tw.y + 10, 'ring').setScale(0.2 * TS).setTint(0xffd54f).setBlendMode(Phaser.BlendModes.ADD);
    this.layerFx.add(ring);
    this.tweens.add({ targets: ring, scale: 1.4 * TS, alpha: 0, duration: 450, onComplete: () => ring.destroy() });
    this.showTowerInfo(tw);
  }

  private drawPips(tw: Tower): void {
    const g = tw.pips;
    g.clear();
    // peana del jugador
    g.fillStyle(0x000000, 0.35);
    g.fillEllipse(tw.x + 2, tw.y + 16, 50, 18);
    g.fillStyle(shadeTier(tw.def.look.shirt), 1);
    g.fillEllipse(tw.x, tw.y + 15, 46, 16);
    g.fillStyle(tw.def.look.shirt, 1);
    g.fillEllipse(tw.x, tw.y + 13, 46, 14);
    g.lineStyle(2, 0xffffff, 0.8);
    g.strokeEllipse(tw.x, tw.y + 13, 46, 14);
    const total = tw.levels[0] + tw.levels[1];
    if (!total) return;
    const w = total * 8;
    g.fillStyle(0x06121f, 0.75);
    g.fillRoundedRect(tw.x - w / 2 - 3, tw.y + 24, w + 6, 9, 4);
    for (let i = 0; i < total; i++) {
      g.fillStyle(i < tw.levels[0] ? 0x42a5f5 : 0xce93d8, 1);
      g.fillCircle(tw.x - w / 2 + 4 + i * 8, tw.y + 28.5, 3);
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
    const c = this.add.container(MAP_W / 2, 400).setDepth(55);
    const w = 640, h = 220;
    const frame = this.add.graphics();
    frame.fillStyle(0x0a1426, 1);
    frame.fillRoundedRect(-w / 2 - 4, -h / 2 - 184, w + 8, 196, 18);
    c.add(frame);
    c.add(cover(this.add.image(0, -h / 2 - 88, 'sede_' + this.t.id), w - 4, 176));
    c.add(panel(this, -w / 2, -h / 2, w, h, 0x0b2440, 0.96));
    c.add(txt(this, 0, -80, this.t.city === TIER_LABEL[this.t.tier] || this.t.tier === 'Finals' ? this.t.city : `${TIER_LABEL[this.t.tier]} · ${this.t.city}`, 34, hex(TIER_COLOR[this.t.tier]), true).setOrigin(0.5));
    c.add(txt(this, 0, -36, this.endless ? 'Pachanga infinita: ¿cuántas rondas aguantas?' : this.t.blurb, 17, '#d7ecff').setOrigin(0.5).setWordWrapWidth(580).setAlign('center'));
    const newP = PLAYERS.find((p) => p.unlockAt === this.tIndex && this.tIndex > 0);
    let y = 10;
    if (newP && !this.endless) {
      const pt = this.add.image(-235, 106, 'pt_' + newP.id).setOrigin(0.5, 1);
      pt.setScale(112 / pt.height);
      c.add(pt);
      c.add(txt(this, -150, 22, `¡Nuevo fichaje: ${newP.name}!`, 20, '#e6ff3a', true));
      c.add(txt(this, -150, 50, `${newP.nick} · ${newP.role}`, 15, '#ffd54f'));
      y = 90;
    } else {
      c.add(
        txt(this, 0, 20, `${this.endless ? 'Sin límite de olas' : this.totalWaves + ' olas'} · ${this.diff.label} · ${this.maxLives} vidas${this.tracks.length > 1 ? ` · ¡${this.tracks.length} entradas!` : ''}`, 18, '#ffd54f', true).setOrigin(0.5)
      );
      y = 70;
    }
    c.add(txt(this, 0, y, 'Coloca jugadores y pulsa ▶ Empezar', 14, '#9be7ff').setOrigin(0.5));
    c.setScale(0.7).setAlpha(0);
    this.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 300, ease: 'Back.easeOut' });
    this.time.delayedCall(newP ? 4200 : 3400, () => this.tweens.add({ targets: c, alpha: 0, duration: 400, onComplete: () => c.destroy() }));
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
    if (w.groups.some((g) => g.type === 'jefe')) this.time.delayedCall(1500, () => this.bossAlert());
    this.refreshHud();
  }

  private bossAlert(): void {
    const c = this.add.container(MAP_W + 260, 360).setDepth(52);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.55);
    g.fillRoundedRect(-250, -150, 500, 300, 24);
    g.lineStyle(4, 0xff1744, 1);
    g.strokeRoundedRect(-250, -150, 500, 300, 24);
    const img = this.add.image(-90, 10, 'art_jefe');
    img.setScale(260 / img.height);
    c.add([g, img, txt(this, 70, -60, '¡JEFE!', 54, '#ff5252', true).setOrigin(0, 0.5), txt(this, 72, 0, 'Lanzabolas 3000', 24, '#ffffff', true), txt(this, 72, 40, 'Dispara bolas mientras avanza.\nQuita 12 vidas si llega.', 14, '#ffd0d0').setLineSpacing(4)]);
    sfx.glass();
    this.cameras.main.shake(250, 0.004);
    this.tweens.add({ targets: c, x: MAP_W / 2, duration: 450, ease: 'Back.easeOut', hold: 1800, yoyo: true, onComplete: () => c.destroy() });
  }

  private banner(s: string): void {
    const c = this.add.container(MAP_W / 2, 300).setDepth(50);
    const g = this.add.graphics();
    const final = s.includes('FINAL') || s.includes('JEFE');
    g.fillStyle(0x000000, 0.35);
    g.fillRect(-MAP_W / 2, -44, MAP_W, 96);
    g.fillStyle(final ? 0xc62828 : 0x0d47a1, 0.92);
    g.fillRect(-MAP_W / 2, -40, MAP_W, 80);
    g.fillStyle(0xffffff, 0.12);
    g.fillRect(-MAP_W / 2, -40, MAP_W, 26);
    g.fillStyle(final ? 0xffd54f : 0xe6ff3a, 1);
    g.fillRect(-MAP_W / 2, -44, MAP_W, 4);
    g.fillRect(-MAP_W / 2, 40, MAP_W, 4);
    const t = txt(this, 0, 0, s, 60, final ? '#ffd54f' : '#e6ff3a', true).setOrigin(0.5);
    c.add([g, t]);
    c.setScale(1, 0).setAlpha(0);
    this.tweens.add({ targets: c, scaleY: 1, alpha: 1, duration: 220, ease: 'Back.easeOut', hold: 750, yoyo: true, onComplete: () => c.destroy() });
    t.setX(-60);
    this.tweens.add({ targets: t, x: 60, duration: 1200, ease: 'Sine.easeInOut' });
  }

  private spawn(type: string, hpMult: number, dist = 0, track?: PathTrack): Enemy {
    track ??= this.tracks[this.lane++ % this.tracks.length];
    const def = ENEMIES[type];
    const hp = def.hp * hpMult;
    const art = def.boss ? { key: 'ball_' + type, scale: TS } : ballArt(this, type, def.radius * 2.3 + 5);
    const sprite = this.add.image(-100, -100, art.key).setScale(art.scale);
    const shadow = this.add.image(-100, -100, 'bshadow').setScale(((def.radius * 2.2) / 40) * TS * 2, TS * (def.radius / 9));
    this.layerShadows.add(shadow);
    this.layerEnemies.add(sprite);
    const e: Enemy = { def, hp, maxHp: hp, dist, x: 0, y: 0, slowUntil: 0, slowF: 0, dotUntil: 0, dotDps: 0, spawnT: def.spawn?.every ?? 0, sprite, shadow, alive: true, wob: Math.random() * 6, bs: art.scale, track, mult: hpMult };
    track.at(dist, e);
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
          const child = this.spawn(e.def.spawn.id, (e.maxHp / e.def.hp) * 0.5, Math.max(0, e.dist - 10), e.track);
          child.dist = e.dist;
        }
      }
      if (e.dist >= e.track.total) {
        this.leak(e);
        continue;
      }
      e.track.at(e.dist, e);
      e.wob += dt * (e.def.boss ? 4 : 5 + v / 25);
      const hop = e.def.boss ? Math.abs(Math.sin(e.wob)) * 2 : Math.abs(Math.sin(e.wob)) * (6 + e.def.radius * 0.4);
      e.sprite.setPosition(e.x, e.y - hop);
      e.shadow.setPosition(e.x + 2, e.y + e.def.radius * 0.7).setAlpha(1 - hop / 30);
      if (!e.def.boss) e.sprite.setScale(e.bs * (1 + (hop < 1.5 ? 0.12 : 0)), e.bs * (hop < 1.5 ? 0.86 : 1));
      if (e.def.boss) e.sprite.setFlipX(Math.abs(e.track.angleAt(e.dist)) > Math.PI / 2);
      if (!e.def.boss) e.sprite.setAngle(Math.sin(e.wob * 0.5) * 10);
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
      t.racket.setX(t.x + 14 * dir);
      this.tweens.add({ targets: t.sprite, angle: { from: -6 * dir, to: 9 * dir }, duration: 90, yoyo: true, ease: 'Quad.easeOut' });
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
        p.hist.unshift({ x: p.sprite.x, y: p.sprite.y });
        if (p.hist.length > 7) p.hist.pop();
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
      first: (e) => e.track.total - e.dist,
      last: (e) => e.dist - e.track.total,
      strong: (e) => -e.hp,
      close: (e) => (e.x - t.x) ** 2 + (e.y - t.y) ** 2
    };
    inRange.sort((a, b) => key[t.target](a) - key[t.target](b));
    return inRange.slice(0, n);
  }

  private fire(t: Tower, e: Enemy): void {
    const sprite = this.add.image(t.racket.x, t.y - 34, 'proj').setScale(TS * (t.def.dmg > 30 ? 1.3 : 1));
    this.layerFx.add(sprite);
    const crit = Math.random() < t.stats.crit;
    if (crit) sprite.setTint(0xff8a80).setScale(1.5 * TS);
    this.projs.push({ sprite, target: e, tx: e.x, ty: e.y, speed: t.def.projSpeed, dmg: t.stats.dmg * (crit ? 2 : 1), tower: t, chainLeft: t.stats.chain, hit: new Set(), hist: [], crit });
  }

  private impact(p: Proj): void {
    const s = p.tower.stats;
    const e = p.target && p.target.alive ? p.target : null;
    if (e) {
      p.hit.add(e);
      const pop = this.add.image(p.tx, p.ty, 'ring').setScale(0.12 * TS).setBlendMode(Phaser.BlendModes.ADD).setTint(p.crit ? 0xff8a80 : 0xf4ff81);
      this.layerFx.add(pop);
      this.tweens.add({ targets: pop, scale: (p.crit ? 0.8 : 0.45) * TS, alpha: 0, duration: 200, onComplete: () => pop.destroy() });
      if (p.crit) this.floatText(p.tx, p.ty - 16, '¡CRÍTICO!', '#ff8a80', 15);
      sfx.hit();
      this.damage(e, p.dmg, p.tower);
      if (e.alive) this.applyEffects(e, p.tower);
    }
    if (s.splash > 0) {
      this.emitter.setParticleTint(0xffcc80);
      this.emitter.explode(14, p.tx, p.ty);
      const ring = this.add.image(p.tx, p.ty, 'ring').setScale(0.2 * TS).setTint(0xffb74d).setBlendMode(Phaser.BlendModes.ADD);
      const glow = this.add.image(p.tx, p.ty, 'glow').setScale(((s.splash * 2) / 64) * TS * 2).setTint(0xff9800).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.6);
      this.layerFx.add([glow, ring]);
      this.tweens.add({ targets: ring, scale: ((s.splash * 2) / 58) * TS * 2, alpha: 0, duration: 280, onComplete: () => ring.destroy() });
      this.tweens.add({ targets: glow, alpha: 0, duration: 300, onComplete: () => glow.destroy() });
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
    if (s.slow > 0 && Math.random() < 0.5) this.puff(e.x, e.y, 'flake', 0x80d8ff);
    if (s.dot > 0 && Math.random() < 0.5) this.puff(e.x, e.y, 'bubble', 0xffffff);
    if (s.knock > 0 && resist < 1) {
      const w = this.add.image(e.x, e.y, 'ring').setScale(0.3 * TS, 0.15 * TS).setTint(0x80deea).setBlendMode(Phaser.BlendModes.ADD);
      this.layerFx.add(w);
      this.tweens.add({ targets: w, scaleX: 0.9 * TS, alpha: 0, duration: 260, onComplete: () => w.destroy() });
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
    this.emitter.explode(e.def.boss ? 60 : 12, e.x, e.y);
    this.confetti(e.x, e.y, e.def.boss ? 40 : e.def.radius > 11 ? 8 : 4);
    if (Math.random() < 0.35 || e.def.boss) this.coinFly(e.x, e.y);
    e.sprite.destroy();
    e.shadow.destroy();
    sfx.pop();
    if (e.def.split) {
      for (let i = 0; i < e.def.split.count; i++) {
        const c = this.spawn(e.def.split.id, e.maxHp / e.def.hp, Math.max(0, e.dist - i * 14), e.track);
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
    e.shadow.destroy();
    this.lives -= e.def.lives;
    const cr = this.add.image(e.x, e.y, 'crack').setScale(0.9 * TS).setAngle(Math.random() * 360).setDepth(40);
    this.tweens.add({ targets: cr, alpha: 0, delay: 600, duration: 900, onComplete: () => cr.destroy() });
    sfx.glass();
    this.cameras.main.shake(150, 0.006);
    const flash = this.add.rectangle(MAP_W / 2, MAP_H / 2, MAP_W, MAP_H, 0xff1744, 0.22).setDepth(45);
    this.tweens.add({ targets: flash, alpha: 0, duration: 300, onComplete: () => flash.destroy() });
    this.refreshHud();
    if (this.lives <= 0) this.defeat();
  }

  private idle(tw: Tower): void {
    if (!tw.sprite.active) return;
    this.tweens.add({ targets: tw.sprite, scaleY: tw.bs * 0.96, duration: 700 + Math.random() * 300, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  private dust(x: number, y: number): void {
    for (let i = 0; i < 8; i++) {
      const d = this.add.image(x, y, 'glow').setScale(0.25 * TS).setTint(0xd7ccc8).setAlpha(0.7);
      this.layerFx.add(d);
      const a = (i / 8) * Math.PI * 2;
      this.tweens.add({ targets: d, x: x + Math.cos(a) * 30, y: y + Math.sin(a) * 12, alpha: 0, scale: 0.5 * TS, duration: 450, onComplete: () => d.destroy() });
    }
  }

  private puff(x: number, y: number, key: string, tint: number): void {
    const b = this.add.image(x + Phaser.Math.Between(-8, 8), y, key).setScale(TS).setTint(tint);
    this.layerFx.add(b);
    this.tweens.add({ targets: b, y: y - 26, alpha: 0, angle: 90, duration: 600, onComplete: () => b.destroy() });
  }

  private confetti(x: number, y: number, n: number): void {
    const cols = [0xff5252, 0xffd740, 0x40c4ff, 0x69f0ae, 0xff80ab, 0xffffff];
    for (let i = 0; i < n; i++) {
      const c = this.add.image(x, y, 'confetti').setScale(TS).setTint(Phaser.Utils.Array.GetRandom(cols)).setAngle(Math.random() * 360);
      this.layerFx.add(c);
      const a = Math.random() * Math.PI * 2, r = 20 + Math.random() * 40;
      this.tweens.add({ targets: c, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r + 20, angle: c.angle + 360, alpha: 0, duration: 600 + Math.random() * 300, ease: 'Quad.easeOut', onComplete: () => c.destroy() });
    }
  }

  private coinFly(x: number, y: number): void {
    const c = this.add.image(x, y, 'coin').setScale(0.7 * TS).setDepth(60);
    this.tweens.add({
      targets: c,
      x: this.moneyIcon.x,
      y: this.moneyIcon.y,
      scale: 0.9 * TS,
      duration: 650,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        c.destroy();
        this.tweens.killTweensOf(this.moneyIcon);
        this.moneyIcon.setScale(1.15 * TS);
        this.tweens.add({ targets: this.moneyIcon, scale: 1.45 * TS, duration: 80, yoyo: true });
      }
    });
  }

  private ambient(): void {
    // sombras de nubes en exteriores de día; destellos de flashes en estadios
    const th = this.t.theme;
    if (th.deco === 'stadium') {
      this.time.addEvent({
        delay: 220,
        loop: true,
        callback: () => {
          const f = this.add.image(Phaser.Math.Between(10, MAP_W - 10), Phaser.Math.Between(56, MAP_H - 10), 'glow').setScale(0.18 * TS).setBlendMode(Phaser.BlendModes.ADD);
          if (distToAny(this.tracks, f.x, f.y) < 60) return void f.destroy();
          this.tweens.add({ targets: f, alpha: 0, scale: 0.05, duration: 240, onComplete: () => f.destroy() });
        }
      });
    } else {
      for (let i = 0; i < 3; i++) {
        const cl = this.add.image(Phaser.Math.Between(0, MAP_W), Phaser.Math.Between(100, 600), 'glow').setScale(9 * TS, 5 * TS).setTint(0x000000).setAlpha(0.1).setDepth(30);
        this.tweens.add({ targets: cl, x: cl.x + 1400, duration: 70000 + i * 15000, repeat: -1, onRepeat: () => (cl.x = -300) });
      }
    }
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
      const ok = this.canPlace(this.gx, this.gy) && this.money >= this.placing.cost;
      const r = this.placing.range;
      g.fillStyle(ok ? 0x76ff03 : 0xff1744, 0.16);
      g.fillCircle(this.gx, this.gy, r);
      g.lineStyle(2, ok ? 0x76ff03 : 0xff1744, 0.8);
      g.strokeCircle(this.gx, this.gy, r);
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
    const tg = this.trails;
    tg.clear();
    for (const p of this.projs) {
      p.hist.forEach((h, i) => {
        tg.fillStyle(p.crit ? 0xff5252 : 0xeeff41, 0.35 * (1 - i / 7));
        tg.fillCircle(h.x, h.y, (p.crit ? 6 : 4.5) * (1 - i / 9));
      });
    }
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
  private openModal(w: number, h: number, art?: string): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0).setDepth(100);
    if (art) {
      const bg = cover(this.add.image(640, 360, art), 1280, 720).setAlpha(0);
      c.add(bg);
      this.tweens.add({ targets: bg, alpha: 1, duration: 500 });
    }
    const dim = this.add.rectangle(640, 360, 1280, 720, 0x000000, art ? 0.25 : 0.6).setInteractive();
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
    c.add(new Button(this, 640, 436, 280, 54, 'Abandonar', 0x8e2b2b, () => go(this, 'Circuit', { endless: this.endless }), { size: 20 }));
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
    const c = this.openModal(560, 380, 'art_victoria');
    const title = stars === 3 ? '¡CAMPEÓN!' : stars === 2 ? '¡Finalista!' : 'Semifinalista';
    c.add(txt(this, 640, 220, title, 46, '#e6ff3a', true).setOrigin(0.5));
    c.add(txt(this, 640, 268, `${TIER_LABEL[this.t.tier]} ${this.t.city}`, 22, '#ffffff', true).setOrigin(0.5));
    for (let i = 0; i < 3; i++) {
      const st = this.add.image(580 + i * 60, 324, 'star').setScale(0).setAlpha(i < stars ? 1 : 0.2);
      c.add(st);
      this.tweens.add({ targets: st, scale: 1.5 * TS, duration: 300, delay: 200 + i * 180, ease: 'Back.easeOut' });
    }
    const pts = Math.round(TIER_POINTS[this.t.tier] * STAR_SHARE[stars]);
    c.add(txt(this, 640, 372, `+${pts} puntos de ranking · ${this.lives}/${this.maxLives} vidas`, 17, '#ffd54f', true).setOrigin(0.5));
    const nextI = this.tIndex + 1;
    if (nextI < TOURNAMENTS.length) {
      c.add(new Button(this, 520, 450, 220, 54, 'Siguiente torneo', 0x2e7d32, () => go(this, 'Game', { tIndex: nextI, endless: false }), { size: 18 }));
      c.add(new Button(this, 760, 450, 220, 54, 'Circuito', 0x1565c0, () => go(this, 'Circuit', { endless: false }), { size: 18 }));
    } else {
      c.add(txt(this, 640, 410, '¡Has completado el circuito mundial! Eres el número 1.', 17, '#9cff8f', true).setOrigin(0.5));
      c.add(new Button(this, 640, 460, 240, 50, 'Circuito', 0x1565c0, () => go(this, 'Circuit', { endless: false }), { size: 18 }));
    }
  }

  private defeat(): void {
    if (this.over) return;
    this.over = true;
    sfx.lose();
    const c = this.openModal(540, 330, 'art_derrota');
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
    c.add(new Button(this, 755, 420, 210, 54, 'Circuito', 0x1565c0, () => go(this, 'Circuit', { endless: this.endless }), { size: 20 }));
  }
}

function shadeTier(c: number): number {
  return ((((c >> 16) & 255) * 0.6) << 16) | ((((c >> 8) & 255) * 0.6) << 8) | ((c & 255) * 0.6);
}

function fit(t: Phaser.GameObjects.Text, maxW: number): Phaser.GameObjects.Text {
  if (t.width > maxW) t.setScale(maxW / t.width);
  return t;
}
