import { SKINS, Skin } from '../game/skins';
import { GAME_MODES, GameMode } from '../game/modes';

// Progresso local do jogador (recorde e cobra escolhida), salvo no navegador
const BEST_KEY = 'anaconda.best';
const SKIN_KEY = 'anaconda.skin';
const MODE_KEY = 'anaconda.mode';
const MUSIC_KEY = 'anaconda.music';
const CONTROL_SIDE_KEY = 'anaconda.controlSide';

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // modo anônimo/privado pode bloquear o localStorage
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* sem armazenamento: o progresso vale só nesta sessão */
  }
}

export function getBestScore(): number {
  return Number(read(BEST_KEY)) || 0;
}

export function isUnlocked(skin: Skin): boolean {
  return getBestScore() >= skin.unlockScore;
}

export function getSelectedSkin(): Skin {
  const skin = SKINS.find((s) => s.id === read(SKIN_KEY));
  return skin && isUnlocked(skin) ? skin : SKINS[0];
}

export function selectSkin(skin: Skin): void {
  if (isUnlocked(skin)) write(SKIN_KEY, skin.id);
}

// Último modo escolhido (vale para "jogar de novo" e já vem marcado na tela de modos)
export function getSelectedMode(): GameMode {
  return GAME_MODES.find((m) => m.id === read(MODE_KEY)) ?? GAME_MODES[0];
}

export function selectMode(mode: GameMode): void {
  write(MODE_KEY, mode.id);
}

// Música ligada, a menos que o jogador tenha desligado
export function isMusicOn(): boolean {
  return read(MUSIC_KEY) !== 'off';
}

export function setMusicOn(on: boolean): void {
  write(MUSIC_KEY, on ? 'on' : 'off');
}

// Lado da tela do analógico (tela de toque). O outro lado fica para o deslize.
export type ControlSide = 'left' | 'right';

export function getControlSide(): ControlSide {
  return read(CONTROL_SIDE_KEY) === 'right' ? 'right' : 'left';
}

export function setControlSide(side: ControlSide): void {
  write(CONTROL_SIDE_KEY, side);
}

/** Registra a pontuação da partida e devolve as cobras liberadas agora. */
export function recordScore(score: number): Skin[] {
  const before = getBestScore();
  if (score <= before) return [];
  write(BEST_KEY, String(score));
  return SKINS.filter((s) => s.unlockScore > before && s.unlockScore <= score);
}
