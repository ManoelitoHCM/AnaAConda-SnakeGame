import 'phaser';
import Menu from '../ui/Menu';
import MainScene from './MainScene';
import { GAME_MODES } from '../game/modes';
import { getSelectedMode, selectMode } from '../services/ProgressService';
import { addBackground, addText, COLORS, isTouch, makeClickable, relayoutOnResize, uiScale, withBackdrop } from '../ui/theme';
import { onBack } from '../ui/back';
import { t } from '../i18n';

/** Escolha do modo antes de cada partida. Abre com o último modo jogado já marcado. */
export default class ModeSelectScene extends Phaser.Scene {
  constructor() {
    super('ModeSelectScene');
  }

  create(): void {
    const { width, height } = this.scale;
    const s = uiScale(this);

    addBackground(this, 'bg-day');
    addText(this, width / 2, height * 0.15, t('modes.title'), 32, COLORS.sun);

    const menuY = height * 0.32;
    const description = withBackdrop(this, addText(this, width / 2, 0, '', 12, COLORS.cream));

    const menu = new Menu(
      this,
      GAME_MODES.map((mode) => ({
        label: t(`modes.${mode.id}.name`),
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
        onSelect: (i) => description.setText(t(`modes.${GAME_MODES[i].id}.description`)),
      },
    );
    description.setY(menu.bottom + Math.round(40 * s));

    const back = () => this.scene.start('MainScene');
    makeClickable(addText(this, width / 2, height - 30 * s, t(isTouch() ? 'common.backTouch' : 'common.back'), 16), back);
    onBack(this, back);
    relayoutOnResize(this);
  }
}
