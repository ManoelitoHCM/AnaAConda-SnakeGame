/**
 * Quando o intersticial pode aparecer (ver AdService): só ao sair do fim de jogo, nunca nas primeiras
 * partidas do dia, e com um intervalo mínimo de partidas e de tempo entre um anúncio e outro.
 */
const FREE_GAMES_PER_DAY = 3;
const GAMES_BETWEEN_ADS = 3;
const MIN_MS_BETWEEN_ADS = 3 * 60 * 1000;

/** Contagem guardada no aparelho para a regra de frequência. */
export interface AdCounter {
  day: string; // AAAA-MM-DD, no horário do aparelho
  gamesToday: number;
  gamesSinceAd: number;
  lastAdAt: number; // hora do último anúncio, em ms (0 = nunca)
}

export const EMPTY_COUNTER: AdCounter = { day: '', gamesToday: 0, gamesSinceAd: 0, lastAdAt: 0 };

/** Conta uma partida terminada; num dia novo, a contagem do dia recomeça. */
export function countGame(counter: AdCounter, today: string): AdCounter {
  const gamesToday = counter.day === today ? counter.gamesToday + 1 : 1;
  return { ...counter, day: today, gamesToday, gamesSinceAd: counter.gamesSinceAd + 1 };
}

/** Um anúncio acabou de aparecer: a espera de partidas e de tempo recomeça. */
export function countAd(counter: AdCounter, now: number): AdCounter {
  return { ...counter, gamesSinceAd: 0, lastAdAt: now };
}

/** Se o intersticial pode aparecer agora. */
export function isInterstitialDue(counter: AdCounter, now: number): boolean {
  return (
    counter.gamesToday > FREE_GAMES_PER_DAY &&
    counter.gamesSinceAd >= GAMES_BETWEEN_ADS &&
    now - counter.lastAdAt >= MIN_MS_BETWEEN_ADS
  );
}
