import 'phaser';
import { APPLE_FRAME } from '../game/skins';
import { TILE, type Cell } from './MapController';

interface Apple extends Cell {
  sprite: Phaser.GameObjects.Sprite;
}

export default class AppleController {
  private scene: Phaser.Scene;
  private freeCell: () => Cell | null;
  private apples: Apple[] = [];
  private spriteSheetKey: string;

  /** freeCell: sorteia uma casa vazia do campo, ou null com o campo cheio. */
  constructor(scene: Phaser.Scene, freeCell: () => Cell | null, spriteSheetKey: string) {
    this.scene = scene;
    this.freeCell = freeCell;
    this.spriteSheetKey = spriteSheetKey;
  }

  // Adiciona maçãs em casas vazias dentro do campo
  public addApple(count: number = 1): void {
    for (let i = 0; i < count; i++) {
      const cell = this.freeCell();
      if (!cell) return;

      const sprite = this.scene.add
        .sprite(cell.x * TILE + TILE / 2, cell.y * TILE + TILE / 2, this.spriteSheetKey, APPLE_FRAME)
        .setDisplaySize(TILE, TILE);
      const apple: Apple = { ...cell, sprite };
      this.apples.push(apple);

      // Pisca aos 5 segundos e some aos 7, dando lugar a outra
      this.scene.time.delayedCall(5000, () => this.startAppleBlink(apple));
      this.scene.time.delayedCall(7000, () => {
        if (this.removeApple(apple)) this.addApple();
      });
    }
  }

  private startAppleBlink(apple: Apple): void {
    if (!apple.sprite.active) return;
    this.scene.tweens.add({ targets: apple.sprite, alpha: { from: 1, to: 0 }, duration: 300, yoyo: true, repeat: -1 });
  }

  // Devolve false se ela já não estava no mapa (foi comida)
  private removeApple(apple: Apple): boolean {
    const index = this.apples.indexOf(apple);
    if (index === -1) return false;
    this.scene.tweens.killTweensOf(apple.sprite); // o piscar não para sozinho
    apple.sprite.destroy();
    this.apples.splice(index, 1);
    return true;
  }

  /** Se a cabeça vai entrar numa maçã, tira a maçã do mapa e devolve true. */
  public checkCollision(next: Cell): boolean {
    const apple = this.apples.find((a) => a.x === next.x && a.y === next.y);
    return !!apple && this.removeApple(apple);
  }

  /** Casas ocupadas por maçãs. */
  public getCells(): Cell[] {
    return this.apples;
  }
}
