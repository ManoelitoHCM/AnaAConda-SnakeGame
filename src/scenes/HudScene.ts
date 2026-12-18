import 'phaser';
import { ActiveEffect } from '../entities/PowerUpManager';
import { addText, isTouch, makeClickable, uiScale } from '../ui/theme';
import Joystick from '../ui/Joystick';
import { addMusicToggle } from '../ui/musicToggle';
import type GameScene from './GameScene';
import { t } from '../i18n';

/** Placar, efeitos ativos e botão de pause por cima do jogo, no tamanho da tela (sem o zoom do mapa). */
export default class HudScene extends Phaser.Scene {
  private effectIcons: { icon: Phaser.GameObjects.Image; time: Phaser.GameObjects.Text }[] = [];

  constructor() {
    super('HudScene');
  }

  create(): void {
    const s = uiScale(this);
    const margin = Math.round(16 * s);
    this.effectIcons = [];

    const score = addText(this, margin, margin, t('common.score', { score: this.registry.get('score') ?? 0 }), 16).setOrigin(0, 0);
    const onScore = (_parent: unknown, value: number) => score.setText(t('common.score', { score: value }));
    this.registry.events.on('changedata-score', onScore);

    // Botão de pause: no celular não existe ESC
    const pause = addText(this, this.scale.width - margin, margin, t(isTouch() ? 'hud.pauseTouch' : 'hud.pause'), 16).setOrigin(1, 0);
    pause.setPadding(12, 8, 4, 8); // área de toque maior
    makeClickable(pause, () => (this.scene.get('GameScene') as any).pauseGame());

    // Liga/desliga a música, à esquerda do pause
    const music = addMusicToggle(this, 0, margin).setOrigin(1, 0).setPadding(12, 8, 4, 8);
    const placeMusic = () => music.setX(pause.x - pause.width - margin * 2);
    placeMusic();

    // Analógico no canto esquerdo, só em tela de toque
    if (isTouch()) {
      new Joystick(this, (direction) => (this.scene.get('GameScene') as GameScene).steer(direction));
    }

    const onResize = () => {
      pause.setX(this.scale.width - margin);
      placeMusic();
    };
    this.scale.on('resize', onResize);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.registry.events.off('changedata-score', onScore);
      this.scale.off('resize', onResize);
    });
  }

  // Ícones dos efeitos ativos com os segundos restantes, abaixo do placar
  update(): void {
    const game = this.scene.get('GameScene') as any;
    const effects: ActiveEffect[] = game?.getActiveEffects?.() ?? [];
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

      const y = margin + Math.round(36 * s) + i * (size + Math.round(6 * s));
      const remaining = Math.max(0, Math.ceil((effect.endsAt - game.time.now) / 1000));
      slot.icon.setFrame(effect.powerUp.frame).setPosition(margin, y);
      slot.time.setText(`${remaining}s`).setPosition(margin + size + Math.round(8 * s), y + size / 2);
      // Pisca no último segundo
      slot.icon.setAlpha(remaining <= 1 && Math.floor(game.time.now / 150) % 2 ? 0.3 : 1);
    });
  }
}
