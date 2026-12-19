import 'phaser';
import MusicController from '../entities/MusicController';
import PlayerInputHandler from '../entities/PlayerInputHandler';
import ScoreService from '../services/ScoreService';
import Menu from '../ui/Menu';
import { addBackground, addPanel, addText, COLORS, isTouch, makeClickable, uiScale } from '../ui/theme';
import { recordScore } from '../services/ProgressService';
import { onBack } from '../ui/back';
import { showInterstitialIfDue } from '../services/AdService';
import { t } from '../i18n';


export default class GameOverScene extends Phaser.Scene {
  private musicController: MusicController;
  private scoreService: ScoreService;
  private finalScore: number;

  constructor() {
    super('GameOverScene');
    this.scoreService = new ScoreService();
  }

  init(data: { score: number }): void {
    this.finalScore = data.score;
  }

  create(): void {
    const { width, height } = this.scale;
    const s = uiScale(this);

    this.musicController = new MusicController(this, 'gameOverMusic');
    this.musicController.playMusic();

    addBackground(this, 'bg-dusk');
    addText(this, width / 2, height * 0.17, t('gameOver.title'), 64, COLORS.orange, COLORS.night);
    addText(this, width / 2, height * 0.17 + 80 * s, t('common.score', { score: this.finalScore }), 28, COLORS.cream, COLORS.night);

    // Recorde local: libera cobras novas
    const unlocked = recordScore(this.finalScore);
    if (unlocked.length > 0) {
      const names = unlocked.map((skin) => t(`skins.${skin.id}`)).join(', ');
      const msg = addText(this, width / 2, height * 0.17 + 125 * s, t('gameOver.newSkin', { names }), 16, COLORS.sun, COLORS.night);
      this.tweens.add({ targets: msg, scale: 1.1, duration: 400, yoyo: true, repeat: -1 });
    }

    // Painel com o campo de nome
    const panelY = height * 0.47;
    addPanel(this, width / 2, panelY, Math.round(560 * s), Math.round(150 * s));
    const status = addText(this, width / 2, panelY + 40 * s, t(isTouch() ? 'gameOver.saveTouch' : 'gameOver.save'), isTouch() ? 16 : 12, COLORS.cream, COLORS.wood);

    const inputHandler = new PlayerInputHandler(this, width / 2, panelY - 18 * s, Math.round(460 * s), async (name) => {
      inputHandler.disableInput();
      status.setText(t('gameOver.saving'));
      try {
        const result = await this.scoreService.saveScore(name, this.finalScore);
        inputHandler.removeInput();
        status.setText(t(result === 'saved' ? 'gameOver.saved' : 'gameOver.notRecord'));
        status.setY(panelY);
      } catch (error) {
        console.error('Erro ao salvar o score:', error);
        status.setText(t('gameOver.error'));
        inputHandler.removeInput();
        status.setY(panelY);
      }
    });
    // Tocar/clicar no texto também salva
    makeClickable(status, () => inputHandler.submit());

    // Ao sair do fim de jogo, o app pode mostrar um anúncio (AdService); o jogo segue quando ele fecha
    let leaving = false;
    const goTo = async (key: string) => {
      if (leaving) return;
      leaving = true;
      this.musicController.stopMusic();
      await showInterstitialIfDue();
      this.scene.start(key);
    };
    // Botões sempre clicáveis; pelo teclado funcionam quando o campo de nome não está em foco
    new Menu(
      this,
      [
        { label: t('gameOver.playAgain'), action: () => goTo('GameScene') },
        { label: t('gameOver.menu'), action: () => goTo('MainScene') },
      ],
      width / 2,
      height * 0.7,
    );

    onBack(this, () => goTo('MainScene'));
  }
}
