import 'phaser';
import MusicController from '../entities/MusicController';
import Menu from '../ui/Menu';
import { addBackground, addText, COLORS } from '../ui/theme';

import menuMusic from '../assets/soundtrack/main-scene.mp3';

export default class MainScene extends Phaser.Scene {
  private static musicController: MusicController | null = null;

  constructor() {
    super({ key: 'MainScene' });
  }

  preload(): void {
    this.load.audio('menuMusic', menuMusic);
  }

  create(): void {
    const { width, height } = this.scale;
    addBackground(this, 'bg-day');
    addText(this, width / 2, height * 0.17, 'ANA CONDA', 64, COLORS.sun);
    addText(this, width / 2, height * 0.17 + 70, 'O JOGO', 24);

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
          action: () => {
            MainScene.musicController.stopMusic();
            this.scene.start('GameScene');
          },
        },
        { label: 'PLACAR', action: () => this.scene.start('ScoreBoardScene') },
        { label: 'CRÉDITOS', action: () => this.scene.start('CreditsScene') },
      ],
      width / 2,
      height * 0.42,
    );
  }
}
