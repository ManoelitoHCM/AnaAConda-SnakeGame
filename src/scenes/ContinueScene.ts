import 'phaser';
import Menu from '../ui/Menu';
import { addText, COLORS, uiScale } from '../ui/theme';
import { onBack } from '../ui/back';
import { showRewardedContinue } from '../services/AdService';
import type GameScene from './GameScene';
import { t } from '../i18n';

/**
 * Bateu: "ver um vídeo e continuar?" por cima da partida pausada (GameScene).
 * Viu o vídeo até o fim: a cobra volta. Recusou, voltou ou o vídeo não terminou: fim de jogo.
 */
export default class ContinueScene extends Phaser.Scene {
  constructor() {
    super('ContinueScene');
  }

  create(): void {
    const { width, height } = this.scale;
    const s = uiScale(this);
    const gameScene = this.scene.get('GameScene') as GameScene;
    let busy = false;

    this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.6).setInteractive(); // segura os toques
    addText(this, width / 2, height * 0.22, t('continue.title'), 48, COLORS.sun);
    const note = addText(this, width / 2, height * 0.22 + 60 * s, t('continue.note'), 12, COLORS.cream);

    const finish = () => {
      busy = true;
      this.scene.stop();
      gameScene.gameOver();
    };

    const watch = async () => {
      busy = true;
      const earned = await showRewardedContinue();
      if (earned) {
        this.scene.stop();
        gameScene.revive();
        return;
      }
      // Fechou antes do fim ou não abriu: avisa rapidinho e encerra
      note.setText(t('continue.failed'));
      this.time.delayedCall(900, finish);
    };

    new Menu(
      this,
      [
        { label: t('continue.watch'), action: () => void watch() },
        { label: t('continue.skip'), action: finish },
      ],
      width / 2,
      height * 0.45,
    );

    onBack(this, () => {
      if (!busy) finish();
    });
  }
}
