import 'phaser';
import Snake from './SnakeController';
import GameMap, { TILE } from './MapController';
import AppleController from './AppleController';
import MovementController from './MovementController';
import {
  EARLY_SCORE, EARLY_SPAWN_MAX_MS, EARLY_SPAWN_MIN_MS, EffectId, LIFETIME_MS, POWER_UPS, PowerUp, SCORE_MULTIPLIER,
  SHRINK_AMOUNT, SPAWN_MAX_MS, SPAWN_MIN_MS, SPEED,
} from '../game/powerUps';
import { addText } from '../ui/theme';
import { t } from '../i18n';

interface Fruit {
  powerUp: PowerUp;
  sprite: Phaser.GameObjects.Sprite;
  x: number;
  y: number;
}

export interface ActiveEffect {
  powerUp: PowerUp;
  endsAt: number;
}

/** Sorteia as frutas especiais, detecta quando a cobra pega e controla os efeitos ativos. */
export default class PowerUpManager {
  private scene: Phaser.Scene;
  private gameMap: GameMap;
  private snake: Snake;
  private apples: AppleController;
  private movement: MovementController;
  private getScore: () => number;

  private fruit: Fruit | null = null;
  private active = new Map<EffectId, { effect: ActiveEffect; timer: Phaser.Time.TimerEvent }>();

  constructor(
    scene: Phaser.Scene,
    gameMap: GameMap,
    snake: Snake,
    apples: AppleController,
    movement: MovementController,
    getScore: () => number,
  ) {
    this.scene = scene;
    this.gameMap = gameMap;
    this.snake = snake;
    this.apples = apples;
    this.movement = movement;
    this.getScore = getScore;
    this.scheduleNext();
  }

  // ---------- frutas no mapa ----------

  private scheduleNext(): void {
    const early = this.getScore() < EARLY_SCORE;
    const delay = early
      ? Phaser.Math.Between(EARLY_SPAWN_MIN_MS, EARLY_SPAWN_MAX_MS)
      : Phaser.Math.Between(SPAWN_MIN_MS, SPAWN_MAX_MS);
    this.scene.time.delayedCall(delay, () => {
      this.spawn();
      this.scheduleNext();
    });
  }

  private spawn(): void {
    if (this.fruit) return;
    // Só aparecem as frutas já liberadas pela pontuação
    const available = POWER_UPS.filter((p) => this.getScore() >= p.unlockAt);
    if (available.length === 0) return;

    const powerUp = this.pickWeighted(available);
    const { x, y } = this.freeCell();
    const sprite = this.scene.add
      .sprite(x * TILE + TILE / 2, y * TILE + TILE / 2, 'fruits', powerUp.frame)
      .setDisplaySize(TILE, TILE);

    // Leve pulsar para chamar atenção; pisca nos 2 últimos segundos
    this.scene.tweens.add({ targets: sprite, scale: sprite.scale * 1.15, duration: 400, yoyo: true, repeat: -1 });
    const fruit: Fruit = { powerUp, sprite, x, y };
    this.fruit = fruit;

    this.scene.time.delayedCall(LIFETIME_MS - 2000, () => {
      if (this.fruit === fruit) this.scene.tweens.add({ targets: sprite, alpha: 0.2, duration: 200, yoyo: true, repeat: -1 });
    });
    this.scene.time.delayedCall(LIFETIME_MS, () => {
      if (this.fruit === fruit) this.removeFruit();
    });
  }

  private pickWeighted(list: PowerUp[]): PowerUp {
    const total = list.reduce((sum, p) => sum + p.weight, 0);
    let roll = Math.random() * total;
    for (const p of list) {
      roll -= p.weight;
      if (roll < 0) return p;
    }
    return list[0];
  }

  private freeCell(): { x: number; y: number } {
    const taken = (x: number, y: number) =>
      this.gameMap.isPortal(x, y) ||
      this.snake.getSegments().some((s) => s.x === x && s.y === y) ||
      this.apples.getApples().some((a) => Math.floor(a.x / TILE) === x && Math.floor(a.y / TILE) === y);
    let x = 0;
    let y = 0;
    do {
      x = Phaser.Math.Between(1, this.gameMap.widthInTiles - 2);
      y = Phaser.Math.Between(1, this.gameMap.heightInTiles - 2);
    } while (taken(x, y));
    return { x, y };
  }

  private removeFruit(): void {
    if (!this.fruit) return;
    this.scene.tweens.killTweensOf(this.fruit.sprite);
    this.fruit.sprite.destroy();
    this.fruit = null;
  }

  /** Chamado a cada passo da cobra: se a cabeça vai entrar na fruta, aplica o efeito. */
  public checkCollision(next: { x: number; y: number }): void {
    if (!this.fruit || this.fruit.x !== next.x || this.fruit.y !== next.y) return;
    const { powerUp, sprite } = this.fruit;
    this.showLabel(powerUp, sprite.x, sprite.y);
    this.removeFruit();
    this.apply(powerUp);
  }

  // ---------- efeitos ----------

  private apply(powerUp: PowerUp): void {
    if (powerUp.id === 'shrink') {
      this.snake.shrink(SHRINK_AMOUNT);
      return;
    }

    // Lento e rápido se anulam
    if (powerUp.id === 'slow') this.end('fast');
    if (powerUp.id === 'fast') this.end('slow');

    // Pegar o mesmo efeito de novo renova o tempo
    this.active.get(powerUp.id)?.timer.remove();
    const timer = this.scene.time.delayedCall(powerUp.duration, () => this.end(powerUp.id));
    this.active.set(powerUp.id, { effect: { powerUp, endsAt: this.scene.time.now + powerUp.duration }, timer });
    this.refresh();
  }

  private end(id: EffectId): void {
    const entry = this.active.get(id);
    if (!entry) return;
    entry.timer.remove();
    this.active.delete(id);
    this.refresh();
  }

  // Reaplica o estado da cobra a partir dos efeitos ativos
  private refresh(): void {
    const has = (id: EffectId) => this.active.has(id);
    this.snake.speedMultiplier = has('slow') ? SPEED.slow : has('fast') ? SPEED.fast : 1;
    this.snake.ghost = has('ghost');
    this.movement.reversed = has('reverse');

    // A cor do efeito mais recente
    const last = [...this.active.values()].pop();
    this.snake.setTint(last?.effect.powerUp.tint ?? null);
  }

  public scoreMultiplier(): number {
    let m = 1;
    if (this.active.has('double')) m *= SCORE_MULTIPLIER.double;
    if (this.active.has('fast')) m *= SCORE_MULTIPLIER.fast;
    return m;
  }

  public getActiveEffects(): ActiveEffect[] {
    return [...this.active.values()].map((e) => e.effect);
  }

  private showLabel(powerUp: PowerUp, x: number, y: number): void {
    const color = powerUp.trap ? '#ff9d5c' : '#fff3b0';
    const label = addText(this.scene, x, y - TILE, t(`powerUps.${powerUp.id}.label`), 16, color).setDepth(20);
    // Texto fica legível mesmo com o zoom do mapa
    label.setScale(1 / this.scene.cameras.main.zoom);
    this.scene.tweens.add({ targets: label, y: y - TILE * 3, alpha: 0, duration: 1400, onComplete: () => label.destroy() });
  }
}
