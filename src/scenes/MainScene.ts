import 'phaser';
import MusicController from '../entities/MusicController';
import Menu from '../ui/Menu';
import { addBackground, addText, COLORS, makeClickable, uiScale, relayoutOnResize } from '../ui/theme';
import { addMusicToggle } from '../ui/musicToggle';
import { t, toggleLang } from '../i18n';


export default class MainScene extends Phaser.Scene {
  private static musicController: MusicController | null = null;

  constructor() {
    super('MainScene');
  }

  // A tela de modos começa a partida e desliga a música do menu
  public static stopMenuMusic(): void {
    MainScene.musicController?.stopMusic();
  }

  create(): void {
    const { width, height } = this.scale;
    addBackground(this, 'bg-day');
    addText(this, width / 2, height * 0.17, 'ANA CONDA', 64, COLORS.sun);
    addText(this, width / 2, height * 0.17 + 70 * uiScale(this), t('common.subtitle'), 24);
    const margin = Math.round(16 * uiScale(this));
    addMusicToggle(this, width - margin, margin).setOrigin(1, 0).setPadding(12, 8, 4, 8);
    // Troca de idioma (português/inglês): a tela se refaz no idioma novo
    const language = addText(this, margin, margin, t('language.toggle'), 16).setOrigin(0, 0).setPadding(4, 8, 12, 8);
    makeClickable(language, () => {
      toggleLang();
      this.scene.restart();
    });

    // Verificar se a música já está tocando para evitar duplicatas
    if (!MainScene.musicController) {
      MainScene.musicController = new MusicController(this, 'menuMusic');
      MainScene.musicController.playMusic();
    } else if (!MainScene.musicController.isPlaying()) {
      MainScene.musicController.playMusic();
    }

    new Menu(
      this,
      [
        {
          label: t('menu.start'),
          action: () => this.scene.start('ModeSelectScene'),
        },
        { label: t('menu.skins'), action: () => this.scene.start('SkinSelectScene') },
        { label: t('menu.guide'), action: () => this.scene.start('GuideScene') },
        { label: t('menu.scoreboard'), action: () => this.scene.start('ScoreBoardScene') },
        { label: t('menu.credits'), action: () => this.scene.start('CreditsScene') },
      ],
      width / 2,
      height * 0.36,
    );

    relayoutOnResize(this);
  }
}
