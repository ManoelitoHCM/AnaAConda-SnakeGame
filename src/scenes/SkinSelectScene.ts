import 'phaser';
import { SKINS, skinTextureKey } from '../game/skins';
import { getBestScore, getSelectedSkin, isUnlocked, selectSkin } from '../services/ProgressService';
import { addBackground, addPanel, addText, COLORS, isTouch, makeClickable, relayoutOnResize, uiScale } from '../ui/theme';
import { onBack } from '../ui/back';
import { t } from '../i18n';

// Desenho de prévia: uma cobra em "S" com as mesmas peças do jogo (coluna, linha, frame)
const PREVIEW: [number, number, number][] = [
  [0, 1, 4 + 2 * 5], // cauda ligada à direita
  [1, 1, 1],
  [2, 1, 2 + 2 * 5], // curva cima/esquerda
  [2, 0, 0], // curva baixo/direita
  [3, 0, 1],
  [4, 0, 4], // cabeça para a direita
];

export default class SkinSelectScene extends Phaser.Scene {
  private index = 0;
  private parts: Phaser.GameObjects.Image[] = [];
  private nameText: Phaser.GameObjects.Text;
  private infoText: Phaser.GameObjects.Text;
  private counter: Phaser.GameObjects.Text;
  private confirmText: Phaser.GameObjects.Text;

  constructor() {
    super('SkinSelectScene');
  }

  create(): void {
    const { width, height } = this.scale;
    const s = uiScale(this);
    this.index = SKINS.indexOf(getSelectedSkin());
    this.parts = [];

    addBackground(this, 'bg-day');
    this.add.rectangle(width / 2, height / 2, width, height, 0x0a141e, 0.45);
    addPanel(this, width / 2, height / 2, Math.round(720 * s), Math.round(520 * s));
    addText(this, width / 2, height / 2 - 200 * s, t('skins.title'), 28, COLORS.sun, COLORS.wood);

    // Prévia
    const cell = Math.round(64 * s);
    const ox = width / 2 - 2.5 * cell;
    const oy = height / 2 - 70 * s - cell;
    PREVIEW.forEach(([cx, cy]) => {
      this.parts.push(this.add.image(ox + cx * cell + cell / 2, oy + cy * cell + cell / 2, 'snake-ana', 0).setDisplaySize(cell, cell));
    });

    this.nameText = addText(this, width / 2, height / 2 + 70 * s, '', 28, COLORS.cream, COLORS.wood);
    this.infoText = addText(this, width / 2, height / 2 + 120 * s, '', 12, COLORS.cream, COLORS.wood);
    this.counter = addText(this, width / 2, height / 2 + 160 * s, '', 12, COLORS.cream, COLORS.wood);

    // Setas de troca (clique/toque)
    const left = addText(this, width / 2 - 300 * s, height / 2 - 30 * s, '<', 48, COLORS.sun, COLORS.wood).setPadding(16);
    const right = addText(this, width / 2 + 300 * s, height / 2 - 30 * s, '>', 48, COLORS.sun, COLORS.wood).setPadding(16);
    makeClickable(left, () => this.change(-1));
    makeClickable(right, () => this.change(1));

    this.confirmText = addText(this, width / 2, height / 2 + 215 * s, '', 20, COLORS.sun, COLORS.wood).setPadding(12);
    makeClickable(this.confirmText, () => this.confirm());

    const back = () => this.scene.start('MainScene');
    makeClickable(addText(this, width / 2, height - 30 * s, t(isTouch() ? 'common.backTouch' : 'common.back'), 16), back);

    // Teclado
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.change(-1);
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') this.change(1);
      else if (e.code === 'Enter' || e.code === 'Space') this.confirm();
      else if (e.code === 'Escape') back();
    };
    window.addEventListener('keydown', onKey);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.removeEventListener('keydown', onKey));
    // O ESC já está no onKey; aqui só o voltar do Android
    onBack(this, back, { esc: false });

    // Deslizar para os lados no celular
    let startX: number | null = null;
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => (startX = p.x));
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (startX !== null && Math.abs(p.x - startX) > 40 * s) this.change(p.x < startX ? 1 : -1);
      startX = null;
    });

    this.show();
    relayoutOnResize(this);
  }

  private change(step: number): void {
    this.index = (this.index + step + SKINS.length) % SKINS.length;
    this.show();
  }

  private confirm(): void {
    const skin = SKINS[this.index];
    if (!isUnlocked(skin)) return;
    selectSkin(skin);
    this.scene.start('MainScene');
  }

  private show(): void {
    const skin = SKINS[this.index];
    const unlocked = isUnlocked(skin);
    const key = skinTextureKey(skin.id);

    PREVIEW.forEach(([, , frame], i) => {
      const part = this.parts[i];
      part.setTexture(key, frame);
      if (unlocked) part.clearTint().setAlpha(1);
      else part.setTint(0x222222).setAlpha(0.8); // silhueta enquanto bloqueada
    });

    this.nameText.setText(unlocked ? t(`skins.${skin.id}`) : '???');
    this.infoText.setText(
      unlocked
        ? t(skin.id === getSelectedSkin().id ? 'skins.current' : 'skins.unlocked')
        : t('skins.locked', { score: skin.unlockScore, best: getBestScore() }),
    );
    this.counter.setText(`${this.index + 1} / ${SKINS.length}`);
    this.confirmText.setText(unlocked ? (t(isTouch() ? 'skins.chooseTouch' : 'skins.choose')) : '');
  }
}
