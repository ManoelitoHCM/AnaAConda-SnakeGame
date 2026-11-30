import 'phaser';
import { addBackground, addText, COLORS } from '../ui/theme';

import bgDay from '../assets/ui/bg-day.webp';
import bgDusk from '../assets/ui/bg-dusk.webp';
import panel from '../assets/ui/panel.png';
import button from '../assets/ui/button.png';
import buttonHover from '../assets/ui/button-hover.png';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    // Recursos de interface usados por todas as telas
    this.load.image('bg-day', bgDay);
    this.load.image('bg-dusk', bgDusk);
    this.load.image('ui-panel', panel);
    this.load.image('ui-button', button);
    this.load.image('ui-button-hover', buttonHover);
  }

  create(): void {
    const { width, height } = this.scale;
    addBackground(this, 'bg-day');
    addText(this, width / 2, height * 0.2, 'ANA CONDA', 64, COLORS.sun);
    addText(this, width / 2, height * 0.2 + 70, 'O JOGO', 24);

    // O navegador só libera áudio depois de uma interação do jogador
    const hint = addText(this, width / 2, height * 0.5, 'CLIQUE OU APERTE ENTER', 20);
    this.tweens.add({ targets: hint, alpha: 0.2, duration: 600, yoyo: true, repeat: -1 });

    // Espera a tecla ser solta: assim o mesmo Enter não chega ao menu da próxima tela
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      this.scene.start('MainScene');
    };
    this.input.once('pointerup', start);
    this.input.keyboard.once('keyup-ENTER', start);
    this.input.keyboard.once('keyup-SPACE', start);
  }
}
