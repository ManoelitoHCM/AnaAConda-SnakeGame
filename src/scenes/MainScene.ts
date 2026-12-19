import 'phaser';
import MusicController from '../entities/MusicController';
import Menu from '../ui/Menu';
import { addBackground, addText, COLORS, uiScale, relayoutOnResize } from '../ui/theme';
import { addMusicButton } from '../ui/musicToggle';
import { getBestScore } from '../services/ProgressService';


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
    addText(this, width / 2, height * 0.14, 'ANA CONDA', 64, COLORS.sun);
    const subtitle = addText(this, width / 2, height * 0.14 + 64 * uiScale(this), 'O JOGO', 24);
    const s = uiScale(this);
    const margin = Math.round(16 * s);
    // Som no canto, como na partida; o recorde no outro canto dá um motivo para jogar de novo
    const music = addMusicButton(this, 0, 0);
    music.container.setPosition(width - margin - music.size / 2, margin + music.size / 2);
    const best = getBestScore();
    if (best > 0) addText(this, margin, music.container.y, `RECORDE: ${best}`, 12, COLORS.sun).setOrigin(0, 0.5);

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
        { label: 'OPCOES', action: () => this.scene.start('OptionsScene') },
        { label: 'CREDITOS', action: () => this.scene.start('CreditsScene') },
      ],
      width / 2,
      subtitle.y + subtitle.height / 2 + 56 * s, // centro do primeiro botão, logo abaixo do subtítulo
    );

    relayoutOnResize(this);
  }
}
