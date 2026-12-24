import 'phaser';
import Menu, { BUTTON_GAP, BUTTON_H } from '../ui/Menu';
import { addPanel, addText, COLORS, isTouch, relayoutOnResize, uiScale } from '../ui/theme';
import { onBack } from '../ui/back';
import { onMusicChange } from '../ui/musicToggle';
import { optionItems } from '../ui/options';
import type GameScene from './GameScene';
import { t } from '../i18n';

/** Menu da pausa: continuar, as mesmas opções da tela de Opções e sair para o menu. */
export default class PauseScene extends Phaser.Scene {
  constructor() {
    super('PauseScene');
  }

  create(): void {
    const { width, height } = this.scale;
    const s = uiScale(this);
    const cx = width / 2;
    const gameScene = this.scene.get('GameScene') as GameScene;

    // Escurece a partida e segura os toques (não chegam ao jogo nem à HUD por baixo)
    this.add.rectangle(cx, height / 2, width, height, 0x0a141e, 0.7).setInteractive();

    let leaving = false;
    const resume = () => {
      if (leaving) return;
      leaving = true;
      this.scene.stop();
      gameScene.resumeFromPause();
    };
    const quit = () => {
      if (leaving) return;
      leaving = true;
      gameScene.quitToMenu();
    };

    const options = optionItems(this.game);
    const items = [{ label: t('pause.continue'), action: resume }, ...options, { label: t('pause.quit'), action: quit }];
    const hints = ['', ...options.map((o) => o.hint), t('pause.quitHint')];

    // Quadro do tamanho do conteúdo: título, pontos, botões e a linha de ajuda
    const buttonH = Math.round(BUTTON_H * s);
    const step = buttonH + Math.round(BUTTON_GAP * s);
    const titleH = Math.round(96 * s);
    const hintH = Math.round(44 * s);
    const pad = Math.round(Math.max(28, 36 * s));
    const panelH = pad * 2 + titleH + items.length * step + hintH;
    const panelW = Math.round(Math.min(width * 0.94, Math.max(620 * s, 560)));
    const top = height / 2 - panelH / 2;
    const panel = addPanel(this, cx, height / 2, panelW, panelH);

    addText(this, cx, top + pad, t('pause.title'), 32, COLORS.sun, COLORS.wood).setOrigin(0.5, 0);
    addText(this, cx, top + pad + Math.round(56 * s), t('common.score', { score: this.registry.get('score') ?? 0 }), 12, COLORS.cream, COLORS.wood).setOrigin(0.5, 0);

    const hint = addText(this, cx, 0, '', 8, COLORS.cream, COLORS.wood).setAlpha(0.85);
    const menu = new Menu(this, items, cx, top + pad + titleH + buttonH / 2, {
      onSelect: (i) => hint.setText(hints[i]),
    });
    hint.setY(menu.bottom + hintH / 2 + Math.round(4 * s));
    onMusicChange(this, () => menu.refresh());

    // Pequena entrada do quadro
    this.cameras.main.setAlpha(0);
    this.tweens.add({ targets: this.cameras.main, alpha: 1, duration: 140 });
    this.tweens.add({ targets: panel, scaleX: { from: 0.94, to: 1 }, scaleY: { from: 0.94, to: 1 }, duration: 160, ease: 'Back.Out' });

    // ESC e o voltar do Android continuam a partida
    onBack(this, resume);
    if (!isTouch()) addText(this, cx, top + panelH + Math.round(24 * s), t('pause.resume'), 12);
    relayoutOnResize(this);
  }
}
