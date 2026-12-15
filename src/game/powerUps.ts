/**
 * Frutas especiais. Para criar uma nova, basta adicionar uma linha aqui
 * (e o desenho dela na folha fruits.png).
 */
export type EffectId = 'slow' | 'double' | 'ghost' | 'shrink' | 'fast' | 'reverse';

export interface PowerUp {
  id: EffectId;
  name: string; // nome no guia
  description: string; // explicação no guia
  label: string; // texto que aparece ao pegar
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
  { id: 'double', name: 'CARAMBOLA', description: 'PONTOS EM DOBRO POR 8S', label: 'PONTOS x2!', frame: 1, unlockAt: 0, weight: 4, duration: 8000, trap: false, tint: 0xffe27a },
  { id: 'fast', name: 'PIMENTA', description: 'VELOZ, MAS PONTOS x1,5 POR 5S', label: 'PIMENTA! PONTOS x1,5', frame: 4, unlockAt: 8, weight: 3, duration: 5000, trap: true, tint: 0xff8a6a },
  { id: 'shrink', name: 'KIWI', description: 'ENCOLHE 3 PARTES DA COBRA', label: 'ENCOLHEU!', frame: 3, unlockAt: 18, weight: 2, duration: 0, trap: false, tint: null },
  { id: 'ghost', name: 'UVA', description: 'ATRAVESSA O CORPO POR 5S', label: 'FANTASMA!', frame: 2, unlockAt: 25, weight: 1, duration: 5000, trap: false, tint: 0xd9b8ff },
  { id: 'reverse', name: 'FRUTA PODRE', description: 'CONTROLES INVERTIDOS POR 4S', label: 'CONTROLES INVERTIDOS!', frame: 5, unlockAt: 30, weight: 2, duration: 4000, trap: true, tint: 0xa0a060 },
  { id: 'slow', name: 'MIRTILO', description: 'COBRA MAIS LENTA POR 6S', label: 'DEVAGAR!', frame: 0, unlockAt: 45, weight: 4, duration: 6000, trap: false, tint: 0x8fb4ff },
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
