import { SKINS, Skin } from '../game/skins';

// Progresso local do jogador (recorde e cobra escolhida), salvo no navegador
const BEST_KEY = 'anaconda.best';
const SKIN_KEY = 'anaconda.skin';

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

/** Registra a pontuação da partida e devolve as cobras liberadas agora. */
export function recordScore(score: number): Skin[] {
  const before = getBestScore();
  if (score <= before) return [];
  write(BEST_KEY, String(score));
  return SKINS.filter((s) => s.unlockScore > before && s.unlockScore <= score);
}
