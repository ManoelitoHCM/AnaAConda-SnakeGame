import 'phaser';
import Snake from './SnakeController';

type DirectionKeys = {
  up: Phaser.Input.Keyboard.Key;
  down: Phaser.Input.Keyboard.Key;
  left: Phaser.Input.Keyboard.Key;
  right: Phaser.Input.Keyboard.Key;
};

// Distância mínima (px de tela) para um deslize contar como comando
const SWIPE_MIN = 24;

export default class MovementController {
  private snake: Snake;
  private keySets: DirectionKeys[];
  private swipeStart: Phaser.Math.Vector2 | null = null;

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

    // Celular: deslizar o dedo. A direção vira assim que o dedo anda o suficiente,
    // sem esperar soltar; dá para emendar curvas num deslize só.
    scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.swipeStart = new Phaser.Math.Vector2(p.x, p.y);
    });
    scene.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!p.isDown || !this.swipeStart) return;
      const dx = p.x - this.swipeStart.x;
      const dy = p.y - this.swipeStart.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_MIN) return;

      if (Math.abs(dx) > Math.abs(dy)) {
        this.snake.setDirection(dx > 0 ? 1 : 3);
      } else {
        this.snake.setDirection(dy > 0 ? 2 : 0);
      }
      this.swipeStart.set(p.x, p.y);
    });
    scene.input.on('pointerup', () => {
      this.swipeStart = null;
    });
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
