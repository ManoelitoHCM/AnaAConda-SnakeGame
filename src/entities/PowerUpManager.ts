import 'phaser';
import Snake from './SnakeController';
import { TILE, type Cell } from './MapController';
import MovementController from './MovementController';
import {
  EARLY_SCORE, EARLY_SPAWN_MAX_MS, EARLY_SPAWN_MIN_MS, LIFETIME_MS, POWER_UPS, SCORE_MULTIPLIER,
  SHRINK_AMOUNT, SPAWN_MAX_MS, SPAWN_MIN_MS, SPEED, type EffectId, type PowerUp,
} from '../game/powerUps';
import { addText, COLORS } from '../ui/theme';
import { t } from '../i18n';

interface Fruit extends Cell {
  powerUp: PowerUp;
  sprite: Phaser.GameObjects.Sprite;
}

export interface ActiveEffect {
  powerUp: PowerUp;
  remainingMs: number;
}

/** Sorteia as frutas especiais, detecta quando a cobra pega e controla os efeitos ativos. */
export default class PowerUpManager {
  private scene: Phaser.Scene;
  private snake: Snake;
  private movement: MovementController;
  private freeCell: () => Cell | null;
  private getScore: () => number;

  private fruit: Fruit | null = null;
  private active = new Map<EffectId, { powerUp: PowerUp; timer: Phaser.Time.TimerEvent }>();

  constructor(
    scene: Phaser.Scene,
    snake: Snake,
    movement: MovementController,
    freeCell: () => Cell | null,
    getScore: () => number,
  ) {
    this.scene = scene;
    this.snake = snake;
    this.movement = movement;
    this.freeCell = freeCell;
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
    const cell = this.freeCell();
    if (!cell) return;
    const { x, y } = cell;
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

  private removeFruit(): void {
    if (!this.fruit) return;
    this.scene.tweens.killTweensOf(this.fruit.sprite);
    this.fruit.sprite.destroy();
    this.fruit = null;
  }

  /** Chamado a cada passo da cobra: se a cabeça vai entrar na fruta, aplica o efeito. */
  public checkCollision(next: Cell): void {
    if (!this.fruit || this.fruit.x !== next.x || this.fruit.y !== next.y) return;
    const { powerUp, sprite } = this.fruit;
    this.showLabel(powerUp, sprite.x, sprite.y);
    this.removeFruit();
    this.apply(powerUp);
  }

  /** Casa ocupada pela fruta que está no mapa. */
  public getCells(): Cell[] {
    return this.fruit ? [this.fruit] : [];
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
    this.active.set(powerUp.id, { powerUp, timer });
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
    this.snake.setTint(last?.powerUp.tint ?? null);
  }

  public scoreMultiplier(): number {
    let m = 1;
    if (this.active.has('double')) m *= SCORE_MULTIPLIER.double;
    if (this.active.has('fast')) m *= SCORE_MULTIPLIER.fast;
    return m;
  }

  // O tempo que falta vem do próprio timer, que para com a partida (o relógio da cena não para)
  public getActiveEffects(): ActiveEffect[] {
    return [...this.active.values()].map(({ powerUp, timer }) => ({ powerUp, remainingMs: timer.getRemaining() }));
  }

  private showLabel(powerUp: PowerUp, x: number, y: number): void {
    const color = powerUp.trap ? COLORS.orange : COLORS.sun;
    const label = addText(this.scene, x, y - TILE, t(`powerUps.${powerUp.id}.label`), 16, color).setDepth(20);
    // Texto fica legível mesmo com o zoom do mapa
    label.setScale(1 / this.scene.cameras.main.zoom);
    this.scene.tweens.add({ targets: label, y: y - TILE * 3, alpha: 0, duration: 1400, onComplete: () => label.destroy() });
  }
}
