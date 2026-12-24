import { SKINS, type Skin } from '../game/skins';
import { GAME_MODES, type GameMode } from '../game/modes';
import { read, write } from './storage';

// Progresso e escolhas do jogador, guardados no aparelho

export function getBestScore(): number {
  return Number(read('anaconda.best')) || 0;
}

export function isUnlocked(skin: Skin): boolean {
  return getBestScore() >= skin.unlockScore;
}

export function getSelectedSkin(): Skin {
  const skin = SKINS.find((s) => s.id === read('anaconda.skin'));
  return skin && isUnlocked(skin) ? skin : SKINS[0];
}

export function selectSkin(skin: Skin): void {
  if (isUnlocked(skin)) write('anaconda.skin', skin.id);
}

// Último modo escolhido (vale para "jogar de novo" e já vem marcado na tela de modos)
export function getSelectedMode(): GameMode {
  return GAME_MODES.find((m) => m.id === read('anaconda.mode')) ?? GAME_MODES[0];
}

export function selectMode(mode: GameMode): void {
  write('anaconda.mode', mode.id);
}

// Música ligada, a menos que o jogador tenha desligado
export function isMusicOn(): boolean {
  return read('anaconda.music') !== 'off';
}

export function setMusicOn(on: boolean): void {
  write('anaconda.music', on ? 'on' : 'off');
}

// Lado da tela do analógico (tela de toque). O outro lado fica para o deslize.
export type ControlSide = 'left' | 'right';

export function getControlSide(): ControlSide {
  return read('anaconda.controlSide') === 'right' ? 'right' : 'left';
}

export function setControlSide(side: ControlSide): void {
  write('anaconda.controlSide', side);
}

/** Registra a pontuação da partida e devolve as cobras liberadas agora. */
export function recordScore(score: number): Skin[] {
  const before = getBestScore();
  if (score <= before) return [];
  write('anaconda.best', String(score));
  return SKINS.filter((s) => s.unlockScore > before && s.unlockScore <= score);
}
