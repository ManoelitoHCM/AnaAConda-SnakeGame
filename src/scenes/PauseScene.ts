import 'phaser';
import MusicController from '../entities/MusicController';
import { addText } from '../ui/theme';

export default class PauseScene extends Phaser.Scene {
  private musicController: MusicController;

  constructor() {
    super({ key: 'PauseScene' });
  }

  create(): void {
    const { width, height } = this.scale;
    const gameScene = this.scene.get('GameScene') as any;
    this.musicController = gameScene.musicController;
    this.musicController.pauseMusic();

    this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.5);
    addText(this, width / 2, height / 2 - 30, 'PAUSE', 64);
    addText(this, width / 2, height / 2 + 50, 'ESC - CONTINUAR', 16);

    this.input.keyboard.on('keydown-ESC', () => {
      this.musicController.resumeMusic();
      this.scene.stop();
      this.scene.resume('GameScene');
    });
  }
}
