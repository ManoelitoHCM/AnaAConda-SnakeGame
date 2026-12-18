import 'phaser';
import { isMusicOn, setMusicOn } from '../services/ProgressService';
import { addText, makeClickable } from './theme';
import { t } from '../i18n';

// O jogo só tem música (nenhum outro som), então desligar a música é silenciar o som do jogo todo
const CHANGED = 'music-changed';

export function applySavedMusic(game: Phaser.Game): void {
  game.sound.mute = !isMusicOn();
}

export function toggleMusic(game: Phaser.Game): void {
  setMusicOn(!isMusicOn());
  applySavedMusic(game);
  game.events.emit(CHANGED);
}

// Tecla M em qualquer tela, menos enquanto digita o nome no placar
export function listenMusicKey(game: Phaser.Game): void {
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyM' || e.repeat) return;
    if (document.activeElement instanceof HTMLInputElement) return;
    toggleMusic(game);
  });
}

/** Botão de texto "MUSICA: SIM / NAO" (no idioma do jogo) que liga e desliga a música e acompanha a tecla M. */
export function addMusicToggle(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Text {
  const label = () => t(isMusicOn() ? 'music.on' : 'music.off');
  const text = addText(scene, x, y, label(), 16);
  makeClickable(text, () => toggleMusic(scene.game));
  const refresh = () => text.setText(label());
  scene.game.events.on(CHANGED, refresh);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.game.events.off(CHANGED, refresh));
  return text;
}
