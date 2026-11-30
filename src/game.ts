import 'phaser';
import { FONT } from './ui/theme';
import fontUrl from './assets/fonts/press-start-2p.woff2';
import BootScene from '@scenes/BootScene';
import MainScene from '@scenes/MainScene';
import GameScene from '@scenes/GameScene'; 
import PauseScene from '@scenes/PauseScene';
import GameOverScene from '@scenes/GameOverScene';
import CreditsScene from '@scenes/CreditScene';
import ScoreBoardScene from '@scenes/ScoreBoardScene';

export class Game extends Phaser.Game {
  constructor(config: Phaser.Types.Core.GameConfig) {
    super(config);
  }
}

// A fonte pixel precisa estar carregada antes do Phaser desenhar qualquer texto
async function loadFont(): Promise<void> {
  try {
    const font = new FontFace(FONT, `url(${fontUrl})`);
    await font.load();
    document.fonts.add(font);
  } catch (e) {
    console.warn('Não foi possível carregar a fonte, usando a padrão.', e);
  }
}

window.addEventListener('load', async () => {
  await loadFont();

  const cfg: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game',
    width: window.innerWidth, // Ajusta a largura para ocupar toda a janela
    height: window.innerHeight, // Ajusta a altura para ocupar toda a janela
    scene: [BootScene, MainScene, ScoreBoardScene, GameScene, PauseScene, GameOverScene, CreditsScene], // Adicione todas as scenes aqui
    backgroundColor: '#14261a',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    render: {
      pixelArt: true,
      antialias: false,
    },
    dom: {
      createContainer: true
    }
  };

  const game = new Game(cfg);

  // Adicione um listener para redimensionar a janela
  window.addEventListener('resize', () => {
    game.scale.resize(window.innerWidth, window.innerHeight);
  });
});
