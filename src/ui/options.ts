import 'phaser';
import { getControlSide, isMusicOn, setControlSide } from '../services/ProgressService';
import { MenuItem } from './Menu';
import { musicIcon, toggleMusic } from './musicToggle';
import { isTouch } from './theme';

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
      label: () => (isMusicOn() ? 'MUSICA: LIGADA' : 'MUSICA: DESLIGADA'),
      widest: 'MUSICA: DESLIGADA',
      icon: musicIcon,
      toggle: true,
      action: () => toggleMusic(game),
      hint: isTouch() ? 'TAMBEM NO ICONE DE SOM DA PARTIDA' : 'ATALHO: TECLA M',
    },
    {
      label: () => (getControlSide() === 'left' ? 'CONTROLE: ESQUERDA' : 'CONTROLE: DIREITA'),
      widest: 'CONTROLE: ESQUERDA',
      icon: () => `icon-side-${getControlSide()}`,
      toggle: true,
      action: () => toggleControlSide(game),
      hint: isTouch() ? 'LADO DO ANALOGICO. NO OUTRO, DESLIZE' : 'LADO DO ANALOGICO NO CELULAR E TABLET',
    },
  ];
}
