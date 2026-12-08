import 'phaser';
import { addBackground, addPanel, addText, COLORS, isTouch, makeClickable, relayoutOnResize, uiScale } from '../ui/theme';
import { onBack } from '../ui/back';

export default class CreditsScene extends Phaser.Scene {
  constructor() {
    super({ key: 'CreditsScene' });
  }

  create(): void {
    const { width, height } = this.scale;
    const s = uiScale(this);

    addBackground(this, 'bg-day');
    this.add.rectangle(width / 2, height / 2, width, height, 0x0a141e, 0.45);
    addPanel(this, width / 2, height / 2, Math.round(1000 * s), Math.round(480 * s));
    addText(this, width / 2, height / 2 - 180 * s, 'CREDITOS', 32, COLORS.sun, COLORS.wood);

    const creditLines = [
      'Desenvolvido por: Manoelito Holanda',
      'Ferramentas: Phaser, TypeScript, Tiled',
      'Música: Referências do Pixabay',
      'Fonte: Press Start 2P (SIL OFL)',
      'Inspiração: jogo da cobrinha do Nokia',
      'Agradecimentos: terapeuta, família e amigos',
    ];
    creditLines.forEach((line, i) => {
      addText(this, width / 2, height / 2 - 90 * s + i * 44 * s, line, 16, COLORS.cream, COLORS.wood);
    });

    const back = () => this.scene.start('MainScene');
    makeClickable(addText(this, width / 2, height - 30 * s, isTouch() ? '< VOLTAR' : 'ESC - VOLTAR', 16), back);
    onBack(this, back);
    relayoutOnResize(this);
  }
}
