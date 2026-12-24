import 'phaser';
import { colorNumber, COLORS, uiScale } from './theme';
import { getControlSide } from '../services/ProgressService';
import { CONTROLS_CHANGED } from './options';

// Direções da cobra (as mesmas do SnakeController): 0 cima, 1 direita, 2 baixo, 3 esquerda.

/**
 * Parte da largura da tela, a partir do lado escolhido nas Opções (esquerdo, se nada foi escolhido),
 * que é do analógico. O resto aceita o deslize.
 */
const STICK_ZONE = 0.4;

export function inStickZone(x: number, screenWidth: number): boolean {
  return getControlSide() === 'left' ? x < screenWidth * STICK_ZONE : x > screenWidth * (1 - STICK_ZONE);
}

/** Direção de um movimento do dedo: vale o eixo que andou mais. */
export function mainDirection(dx: number, dy: number): number {
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 1 : 3;
  return dy > 0 ? 2 : 0;
}

/**
 * Direção do analógico pelo deslocamento do dedo a partir do centro.
 * Perto do centro (zona morta) devolve null, e a cobra segue como está.
 */
export function stickDirection(dx: number, dy: number, deadZone: number): number | null {
  if (Math.hypot(dx, dy) < deadZone) return null;
  return mainDirection(dx, dy);
}

/**
 * Analógico do celular, no canto inferior do lado escolhido. Ao tocar nesse lado da tela, ele vai
 * para baixo do dedo; arrastar escolhe a direção (a seta dela acende). Ao soltar, volta ao canto.
 * Avisa a direção segurada pelo onChange, ou null quando o dedo está no centro ou saiu.
 */
export default class Joystick {
  private scene: Phaser.Scene;
  private onChange: (direction: number | null) => void;
  private container: Phaser.GameObjects.Container;
  private base: Phaser.GameObjects.Arc;
  private knob: Phaser.GameObjects.Arc;
  private arrows: Phaser.GameObjects.Graphics;
  private radius = 0;
  private pointer: Phaser.Input.Pointer | null = null; // o dedo que está nele
  private direction: number | null = null;

  constructor(scene: Phaser.Scene, onChange: (direction: number | null) => void) {
    this.scene = scene;
    this.onChange = onChange;
    // Círculos prontos, e não num Graphics, que recalcularia a forma deles a cada quadro
    this.base = scene.add.circle(0, 0, 1, colorNumber(COLORS.forest), 0.45);
    this.knob = scene.add.circle(0, 0, 1, colorNumber(COLORS.cream), 0.9);
    this.arrows = scene.add.graphics();
    // As setas por cima do botão: a da direção segurada fica à vista mesmo com o dedo em cima
    this.container = scene.add.container(0, 0, [this.base, this.knob, this.arrows]);
    this.layout();

    const input = scene.input;
    const onDown = (p: Phaser.Input.Pointer) => {
      if (this.pointer || !inStickZone(p.x, scene.scale.width)) return;
      // Toque num botão da HUD (pause, som) não puxa o analógico
      if (input.hitTestPointer(p).length > 0) return;
      this.pointer = p;
      // O centro vai para o dedo, sem deixar o analógico sair da tela
      const r = this.radius;
      this.container.setPosition(
        Phaser.Math.Clamp(p.x, r, scene.scale.width - r),
        Phaser.Math.Clamp(p.y, r, scene.scale.height - r),
      );
      this.container.setAlpha(1);
      this.follow(p);
    };
    const onMove = (p: Phaser.Input.Pointer) => {
      if (p === this.pointer) this.follow(p);
    };
    const onUp = (p: Phaser.Input.Pointer) => {
      if (p === this.pointer) this.release();
    };
    input.on(Phaser.Input.Events.POINTER_DOWN, onDown);
    input.on(Phaser.Input.Events.POINTER_MOVE, onMove);
    input.on(Phaser.Input.Events.POINTER_UP, onUp);

    const onResize = () => this.layout();
    scene.scale.on('resize', onResize);
    // Trocou de lado nas Opções (pela pausa): volta para o canto novo
    const onSide = () => this.release();
    scene.game.events.on(CONTROLS_CHANGED, onSide);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.scale.off('resize', onResize);
      scene.game.events.off(CONTROLS_CHANGED, onSide);
      this.onChange(null); // a HUD se refaz ao girar a tela, às vezes com o dedo ainda no analógico
    });
  }

  // Tamanho e lugar de descanso, que dependem da tela
  private layout(): void {
    const s = uiScale(this.scene);
    this.radius = Math.round(110 * s);
    const r = this.radius;

    const line = Math.max(2, Math.round(4 * s));

    this.base.setRadius(r).setStrokeStyle(line, colorNumber(COLORS.cream), 0.7);
    this.knob.setRadius(Math.round(r * 0.45)).setStrokeStyle(line, colorNumber(COLORS.wood));

    this.release();
  }

  private follow(p: Phaser.Input.Pointer): void {
    const dx = p.x - this.container.x;
    const dy = p.y - this.container.y;
    // O botão acompanha o dedo até a borda do analógico
    const distance = Math.hypot(dx, dy);
    const k = distance > this.radius ? this.radius / distance : 1;
    this.knob.setPosition(dx * k, dy * k);
    this.setDirection(stickDirection(dx, dy, this.radius * 0.3));
  }

  /** A cada quadro: com outra tela por cima (PAUSE), o soltar do dedo não chega aqui. */
  update(): void {
    if (this.pointer && !this.pointer.isDown) this.release();
  }

  private release(): void {
    this.pointer = null;
    const margin = Math.round(28 * uiScale(this.scene));
    const offset = margin + this.radius;
    const x = getControlSide() === 'left' ? offset : this.scene.scale.width - offset;
    this.container.setPosition(x, this.scene.scale.height - offset);
    this.container.setAlpha(0.6);
    this.knob.setPosition(0, 0);
    this.setDirection(null);
  }

  private setDirection(direction: number | null): void {
    if (direction !== this.direction) {
      this.direction = direction;
      this.onChange(direction);
    }
    this.drawArrows();
  }

  // Uma seta por direção, por dentro da borda; a da direção segurada acende
  private drawArrows(): void {
    const r = this.radius;
    const size = Math.round(r * 0.16);
    const distance = r * 0.74;
    this.arrows.clear();
    for (let d = 0; d < 4; d++) {
      const angle = (d - 1) * (Math.PI / 2); // 0 = cima (-90°), 1 = direita (0°)...
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const tipX = cos * (distance + size);
      const tipY = sin * (distance + size);
      const backX = cos * (distance - size);
      const backY = sin * (distance - size);
      const points = [tipX, tipY, backX - sin * size, backY + cos * size, backX + sin * size, backY - cos * size] as const;
      if (d === this.direction) {
        // Acesa: contorno escuro para aparecer também sobre o botão claro
        this.arrows.fillStyle(colorNumber(COLORS.sun), 1).fillTriangle(...points);
        this.arrows.lineStyle(Math.max(2, Math.round(size / 4)), colorNumber(COLORS.wood), 1).strokeTriangle(...points);
      } else {
        this.arrows.fillStyle(colorNumber(COLORS.cream), 0.6).fillTriangle(...points);
      }
    }
  }
}
