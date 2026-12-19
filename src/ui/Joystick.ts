import 'phaser';
import { COLORS, uiScale } from './theme';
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

/**
 * Direção do analógico pelo deslocamento do dedo a partir do centro: vale o eixo que andou mais.
 * Perto do centro (zona morta) devolve null, e a cobra segue como está.
 */
export function stickDirection(dx: number, dy: number, deadZone: number): number | null {
  if (Math.hypot(dx, dy) < deadZone) return null;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 1 : 3;
  return dy > 0 ? 2 : 0;
}

const color = (hex: string) => Phaser.Display.Color.HexStringToColor(hex).color;

/**
 * Analógico do celular, no canto inferior do lado escolhido. Ao tocar nesse lado da tela, ele vai
 * para baixo do dedo; arrastar escolhe a direção (a seta dela acende). Ao soltar, volta ao canto.
 * Avisa a direção segurada pelo onChange, ou null quando o dedo está no centro ou saiu.
 */
export default class Joystick {
  private scene: Phaser.Scene;
  private onChange: (direction: number | null) => void;
  private container: Phaser.GameObjects.Container;
  private base: Phaser.GameObjects.Graphics;
  private arrows: Phaser.GameObjects.Graphics;
  private knob: Phaser.GameObjects.Graphics;
  private radius = 0;
  private pointerId: number | null = null;
  private direction: number | null = null;

  constructor(scene: Phaser.Scene, onChange: (direction: number | null) => void) {
    this.scene = scene;
    this.onChange = onChange;
    this.base = scene.add.graphics();
    this.arrows = scene.add.graphics();
    this.knob = scene.add.graphics();
    // As setas por cima do botão: a da direção segurada fica à vista mesmo com o dedo em cima
    this.container = scene.add.container(0, 0, [this.base, this.knob, this.arrows]);
    this.layout();

    const input = scene.input;
    const onDown = (p: Phaser.Input.Pointer) => {
      if (this.pointerId !== null || !inStickZone(p.x, scene.scale.width)) return;
      // Toque num botão da HUD (pause, som) não puxa o analógico
      if (input.hitTestPointer(p).length > 0) return;
      this.pointerId = p.id;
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
      if (p.id === this.pointerId) this.follow(p);
    };
    const onUp = (p: Phaser.Input.Pointer) => {
      if (p.id === this.pointerId) this.release();
    };
    input.on(Phaser.Input.Events.POINTER_DOWN, onDown);
    input.on(Phaser.Input.Events.POINTER_MOVE, onMove);
    input.on(Phaser.Input.Events.POINTER_UP, onUp);
    input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, onUp);

    const onResize = () => this.layout();
    scene.scale.on('resize', onResize);
    // Trocou de lado nas Opções (pela pausa): volta para o canto novo
    const onSide = () => this.release();
    scene.game.events.on(CONTROLS_CHANGED, onSide);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.scale.off('resize', onResize);
      scene.game.events.off(CONTROLS_CHANGED, onSide);
    });
  }

  // Tamanho e lugar de descanso, que dependem da tela
  private layout(): void {
    const s = uiScale(this.scene);
    this.radius = Math.round(110 * s);
    const r = this.radius;

    const line = Math.max(2, Math.round(4 * s));

    this.base.clear();
    this.base.fillStyle(color(COLORS.forest), 0.45).fillCircle(0, 0, r);
    this.base.lineStyle(line, color(COLORS.cream), 0.7).strokeCircle(0, 0, r);

    const knobRadius = Math.round(r * 0.45);
    this.knob.clear();
    this.knob.fillStyle(color(COLORS.cream), 0.9).fillCircle(0, 0, knobRadius);
    this.knob.lineStyle(line, color(COLORS.wood), 1).strokeCircle(0, 0, knobRadius);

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

  private release(): void {
    this.pointerId = null;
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
        this.arrows.fillStyle(color(COLORS.sun), 1).fillTriangle(...points);
        this.arrows.lineStyle(Math.max(2, Math.round(size / 4)), color(COLORS.wood), 1).strokeTriangle(...points);
      } else {
        this.arrows.fillStyle(color(COLORS.cream), 0.6).fillTriangle(...points);
      }
    }
  }
}
