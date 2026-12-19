/**
 * Modos de jogo. O escolhido fica salvo no aparelho (ProgressService) e vale para "jogar de novo".
 * O nome e a explicação de cada modo ficam nos arquivos de idioma (src/i18n), em modes.<id>.
 */
export type GameModeId = 'classic' | 'wrap' | 'portals';

export interface GameMode {
  id: GameModeId;
}

export const GAME_MODES: GameMode[] = [
  { id: 'classic' },
  { id: 'wrap' },
  { id: 'portals' },
];

// Portais: pares da mesma cor. Posição em fração do mapa, longe da cerca e da linha onde a cobra começa.
export const PORTAL_PAIRS: { color: number; a: [number, number]; b: [number, number] }[] = [
  { color: 0x5ab0ff, a: [0.25, 0.25], b: [0.75, 0.75] },
  { color: 0xff9dd6, a: [0.75, 0.25], b: [0.25, 0.75] },
];
