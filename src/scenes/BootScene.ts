import 'phaser';
import { addBackground, addText, COLORS, uiScale, isTouch, relayoutOnResize } from '../ui/theme';

import bgDay from '../assets/ui/bg-day.webp';
import bgDusk from '../assets/ui/bg-dusk.webp';
import panel from '../assets/ui/panel.png';
import button from '../assets/ui/button.png';
import buttonHover from '../assets/ui/button-hover.png';
import mapJson from '../assets/images/map_json.json';
import tileSetImage from '../assets/images/terrain_tiles_v2.png';
import fruitsSheet from '../assets/images/fruits.png';
import { SKINS, skinTextureKey } from '../game/skins';
import menuMusic from '../assets/soundtrack/main-scene.mp3';
import backgroundMusic from '../assets/soundtrack/game-start.mp3';
import highSpeedMusic from '../assets/soundtrack/fast-snake.mp3';
import gameOverMusic from '../assets/soundtrack/game-over.mp3';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  // Carrega tudo de uma vez: depois nenhuma tela fica esperando download (importante no 4G)
  preload(): void {
    const { width, height } = this.scale;
    const progress = addText(this, width / 2, height / 2, 'CARREGANDO 0%', 16);
    this.load.on('progress', (value: number) => progress.setText(`CARREGANDO ${Math.round(value * 100)}%`));
    this.load.once('complete', () => progress.destroy());

    // Telas
    this.load.image('bg-day', bgDay);
    this.load.image('bg-dusk', bgDusk);
    this.load.image('ui-panel', panel);
    this.load.image('ui-button', button);
    this.load.image('ui-button-hover', buttonHover);

    // Jogo
    this.load.tilemapTiledJSON('map', mapJson);
    this.load.image('tile_set', tileSetImage);
    SKINS.forEach((skin) =>
      this.load.spritesheet(skinTextureKey(skin.id), skin.image, { frameWidth: 64, frameHeight: 64 }),
    );
    this.load.spritesheet('fruits', fruitsSheet, { frameWidth: 64, frameHeight: 64 });

    // Músicas
    this.load.audio('menuMusic', menuMusic);
    this.load.audio('backgroundMusic', backgroundMusic);
    this.load.audio('highSpeedMusic', highSpeedMusic);
    this.load.audio('gameOverMusic', gameOverMusic);
  }

  create(): void {
    const { width, height } = this.scale;
    addBackground(this, 'bg-day');
    addText(this, width / 2, height * 0.2, 'ANA CONDA', 64, COLORS.sun);
    addText(this, width / 2, height * 0.2 + 70 * uiScale(this), 'O JOGO', 24);

    // O navegador só libera áudio depois de uma interação do jogador
    const hint = addText(this, width / 2, height * 0.5, isTouch() ? 'TOQUE PARA COMEÇAR' : 'CLIQUE OU APERTE ENTER', 20);
    this.tweens.add({ targets: hint, alpha: 0.2, duration: 600, yoyo: true, repeat: -1 });

    // Espera a tecla ser solta: assim o mesmo Enter não chega ao menu da próxima tela
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      if (isTouch()) this.enterFullscreen();
      this.scene.start('MainScene');
    };
    this.input.once('pointerup', start);
    this.input.keyboard.once('keyup-ENTER', start);
    this.input.keyboard.once('keyup-SPACE', start);

    relayoutOnResize(this);
  }

  // Celular: tela cheia e, onde o navegador permite (Android), trava na horizontal.
  // No iPhone a trava não existe; lá vale o aviso "gire o celular".
  private enterFullscreen(): void {
    if (this.scale.isFullscreen) return;
    this.scale.once('enterfullscreen', () => {
      (screen.orientation as any)?.lock?.('landscape').catch(() => {});
    });
    this.scale.startFullscreen();
  }
}
