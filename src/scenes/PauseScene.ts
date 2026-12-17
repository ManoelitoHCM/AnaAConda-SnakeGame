import 'phaser';
import MusicController from '../entities/MusicController';
import { addText, isTouch, makeClickable } from '../ui/theme';
import { onBack } from '../ui/back';
import type GameScene from './GameScene';

export default class PauseScene extends Phaser.Scene {
  private musicController: MusicController;

  constructor() {
    super('PauseScene');
  }

  create(): void {
    const { width, height } = this.scale;
    const gameScene = this.scene.get('GameScene') as any;
    this.musicController = gameScene.musicController;

    const overlay = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.5);
    addText(this, width / 2, height / 2 - 30, 'PAUSE', 64);
    addText(this, width / 2, height / 2 + 50, isTouch() ? 'TOQUE PARA CONTINUAR' : 'ESC - CONTINUAR', 16);

    const resume = () => {
      this.musicController.resumeMusic();
      this.scene.stop();
      // A cobra só volta a andar depois da contagem 3, 2, 1
      (this.scene.get('GameScene') as GameScene).startCountdown();
    };
    onBack(this, resume, { once: true });
    makeClickable(overlay, resume);
  }
}
