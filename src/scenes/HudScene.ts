import 'phaser';
import { addText, isTouch, relayoutOnResize, uiScale } from '../ui/theme';
import Joystick from '../ui/Joystick';
import { addMusicButton } from '../ui/musicToggle';
import { addIconButton } from '../ui/icons';
import { APPLE_FRAME, skinTextureKey } from '../game/skins';
import { getSelectedSkin } from '../services/ProgressService';
import type GameScene from './GameScene';

/** Placar, efeitos ativos, botões de pause e som, por cima do jogo e no tamanho da tela (sem o zoom do mapa). */
export default class HudScene extends Phaser.Scene {
  private effectIcons: { icon: Phaser.GameObjects.Image; time: Phaser.GameObjects.Text }[] = [];
  private effectsTop = 0;
  private joystick: Joystick | null = null; // só em tela de toque

  constructor() {
    super('HudScene');
  }

  private get gameScene(): GameScene {
    return this.scene.get('GameScene') as GameScene;
  }

  create(): void {
    const { width } = this.scale;
    const s = uiScale(this);
    const margin = Math.round(16 * s);
    this.effectIcons = [];
    this.joystick = null;

    // Pontos: maçã + número sobre uma faixa escura, legível em cima da grama
    const appleSize = Math.round(40 * s);
    const pill = this.add.graphics();
    const apple = this.add
      .image(margin + Math.round(10 * s), margin + Math.round(8 * s), skinTextureKey(getSelectedSkin().id), APPLE_FRAME)
      .setDisplaySize(appleSize, appleSize)
      .setOrigin(0, 0);
    const score = addText(this, apple.x + appleSize + Math.round(10 * s), apple.y + appleSize / 2, '', 20).setOrigin(0, 0.5);
    const drawPill = () => {
      const w = score.x + score.width + Math.round(16 * s) - margin;
      const h = appleSize + Math.round(16 * s);
      pill.clear().fillStyle(0x0a141e, 0.55).fillRoundedRect(margin, margin, w, h, Math.round(12 * s));
    };
    const setScore = (value: number) => {
      score.setText(String(value));
      drawPill();
    };
    setScore(this.registry.get('score') ?? 0);
    this.effectsTop = margin + appleSize + Math.round(28 * s);

    // Cada ponto dá um pulinho no número
    const appleScale = apple.scaleX;
    const onScore = (_parent: unknown, value: number) => {
      setScore(value);
      this.tweens.killTweensOf([score, apple]);
      score.setScale(1);
      apple.setScale(appleScale);
      this.tweens.add({ targets: score, scale: 1.25, duration: 90, yoyo: true, ease: 'Quad.Out' });
      this.tweens.add({ targets: apple, scale: appleScale * 1.25, duration: 90, yoyo: true, ease: 'Quad.Out' });
    };
    this.registry.events.on('changedata-score', onScore);

    // Pause (no celular não existe ESC) e som, no canto de cima à direita
    const pause = addIconButton(this, 0, 0, () => 'icon-pause', () => this.gameScene.pauseGame());
    pause.container.setPosition(width - margin - pause.size / 2, margin + pause.size / 2);
    const music = addMusicButton(this, 0, 0);
    music.container.setPosition(pause.container.x - pause.size - Math.round(12 * s), pause.container.y);
    if (!isTouch()) {
      addText(this, pause.container.x, pause.container.y + pause.size / 2 + Math.round(14 * s), 'ESC', 8).setAlpha(0.8);
      addText(this, music.container.x, music.container.y + music.size / 2 + Math.round(14 * s), 'M', 8).setAlpha(0.8);
    }

    // Analógico no lado escolhido nas Opções, só em tela de toque
    if (isTouch()) {
      this.joystick = new Joystick(this, (direction) => this.gameScene.steer(direction));
    }

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.registry.events.off('changedata-score', onScore);
    });
    relayoutOnResize(this);
  }

  // Ícones dos efeitos ativos com os segundos restantes, abaixo do placar
  update(): void {
    this.joystick?.update();
    const effects = this.gameScene.getActiveEffects();
    const s = uiScale(this);
    const size = Math.round(40 * s);
    const margin = Math.round(16 * s);

    while (this.effectIcons.length < effects.length) {
      const icon = this.add.image(0, 0, 'fruits', 0).setDisplaySize(size, size).setOrigin(0, 0);
      const time = addText(this, 0, 0, '', 12).setOrigin(0, 0.5);
      this.effectIcons.push({ icon, time });
    }

    this.effectIcons.forEach((slot, i) => {
      const effect = effects[i];
      slot.icon.setVisible(!!effect);
      slot.time.setVisible(!!effect);
      if (!effect) return;

      const y = this.effectsTop + i * (size + Math.round(6 * s));
      const remaining = Math.max(0, Math.ceil(effect.remainingMs / 1000));
      slot.icon.setFrame(effect.powerUp.frame).setPosition(margin, y);
      slot.time.setText(`${remaining}s`).setPosition(margin + size + Math.round(8 * s), y + size / 2);
      // Pisca no último segundo (pelo tempo que falta: com a partida parada, não pisca)
      slot.icon.setAlpha(remaining <= 1 && Math.floor(effect.remainingMs / 150) % 2 ? 0.3 : 1);
    });
  }
}
