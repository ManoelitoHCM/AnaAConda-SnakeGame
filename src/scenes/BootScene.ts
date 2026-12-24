import 'phaser';
import { addBackground, addText, COLORS, uiScale, relayoutOnResize } from '../ui/theme';
import { waitForPlay } from '../ui/cover';
import { applySavedMusic } from '../ui/musicToggle';
import { createIconTextures } from '../ui/icons';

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
import { t } from '../i18n';

export default class BootScene extends Phaser.Scene {
  private waitingPlay = false;

  constructor() {
    super('BootScene');
  }

  // Carrega o que o menu e o começo da partida usam. As músicas da cobra veloz e do fim de jogo
  // vêm depois, em segundo plano (LateAudioScene): são as maiores e só tocam bem mais tarde.
  preload(): void {
    const { width, height } = this.scale;
    const progress = addText(this, width / 2, height / 2, t('common.loadingPct', { pct: 0 }), 16);
    this.load.on('progress', (value: number) =>
      // Recentraliza: quem tocou em Jogar com o celular em pé girou a tela no meio da carga
      progress
        .setText(t('common.loadingPct', { pct: Math.round(value * 100) }))
        .setPosition(this.scale.width / 2, this.scale.height / 2),
    );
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
  }

  create(): void {
    const { width, height } = this.scale;
    applySavedMusic(this.game); // começa mudo se o jogador desligou a música da outra vez
    createIconTextures(this);
    addBackground(this, 'bg-day');
    addText(this, width / 2, height * 0.2, 'ANA CONDA', 64, COLORS.sun);
    addText(this, width / 2, height * 0.2 + 70 * uiScale(this), t('common.subtitle'), 24);

    // O botão Jogar da capa (index.html) é a interação que libera áudio e tela cheia.
    // O game.ts já o escuta desde a abertura: se o jogador tocou durante a carga, segue direto.
    // A tela se recria ao girar ou redimensionar: o aguardo é registrado uma vez só.
    if (!this.waitingPlay) {
      this.waitingPlay = true;
      waitForPlay().then(() => {
        // Só baixa para quem vai jogar: as duas músicas dessa cena são a maior parte do site
        this.scene.launch('LateAudioScene');
        this.scene.start('MainScene');
      });
    }

    relayoutOnResize(this);
  }
}
