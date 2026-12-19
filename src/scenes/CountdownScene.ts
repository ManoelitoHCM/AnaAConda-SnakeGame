import 'phaser';
import { addText, COLORS, isPortraitTouch } from '../ui/theme';
import type GameScene from './GameScene';
import { t } from '../i18n';

// Cada número fica 0,7 s na tela; o "VAI!" aparece com a cobra já andando e some em seguida
const STEP_MS = 700;
const GO_MS = 500;

/**
 * Contagem 3, 2, 1 por cima da partida, ao começar e ao sair do PAUSE.
 * A GameScene fica pausada (cobra parada, efeitos sem correr) e só volta quando a contagem acaba.
 */
export default class CountdownScene extends Phaser.Scene {
  private elapsed = 0;
  private shown = 0;
  private gameResumed = false;
  private overlay: Phaser.GameObjects.Rectangle;
  private label: Phaser.GameObjects.Text;

  constructor() {
    super('CountdownScene');
  }

  create(): void {
    this.elapsed = 0;
    this.shown = 0;
    this.gameResumed = false;

    const { width, height } = this.scale;
    this.overlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.25);
    this.label = addText(this, width / 2, height / 2, '', 96, COLORS.sun);

    const onResize = () => {
      const { width: w, height: h } = this.scale;
      this.overlay.setPosition(w / 2, h / 2).setSize(w, h);
      this.label.setPosition(w / 2, h / 2);
    };
    this.scale.on('resize', onResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off('resize', onResize));

    // ESC no meio da contagem volta para o PAUSE (o voltar do Android já chega na GameScene)
    this.input.keyboard.once('keydown-ESC', () => this.game.scene.getScene<GameScene>('GameScene').pauseGame());
  }

  update(_time: number, delta: number): void {
    if (this.gameResumed) return;

    // Celular em pé: o aviso "gire o celular" cobre a tela; a contagem recomeça quando ele voltar
    if (isPortraitTouch()) {
      this.elapsed = 0;
      this.shown = 0;
      return;
    }

    this.elapsed += delta;
    const number = 3 - Math.floor(this.elapsed / STEP_MS);

    if (number >= 1) {
      if (number !== this.shown) this.show(String(number));
      return;
    }

    this.gameResumed = true;
    this.scene.resume('GameScene');
    this.overlay.setVisible(false);
    this.show(t('countdown.go'));
    this.tweens.add({ targets: this.label, alpha: 0, delay: 150, duration: GO_MS, onComplete: () => this.scene.stop() });
  }

  private show(text: string): void {
    this.shown = Number(text) || 0;
    this.tweens.killTweensOf(this.label);
    this.label.setText(text).setAlpha(1).setScale(1.6);
    this.tweens.add({ targets: this.label, scale: 1, duration: 250, ease: 'Back.Out' });
  }
}
