import 'phaser';
import MusicController from '../entities/MusicController';
import Menu from '../ui/Menu';
import { addBackground, addText, COLORS, makeClickable, uiScale, relayoutOnResize } from '../ui/theme';
import { addMusicButton } from '../ui/musicToggle';
import { getBestScore } from '../services/ProgressService';
import { t, toggleLang } from '../i18n';

export default class MainScene extends Phaser.Scene {
  constructor() {
    super('MainScene');
  }

  create(): void {
    const { width, height } = this.scale;
    addBackground(this, 'bg-day');
    const s = uiScale(this);
    const titleY = Math.min(height * 0.14, height - 560 * s); // em telas muito baixas, sobe para os botões caberem
    addText(this, width / 2, titleY, 'ANA CONDA', 64, COLORS.sun);
    const subtitle = addText(this, width / 2, titleY + 64 * s, t('common.subtitle'), 24);
    const margin = Math.round(16 * s);
    // Som no canto, como na partida
    const music = addMusicButton(this, 0, 0);
    music.container.setPosition(width - margin - music.size / 2, margin + music.size / 2);
    // Troca de idioma (português/inglês): a tela se refaz no idioma novo
    const language = addText(this, margin, margin, t('language.toggle'), 16).setOrigin(0, 0).setPadding(4, 8, 12, 8);
    makeClickable(language, () => {
      toggleLang();
      this.scene.restart();
    });
    // O recorde, embaixo do idioma, dá um motivo para jogar de novo
    const best = getBestScore();
    if (best > 0) {
      addText(this, margin + 4, margin + language.height, t('menu.best', { score: best }), 12, COLORS.sun).setOrigin(0, 0);
    }

    // Toca em todas as telas do menu (a escolha de modo desliga); se já está tocando, segue de onde está
    new MusicController(this, 'menuMusic').playMusic();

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
        { label: t('menu.options'), action: () => this.scene.start('OptionsScene') },
        { label: t('menu.credits'), action: () => this.scene.start('CreditsScene') },
      ],
      width / 2,
      subtitle.y + subtitle.height / 2 + 56 * s, // centro do primeiro botão, logo abaixo do subtítulo
    );

    relayoutOnResize(this);
  }
}
