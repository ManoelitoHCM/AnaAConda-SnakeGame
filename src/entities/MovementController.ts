import 'phaser';
import Snake from './SnakeController';
import { inStickZone } from '../ui/Joystick';
import { isTouch } from '../ui/theme';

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
  private swipePointerId: number | null = null;
  public reversed = false; // armadilha: controles invertidos
  // Direção segurada no analógico do celular (HudScene), ou null
  public stickDirection: number | null = null;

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
    // O lado esquerdo da tela é do analógico: um toque ali não conta como deslize.
    scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (isTouch() && inStickZone(p.x, scene.scale.width)) return;
      this.swipePointerId = p.id;
      this.swipeStart = new Phaser.Math.Vector2(p.x, p.y);
    });
    scene.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!p.isDown || !this.swipeStart || p.id !== this.swipePointerId) return;
      const dx = p.x - this.swipeStart.x;
      const dy = p.y - this.swipeStart.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_MIN) return;

      if (Math.abs(dx) > Math.abs(dy)) {
        this.turn(dx > 0 ? 1 : 3);
      } else {
        this.turn(dy > 0 ? 2 : 0);
      }
      this.swipeStart.set(p.x, p.y);
    });
    scene.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (p.id === this.swipePointerId) this.swipeStart = null;
    });
  }

  public updateDirection(): void {
    // A Snake ignora a direção oposta à atual, então basta repassar as teclas pressionadas
    // (e o analógico, que funciona como uma tecla segurada)
    if (this.stickDirection !== null) this.turn(this.stickDirection);
    for (const keys of this.keySets) {
      if (keys.up.isDown) this.turn(0);
      if (keys.down.isDown) this.turn(2);
      if (keys.left.isDown) this.turn(3);
      if (keys.right.isDown) this.turn(1);
    }
  }

  private turn(direction: number): void {
    this.snake.setDirection(this.reversed ? (direction + 2) % 4 : direction);
  }
}
