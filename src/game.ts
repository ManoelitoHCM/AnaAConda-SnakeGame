import 'phaser';
import { COLORS, FONT } from './ui/theme';
import fontUrl from './assets/fonts/press-start-2p.woff2';
import BootScene from '@scenes/BootScene';
import MainScene from '@scenes/MainScene';
import GameScene from '@scenes/GameScene';
import PauseScene from '@scenes/PauseScene';
import HudScene from '@scenes/HudScene';
import CountdownScene from '@scenes/CountdownScene';
import SkinSelectScene from '@scenes/SkinSelectScene';
import GuideScene from '@scenes/GuideScene';
import GameOverScene from '@scenes/GameOverScene';
import CreditsScene from '@scenes/CreditScene';
import ModeSelectScene from '@scenes/ModeSelectScene';
import OptionsScene from '@scenes/OptionsScene';
import ScoreBoardScene from '@scenes/ScoreBoardScene';
import LateAudioScene from '@scenes/LateAudioScene';
import ContinueScene from '@scenes/ContinueScene';
import { isNativeApp, setupNativeApp } from './native/app';
import { startAds } from './services/AdService';
import { listenMusicKey } from './ui/musicToggle';
import { waitForPlay } from './ui/cover';
import { applyToPage } from './i18n';

// Capa e aviso "gire o celular" no idioma do aparelho (ou no escolhido no menu)
applyToPage();

// Já ouve o botão Jogar: quem toca antes de o jogo carregar vê o carregamento, e não um botão parado
void waitForPlay();

// No app Android a capa não aparece nem por um instante (o CSS do index.html esconde com esta classe)
if (isNativeApp) document.documentElement.classList.add('native-app');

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

// O canvas fica dentro do #game (index.html) e ocupa a janela toda
const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: COLORS.forest,
  pixelArt: true, // pixels nítidos ao ampliar (também desliga a suavização)
  scale: {
    // O canvas acompanha o tamanho da janela; cada tela se reorganiza quando ele muda
    mode: Phaser.Scale.RESIZE,
    width: '100%',
    height: '100%',
  },
  input: {
    // Dois dedos (analógico e pause, por exemplo): o Phaser conta o mouse como um dos três
    activePointers: 3,
    // Só os toques no próprio canvas: sem isto, tocar no campo de nome ou no aviso "gire o celular", que ficam
    // por cima dele, também apertaria o botão que está por baixo
    windowEvents: false,
  },
  scene: [BootScene, MainScene, ScoreBoardScene, GameScene, HudScene, PauseScene, CountdownScene, GameOverScene, CreditsScene, SkinSelectScene, ModeSelectScene, OptionsScene, GuideScene, LateAudioScene, ContinueScene],
};

async function startGame(): Promise<void> {
  await loadFont();
  const game = new Phaser.Game(config);
  // Com o jogo em segundo plano, o celular pode tirar o WebGL da página. O Phaser 3.70 não volta a desenhar
  // depois disso, e a tela ficaria vazia: recarrega assim que o WebGL volta.
  game.canvas.addEventListener('webglcontextrestored', () => window.location.reload());
  setupNativeApp(game);
  listenMusicKey(game);
  void startAds(); // só no app Android; não segura o jogo
  // Só em desenvolvimento: acesso pelo console do navegador para depurar (window.game)
  if (process.env.NODE_ENV !== 'production') (window as any).game = game;
}

window.addEventListener('load', () => void startGame());
