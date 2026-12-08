// O jogo dentro do app Android (Capacitor). No navegador, nada daqui roda.
import 'phaser';
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { BACK_EVENT } from '../ui/back';

/** O jogo está no app Android, e não no navegador. */
export const isNativeApp = Capacitor.isNativePlatform();

/**
 * Liga o jogo aos eventos do app Android.
 * Botão voltar: faz o mesmo que o ESC na tela aberta (pausar, voltar ao menu, continuar).
 * No menu principal, nenhuma tela trata o voltar: o app vai para segundo plano, como os outros apps.
 */
export function setupNativeApp(game: Phaser.Game): void {
  if (!isNativeApp) return;
  // Foi para segundo plano: o WebView só avisa a página (visibilitychange) cerca de 1 s depois, e
  // a cobra seguia andando nesse tempo. O blur, que é o que faz o Phaser suspender o som, nunca vem.
  // Repassa ao Phaser, na hora, os avisos do navegador: BLUR suspende o som e HIDDEN pausa a
  // partida (GameScene). Quando o aviso do WebView chega depois, repetido, não muda nada.
  App.addListener('pause', () => {
    game.events.emit(Phaser.Core.Events.BLUR);
    game.events.emit(Phaser.Core.Events.HIDDEN);
  });
  App.addListener('resume', () => {
    game.events.emit(Phaser.Core.Events.VISIBLE);
    game.events.emit(Phaser.Core.Events.FOCUS);
  });

  App.addListener('backButton', () => {
    if (game.events.listenerCount(BACK_EVENT) > 0) {
      game.events.emit(BACK_EVENT);
    } else {
      App.minimizeApp();
    }
  });
}
