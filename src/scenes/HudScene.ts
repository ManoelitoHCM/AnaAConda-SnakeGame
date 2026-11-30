import 'phaser';
import { addText, isTouch, makeClickable, uiScale } from '../ui/theme';

/** Placar e botão de pause por cima do jogo, no tamanho da tela (sem o zoom do mapa). */
export default class HudScene extends Phaser.Scene {
  constructor() {
    super({ key: 'HudScene' });
  }

  create(): void {
    const s = uiScale(this);
    const margin = Math.round(16 * s);

    const score = addText(this, margin, margin, `PONTOS: ${this.registry.get('score') ?? 0}`, 16).setOrigin(0, 0);
    const onScore = (_parent: unknown, value: number) => score.setText(`PONTOS: ${value}`);
    this.registry.events.on('changedata-score', onScore);

    // Botão de pause: no celular não existe ESC
    const pause = addText(this, this.scale.width - margin, margin, isTouch() ? 'II' : 'II ESC', 16).setOrigin(1, 0);
    pause.setPadding(12, 8, 4, 8); // área de toque maior
    makeClickable(pause, () => (this.scene.get('GameScene') as any).pauseGame());

    const onResize = () => pause.setX(this.scale.width - margin);
    this.scale.on('resize', onResize);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.registry.events.off('changedata-score', onScore);
      this.scale.off('resize', onResize);
    });
  }
}
