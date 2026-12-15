import 'phaser';
import Menu from '../ui/Menu';
import MainScene from './MainScene';
import { GAME_MODES } from '../game/modes';
import { getSelectedMode, selectMode } from '../services/ProgressService';
import { addBackground, addText, COLORS, isTouch, makeClickable, relayoutOnResize, uiScale } from '../ui/theme';
import { onBack } from '../ui/back';

/** Escolha do modo antes de cada partida. Abre com o último modo jogado já marcado. */
export default class ModeSelectScene extends Phaser.Scene {
  constructor() {
    super('ModeSelectScene');
  }

  create(): void {
    const { width, height } = this.scale;
    const s = uiScale(this);

    addBackground(this, 'bg-day');
    addText(this, width / 2, height * 0.15, 'ESCOLHA O MODO', 32, COLORS.sun);

    const menuY = height * 0.32;
    const description = addText(this, width / 2, menuY + 3 * 84 * s + 10 * s, '', 12, COLORS.cream);

    new Menu(
      this,
      GAME_MODES.map((mode) => ({
        label: mode.name,
        action: () => {
          selectMode(mode);
          MainScene.stopMenuMusic();
          this.scene.start('GameScene');
        },
      })),
      width / 2,
      menuY,
      {
        selected: GAME_MODES.indexOf(getSelectedMode()),
        onSelect: (i) => description.setText(GAME_MODES[i].description),
      },
    );

    const back = () => this.scene.start('MainScene');
    makeClickable(addText(this, width / 2, height - 30 * s, isTouch() ? '< VOLTAR' : 'ESC - VOLTAR', 16), back);
    onBack(this, back);
    relayoutOnResize(this);
  }
}
