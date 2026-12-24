import 'phaser';
import { getControlSide, isMusicOn, setControlSide } from '../services/ProgressService';
import type { MenuItem } from './Menu';
import { musicIcon, toggleMusic } from './musicToggle';
import { isTouch } from './theme';
import { t } from '../i18n';

/** Evento do jogo quando o analógico troca de lado (o analógico da partida se reposiciona). */
export const CONTROLS_CHANGED = 'controls-changed';

export function toggleControlSide(game: Phaser.Game): void {
  setControlSide(getControlSide() === 'left' ? 'right' : 'left');
  game.events.emit(CONTROLS_CHANGED);
}

/**
 * As opções do jogo, iguais na tela de Opções e na pausa. São botões que alternam: clique,
 * Enter ou as setas para os lados trocam o valor sem sair da tela.
 * `hint` é a linha de ajuda mostrada embaixo quando o botão está marcado.
 */
export function optionItems(game: Phaser.Game): (MenuItem & { hint: string })[] {
  return [
    {
      label: () => t(isMusicOn() ? 'music.on' : 'music.off'),
      widest: t('music.off'),
      icon: musicIcon,
      toggle: true,
      action: () => toggleMusic(game),
      hint: t(isTouch() ? 'music.hintTouch' : 'music.hint'),
    },
    {
      label: () => t(getControlSide() === 'left' ? 'controls.left' : 'controls.right'),
      // o maior dos dois muda com o idioma
      widest: [t('controls.left'), t('controls.right')].reduce((a, b) => (b.length > a.length ? b : a)),
      icon: () => `icon-side-${getControlSide()}`,
      toggle: true,
      action: () => toggleControlSide(game),
      hint: t(isTouch() ? 'controls.hintTouch' : 'controls.hint'),
    },
  ];
}
