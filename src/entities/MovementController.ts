import 'phaser';
import Snake from './SnakeController';
import { inStickZone, mainDirection } from '../ui/Joystick';
import { isTouch } from '../ui/theme';

// Distância mínima (px de tela) para um deslize contar como comando
const SWIPE_MIN = 24;

export default class MovementController {
  private snake: Snake;
  private keys: { key: Phaser.Input.Keyboard.Key; direction: number }[];
  private swipeStart: { x: number; y: number } | null = null;
  private swipePointerId: number | null = null;
  public reversed = false; // armadilha: controles invertidos
  // Direção segurada no analógico do celular (HudScene), ou null
  public stickDirection: number | null = null;

  constructor(scene: Phaser.Scene, snake: Snake) {
    this.snake = snake;
    const { KeyCodes } = Phaser.Input.Keyboard;
    // Na ordem das direções da cobra: cima, direita, baixo, esquerda
    const bind = (codes: number[], capture: boolean) =>
      codes.map((code, direction) => {
        const key = scene.input.keyboard!.addKey(code, capture);
        key.on('down', () => this.turn(direction));
        return { key, direction };
      });

    this.keys = [
      // Setas: com captura (impede a página de rolar enquanto joga)
      ...bind([KeyCodes.UP, KeyCodes.RIGHT, KeyCodes.DOWN, KeyCodes.LEFT], true),
      // WASD: SEM captura. Com captura, o Phaser chama preventDefault() nessas teclas
      // no documento inteiro, e o campo de nome do placar não recebe W, A, S, D.
      ...bind([KeyCodes.W, KeyCodes.D, KeyCodes.S, KeyCodes.A], false),
    ];

    // Celular: deslizar o dedo. A direção vira assim que o dedo anda o suficiente,
    // sem esperar soltar; dá para emendar curvas num deslize só.
    // O lado do analógico (escolhido nas Opções) fica de fora: um toque ali não conta como deslize.
    const startSwipe = (p: Phaser.Input.Pointer) => {
      if (isTouch() && inStickZone(p.downX, scene.scale.width)) return;
      this.swipePointerId = p.id;
      this.swipeStart = { x: p.x, y: p.y };
    };
    scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      // Sobra de um deslize que terminou em cima de um botão da HUD (o pointerup fica com ela)
      if (p.id === this.swipePointerId) this.swipeStart = null;
      startSwipe(p);
    });
    scene.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      // Pelo buttons, e não pelo isDown, que fica ligado se o mouse é solto fora da janela
      if (!p.buttons) return;
      // O dedo já estava na tela quando a partida começou (na contagem): o deslize vale a partir daqui
      if (!this.swipeStart) return startSwipe(p);
      if (p.id !== this.swipePointerId) return;
      const dx = p.x - this.swipeStart.x;
      const dy = p.y - this.swipeStart.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_MIN) return;

      this.turn(mainDirection(dx, dy));
      this.swipeStart = { x: p.x, y: p.y };
    });
    scene.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (p.id === this.swipePointerId) this.swipeStart = null;
    });
    // Com a partida parada o soltar do dedo não chega aqui: na volta, o deslize recomeça de onde o dedo estiver
    const dropSwipe = () => {
      this.swipeStart = null;
    };
    scene.events.on(Phaser.Scenes.Events.PAUSE, dropSwipe);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.PAUSE, dropSwipe));
  }

  public updateDirection(): void {
    // O analógico e as teclas seguradas, a cada quadro; quem recusa a direção oposta é a Snake
    if (this.stickDirection !== null) this.turn(this.stickDirection);
    // Tecla segurada só vira sem curva pedida: senão ela apagaria o toque curto dado noutra neste passo
    if (this.snake.isTurning()) return;
    // Com duas teclas seguradas vale a mais nova: dá para apertar a próxima antes de soltar a anterior
    this.keys
      .filter(({ key }) => key.isDown)
      .sort((a, b) => a.key.timeDown - b.key.timeDown)
      .forEach(({ direction }) => this.turn(direction));
  }

  private turn(direction: number): void {
    this.snake.setDirection(this.reversed ? (direction + 2) % 4 : direction);
  }
}
