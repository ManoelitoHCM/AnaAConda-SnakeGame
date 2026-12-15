import 'phaser';
import Snake from './SnakeController';
import GameMap, { TILE } from './MapController';

interface Apple {
  sprite: Phaser.GameObjects.Sprite;
  x: number;
  y: number;
}

export default class AppleManager {
  private scene: Phaser.Scene;
  private gameMap: GameMap;
  private apples: Apple[] = [];
  private spriteSheetKey: string;
  private appleFrameIndex: number;

  constructor(scene: Phaser.Scene, gameMap: GameMap, spriteSheetKey: string, appleFrameIndex: number) {
    this.scene = scene;
    this.gameMap = gameMap;
    this.spriteSheetKey = spriteSheetKey;
    this.appleFrameIndex = appleFrameIndex;
  }

  // Adiciona maçãs em casas vazias dentro do campo
  public addApple(snake: Snake, count: number = 1): void {
    for (let i = 0; i < count; i++) {
      let x = 0;
      let y = 0;
      do {
        x = Phaser.Math.Between(1, this.gameMap.widthInTiles - 2);
        y = Phaser.Math.Between(1, this.gameMap.heightInTiles - 2);
      } while (
        snake.getSegments().some((s) => s.x === x && s.y === y) ||
        this.apples.some((a) => a.x === x && a.y === y) ||
        this.gameMap.isPortal(x, y)
      );

      const sprite = this.scene.add
        .sprite(x * TILE + TILE / 2, y * TILE + TILE / 2, this.spriteSheetKey, this.appleFrameIndex)
        .setDisplaySize(TILE, TILE);
      const apple: Apple = { sprite, x, y };
      this.apples.push(apple);

      // Pisca aos 5 segundos e some aos 7, dando lugar a outra
      this.scene.time.delayedCall(5000, () => this.startAppleBlink(apple));
      this.scene.time.delayedCall(7000, () => this.removeApple(apple, snake));
    }
  }

  private startAppleBlink(apple: Apple): void {
    if (!apple.sprite.active) return;
    this.scene.tweens.add({ targets: apple.sprite, alpha: { from: 1, to: 0 }, duration: 300, yoyo: true, repeat: -1 });
  }

  private removeApple(apple: Apple, snake: Snake): void {
    const index = this.apples.indexOf(apple);
    if (index !== -1) {
      apple.sprite.destroy();
      this.apples.splice(index, 1);
      this.addApple(snake);
    }
  }

  // Verifica se a cabeça vai entrar numa maçã e a remove
  public checkCollisionWithSnake(snake: Snake): boolean {
    const next = snake.nextPosition();
    const index = this.apples.findIndex((a) => a.x === next.x && a.y === next.y);
    if (index === -1) return false;
    this.apples[index].sprite.destroy();
    this.apples.splice(index, 1);
    return true;
  }

  public getApples(): Phaser.GameObjects.Sprite[] {
    return this.apples.map((a) => a.sprite);
  }
}
