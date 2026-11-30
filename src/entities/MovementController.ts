import 'phaser';
import Snake from './SnakeController';

type DirectionKeys = {
  up: Phaser.Input.Keyboard.Key;
  down: Phaser.Input.Keyboard.Key;
  left: Phaser.Input.Keyboard.Key;
  right: Phaser.Input.Keyboard.Key;
};

export default class MovementController {
  private snake: Snake;
  private keySets: DirectionKeys[];

  constructor(scene: Phaser.Scene, snake: Snake) {
    this.snake = snake;
    const { KeyCodes } = Phaser.Input.Keyboard;
    const keyboard = scene.input.keyboard;

    // Setas: com captura (impede a página de rolar enquanto joga)
    const arrows = keyboard.addKeys(
      { up: KeyCodes.UP, down: KeyCodes.DOWN, left: KeyCodes.LEFT, right: KeyCodes.RIGHT },
      true
    ) as DirectionKeys;

    // WASD: SEM captura. Com captura, o Phaser chama preventDefault() nessas teclas
    // no documento inteiro, e o campo de nome do placar não recebe W, A, S, D.
    const wasd = keyboard.addKeys(
      { up: KeyCodes.W, down: KeyCodes.S, left: KeyCodes.A, right: KeyCodes.D },
      false
    ) as DirectionKeys;

    this.keySets = [arrows, wasd];
  }

  public updateDirection(): void {
    // A Snake ignora a direção oposta à atual, então basta repassar as teclas pressionadas
    for (const keys of this.keySets) {
      if (keys.up.isDown) this.snake.setDirection(0);
      if (keys.down.isDown) this.snake.setDirection(2);
      if (keys.left.isDown) this.snake.setDirection(3);
      if (keys.right.isDown) this.snake.setDirection(1);
    }
  }
}
