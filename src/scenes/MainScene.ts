import 'phaser';
import MusicController from '../entities/MusicController';
import Menu from '../ui/Menu';
import { addBackground, addText, COLORS, uiScale, relayoutOnResize } from '../ui/theme';
import { addMusicToggle } from '../ui/musicToggle';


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
    addText(this, width / 2, height * 0.17 + 70 * uiScale(this), 'O JOGO', 24);
    const margin = Math.round(16 * uiScale(this));
    addMusicToggle(this, width - margin, margin).setOrigin(1, 0).setPadding(12, 8, 4, 8);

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
          label: 'INICIAR JOGO',
          action: () => this.scene.start('ModeSelectScene'),
        },
        { label: 'ESCOLHA SUA COBRA', action: () => this.scene.start('SkinSelectScene') },
        { label: 'COMO JOGAR', action: () => this.scene.start('GuideScene') },
        { label: 'PLACAR', action: () => this.scene.start('ScoreBoardScene') },
        { label: 'CREDITOS', action: () => this.scene.start('CreditsScene') },
      ],
      width / 2,
      height * 0.36,
    );

    relayoutOnResize(this);
  }
}
