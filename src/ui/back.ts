import 'phaser';
import { addText, isTouch, makeClickable, uiScale } from './theme';
import { t } from '../i18n';

/** Evento do jogo disparado pelo botão voltar do Android (src/native/app.ts). */
export const BACK_EVENT = 'android-back';

/**
 * "Voltar" de uma tela: a tecla ESC e o botão voltar do Android fazem a mesma coisa.
 * O voltar do Android chega como evento do jogo, e a tela para de ouvir quando é encerrada.
 * - esc: false quando a tela já trata o ESC de outro jeito (a partida lê a tecla no update).
 */
export function onBack(scene: Phaser.Scene, action: () => void, { esc = true }: { esc?: boolean } = {}): void {
  // ESC segurado repete a tecla: sem o filtro, a pausa e a contagem ficariam se alternando
  if (esc) scene.input.keyboard!.on('keydown-ESC', (event: KeyboardEvent) => !event.repeat && action());
  scene.game.events.on(BACK_EVENT, action);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.game.events.off(BACK_EVENT, action));
}

/** O VOLTAR no pé das telas do menu: o texto (que também é botão), o ESC e o voltar do Android. */
export function addBackToMenu(scene: Phaser.Scene): void {
  const { width, height } = scene.scale;
  const back = () => scene.scene.start('MainScene');
  const label = t(isTouch() ? 'common.backTouch' : 'common.back');
  makeClickable(addText(scene, width / 2, height - 30 * uiScale(scene), label, 16), back);
  onBack(scene, back);
}
