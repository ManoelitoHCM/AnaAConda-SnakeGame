/**
 * Modos de jogo. O escolhido fica salvo no aparelho (ProgressService) e vale para "jogar de novo".
 * (Sem acentos nos textos: na fonte pixel as maiúsculas acentuadas ficam estranhas)
 */
export type GameModeId = 'classic' | 'wrap' | 'portals';

export interface GameMode {
  id: GameModeId;
  name: string; // texto do botão
  description: string; // explicação na tela de modos
}

export const GAME_MODES: GameMode[] = [
  { id: 'classic', name: 'CLASSICO', description: 'BATEU NA CERCA, ACABOU' },
  { id: 'wrap', name: 'SEM CERCA', description: 'SAI DE UM LADO E VOLTA PELO OUTRO' },
  { id: 'portals', name: 'PORTAIS', description: 'ENTRA NUM PORTAL E SAI NO DA MESMA COR' },
];

// Portais: pares da mesma cor. Posição em fração do mapa, longe da cerca e da linha onde a cobra começa.
export const PORTAL_PAIRS: { color: number; a: [number, number]; b: [number, number] }[] = [
  { color: 0x5ab0ff, a: [0.25, 0.25], b: [0.75, 0.75] },
  { color: 0xff9dd6, a: [0.75, 0.25], b: [0.25, 0.75] },
];
