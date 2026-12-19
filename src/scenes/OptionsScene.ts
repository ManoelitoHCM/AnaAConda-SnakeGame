import 'phaser';
import Menu from '../ui/Menu';
import { addBackground, addText, COLORS, isTouch, makeClickable, relayoutOnResize, uiScale, withBackdrop } from '../ui/theme';
import { onBack } from '../ui/back';
import { onMusicChange } from '../ui/musicToggle';
import { optionItems } from '../ui/options';
import { t } from '../i18n';

/** Opções do menu principal: música e lado do controle (as mesmas da pausa). */
export default class OptionsScene extends Phaser.Scene {
  constructor() {
    super('OptionsScene');
  }

  create(): void {
    const { width, height } = this.scale;
    const s = uiScale(this);

    addBackground(this, 'bg-day');
    addText(this, width / 2, height * 0.17, t('options.title'), 32, COLORS.sun);

    const items = optionItems(this.game);
    const hint = withBackdrop(this, addText(this, width / 2, 0, '', 12, COLORS.cream));
    const menu = new Menu(this, items, width / 2, height * 0.36, {
      onSelect: (i) => hint.setText(items[i].hint),
    });
    hint.setY(menu.bottom + Math.round(40 * s));
    onMusicChange(this, () => menu.refresh());

    const back = () => this.scene.start('MainScene');
    makeClickable(addText(this, width / 2, height - 30 * s, t(isTouch() ? 'common.backTouch' : 'common.back'), 16), back);
    onBack(this, back);
    relayoutOnResize(this);
  }
}
