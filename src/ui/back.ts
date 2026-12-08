import 'phaser';

/** Evento do jogo disparado pelo botão voltar do Android (src/native/app.ts). */
export const BACK_EVENT = 'android-back';

/**
 * "Voltar" de uma tela: a tecla ESC e o botão voltar do Android fazem a mesma coisa.
 * O voltar do Android chega como evento do jogo, e a tela para de ouvir quando é encerrada.
 * - once: só a primeira vez (a pausa, que fecha ao continuar);
 * - esc: false quando a tela já trata o ESC de outro jeito (a partida lê a tecla no update).
 */
export function onBack(
  scene: Phaser.Scene,
  action: () => void,
  { once = false, esc = true }: { once?: boolean; esc?: boolean } = {},
): void {
  if (esc) {
    if (once) scene.input.keyboard.once('keydown-ESC', action);
    else scene.input.keyboard.on('keydown-ESC', action);
  }
  if (once) scene.game.events.once(BACK_EVENT, action);
  else scene.game.events.on(BACK_EVENT, action);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.game.events.off(BACK_EVENT, action));
}
