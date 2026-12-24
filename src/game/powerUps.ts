/**
 * Frutas especiais. Uma nova pede: a linha aqui e o id em EffectId, o efeito no PowerUpManager, o
 * desenho na folha fruits.png, os textos em src/i18n (powerUps.<id>: nome e explicação no guia, e o
 * texto que aparece ao pegar) e a linha na capa (cover.fruits e index.html).
 */
export type EffectId = 'slow' | 'double' | 'ghost' | 'shrink' | 'fast' | 'reverse';

export interface PowerUp {
  id: EffectId;
  frame: number; // posição na folha fruits.png
  unlockAt: number; // pontos a partir dos quais pode aparecer
  weight: number; // chance relativa de ser sorteada
  duration: number; // ms; 0 = efeito instantâneo
  trap: boolean; // armadilha (efeito ruim)
  tint: number | null; // cor da cobra enquanto o efeito dura
}

// Na ordem em que aparecem (é a ordem do guia).
// Começo: a carambola (pontos em dobro) é a única e a mais sorteada. O mirtilo (lentidão) só entra
// quando a cobra já está rápida (a velocidade máxima chega com 100 maçãs) e aí é o mais sorteado.
export const POWER_UPS: PowerUp[] = [
  { id: 'double', frame: 1, unlockAt: 0, weight: 4, duration: 8000, trap: false, tint: 0xffe27a },
  { id: 'fast', frame: 4, unlockAt: 8, weight: 3, duration: 5000, trap: true, tint: 0xff8a6a },
  { id: 'shrink', frame: 3, unlockAt: 18, weight: 2, duration: 0, trap: false, tint: null },
  { id: 'ghost', frame: 2, unlockAt: 25, weight: 1, duration: 5000, trap: false, tint: 0xd9b8ff },
  { id: 'reverse', frame: 5, unlockAt: 30, weight: 2, duration: 4000, trap: true, tint: 0xa0a060 },
  { id: 'slow', frame: 0, unlockAt: 45, weight: 4, duration: 6000, trap: false, tint: 0x8fb4ff },
];

// Frutas especiais: uma por vez, a cada 12–20 s, ficando 6 s no mapa.
// No começo da partida vêm mais seguidas (a cada 6–10 s) até a pontuação chegar a EARLY_SCORE.
export const SPAWN_MIN_MS = 12000;
export const SPAWN_MAX_MS = 20000;
export const EARLY_SPAWN_MIN_MS = 6000;
export const EARLY_SPAWN_MAX_MS = 10000;
export const EARLY_SCORE = 15;
export const LIFETIME_MS = 6000;

export const SPEED = { slow: 0.6, fast: 1.5 };
export const SCORE_MULTIPLIER = { double: 2, fast: 1.5 };
export const SHRINK_AMOUNT = 3;
