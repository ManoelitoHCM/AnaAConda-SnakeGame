import 'phaser';
import { FONT } from './ui/theme';
import fontUrl from './assets/fonts/press-start-2p.woff2';
import BootScene from '@scenes/BootScene';
import MainScene from '@scenes/MainScene';
import GameScene from '@scenes/GameScene';
import PauseScene from '@scenes/PauseScene';
import HudScene from '@scenes/HudScene';
import SkinSelectScene from '@scenes/SkinSelectScene';
import GuideScene from '@scenes/GuideScene';
import GameOverScene from '@scenes/GameOverScene';
import CreditsScene from '@scenes/CreditScene';
import ScoreBoardScene from '@scenes/ScoreBoardScene';
import LateAudioScene from '@scenes/LateAudioScene';
import { isNativeApp, setupNativeApp } from './native/app';

// No app Android a capa não aparece nem por um instante (o CSS do index.html esconde com esta classe)
if (isNativeApp) document.documentElement.classList.add('native-app');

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
    scene: [BootScene, MainScene, ScoreBoardScene, GameScene, HudScene, PauseScene, GameOverScene, CreditsScene, SkinSelectScene, GuideScene, LateAudioScene],
    backgroundColor: '#14261a',
    scale: {
      // O canvas acompanha o tamanho da janela; cada tela se reorganiza quando ele muda
      mode: Phaser.Scale.RESIZE,
      width: '100%',
      height: '100%',
    },
    render: {
      pixelArt: true,
      antialias: false,
    },
    input: {
      activePointers: 2,
    },
  };

  const game = new Game(cfg);
  setupNativeApp(game);
  // Só em desenvolvimento: acesso pelo console do navegador para depurar (window.game)
  if (process.env.NODE_ENV !== 'production') (window as any).game = game;
});
