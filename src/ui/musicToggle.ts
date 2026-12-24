import 'phaser';
import { isMusicOn, setMusicOn } from '../services/ProgressService';
import { addIconButton, type IconButton } from './icons';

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

/** Avisa a tela quando a música liga ou desliga (botão, opções ou tecla M), até ela ser encerrada. */
export function onMusicChange(scene: Phaser.Scene, callback: () => void): void {
  scene.game.events.on(CHANGED, callback);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.game.events.off(CHANGED, callback));
}

export const musicIcon = () => (isMusicOn() ? 'icon-sound-on' : 'icon-sound-off');

// Tecla M em qualquer tela, menos enquanto digita o nome no placar
export function listenMusicKey(game: Phaser.Game): void {
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyM' || e.repeat) return;
    if (document.activeElement instanceof HTMLInputElement) return;
    toggleMusic(game);
  });
}

/** Botão com o ícone de som (alto-falante, ou com um X quando desligado); acompanha a tecla M. */
export function addMusicButton(scene: Phaser.Scene, x: number, y: number): IconButton {
  const button = addIconButton(scene, x, y, musicIcon, () => toggleMusic(scene.game));
  onMusicChange(scene, button.refresh);
  return button;
}
