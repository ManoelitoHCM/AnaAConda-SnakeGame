// Anúncios do app Android (AdMob). No site não há anúncios: fora do app, nada daqui roda.
// Duas regras:
// - Vídeo premiado, só se a pessoa quiser: ao bater, "ver um vídeo e continuar", uma vez por partida
//   e a partir de MIN_SCORE_TO_CONTINUE pontos.
// - Intersticial só ao sair do fim de jogo, nunca durante a partida, nunca nas 3 primeiras partidas do
//   dia e no máximo a cada 3 partidas e 3 minutos. Quem acabou de ver o vídeo premiado conta como
//   quem viu um anúncio: o intersticial espera as próximas 3 partidas e 3 minutos.
import {
  AdMob,
  AdmobConsentStatus,
  InterstitialAdPluginEvents,
  MaxAdContentRating,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';
import admob from '../config/admob.json';
import { isNativeApp } from '../native/app';

// IDs de teste públicos da Google: mostram anúncio de teste, sem risco de clique inválido.
// Só o build de release (npm run android:release) usa os IDs do jogo, de src/config/admob.json:
// é lá que se trocam os blocos de anúncio reais.
const TEST_INTERSTITIAL_ID = 'ca-app-pub-3940256099942544/1033173712';
const TEST_REWARDED_ID = 'ca-app-pub-3940256099942544/5224354917';
const isRelease = process.env.ADS_ENV === 'release';
const interstitialId = isRelease ? admob.interstitial : TEST_INTERSTITIAL_ID;
const rewardedId = isRelease ? admob.rewarded : TEST_REWARDED_ID;

// Fora do app, só em desenvolvimento (npm run dev): o "continuar" aparece com um vídeo de mentira,
// para testar a tela e a volta da cobra no navegador. O site publicado nunca mostra.
const fakeRewardedInBrowser = !isNativeApp && process.env.NODE_ENV !== 'production';

export const MIN_SCORE_TO_CONTINUE = 5;

const STORAGE_KEY = 'anaconda.ads';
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

const EMPTY_COUNTER: AdCounter = { day: '', gamesToday: 0, gamesSinceAd: 0, lastAdAt: 0 };

/** Conta uma partida terminada; num dia novo, a contagem do dia recomeça. */
export function countGame(counter: AdCounter, today: string): AdCounter {
  const gamesToday = counter.day === today ? counter.gamesToday + 1 : 1;
  return { ...counter, day: today, gamesToday, gamesSinceAd: counter.gamesSinceAd + 1 };
}

/** Se o intersticial pode aparecer agora, pela regra de frequência. */
export function isInterstitialDue(counter: AdCounter, now: number): boolean {
  return (
    counter.gamesToday > FREE_GAMES_PER_DAY &&
    counter.gamesSinceAd >= GAMES_BETWEEN_ADS &&
    now - counter.lastAdAt >= MIN_MS_BETWEEN_ADS
  );
}

function today(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function readCounter(): AdCounter {
  try {
    return { ...EMPTY_COUNTER, ...JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') };
  } catch {
    return { ...EMPTY_COUNTER };
  }
}

function writeCounter(counter: AdCounter): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(counter));
  } catch {
    // Sem localStorage, a regra recomeça a cada abertura: o jogo segue normal
  }
}

let canRequestAds = false; // consentimento resolvido: pode pedir anúncio
let interstitialReady = false; // há um intersticial carregado
let rewardedReady = false; // há um vídeo premiado carregado
let privacyOptionsRequired = false; // a lei do lugar exige o botão para rever o consentimento

/**
 * Liga o AdMob ao abrir o app. A janela de consentimento da Google só aparece onde a lei exige
 * (Europa, alguns estados dos EUA). Não segura o jogo: roda enquanto a pessoa vê a capa.
 */
export async function startAds(): Promise<void> {
  if (!isNativeApp) return;
  try {
    await AdMob.initialize({ maxAdContentRating: MaxAdContentRating.Teen });
    let consent = await AdMob.requestConsentInfo();
    if (consent.status === AdmobConsentStatus.REQUIRED && consent.isConsentFormAvailable) {
      consent = await AdMob.showConsentForm();
    }
    // O plugin não exporta o enum PrivacyOptionsRequirementStatus: compara pelo texto dele
    privacyOptionsRequired = String(consent.privacyOptionsRequirementStatus) === 'REQUIRED';
    canRequestAds = consent.canRequestAds;
    if (canRequestAds) {
      void loadInterstitial();
      void loadRewarded();
    }
  } catch (error) {
    console.warn('Anúncios indisponíveis:', error);
  }
}

async function loadInterstitial(): Promise<void> {
  try {
    await AdMob.prepareInterstitial({ adId: interstitialId });
    interstitialReady = true;
  } catch {
    interstitialReady = false; // sem internet ou sem anúncio: tenta de novo na próxima partida
  }
}

async function loadRewarded(): Promise<void> {
  try {
    await AdMob.prepareRewardVideoAd({ adId: rewardedId });
    rewardedReady = true;
  } catch {
    rewardedReady = false; // sem internet ou sem anúncio: a partida acaba sem a opção de continuar
  }
}

/** Se a partida que acabou de bater pode oferecer "ver um vídeo e continuar". */
export function canOfferContinue(score: number): boolean {
  if (score < MIN_SCORE_TO_CONTINUE) return false;
  if (fakeRewardedInBrowser) return true;
  return isNativeApp && canRequestAds && rewardedReady;
}

/**
 * Mostra o vídeo premiado e diz se a pessoa ganhou o prêmio (viu até o fim).
 * Fechou antes, o vídeo não abriu ou não há vídeo: false, e a partida acaba.
 */
export async function showRewardedContinue(): Promise<boolean> {
  if (fakeRewardedInBrowser) {
    await new Promise((resolve) => setTimeout(resolve, 800));
    return true;
  }
  if (!isNativeApp || !canRequestAds || !rewardedReady) return false;

  rewardedReady = false;
  let earned = false;
  let closed!: () => void;
  const adClosed = new Promise<void>((resolve) => (closed = resolve));
  const handles = await Promise.all([
    AdMob.addListener(RewardAdPluginEvents.Showed, () => {
      const counter = readCounter();
      writeCounter({ ...counter, gamesSinceAd: 0, lastAdAt: Date.now() });
    }),
    AdMob.addListener(RewardAdPluginEvents.Rewarded, () => (earned = true)),
    AdMob.addListener(RewardAdPluginEvents.Dismissed, () => closed()),
    AdMob.addListener(RewardAdPluginEvents.FailedToShow, () => closed()),
  ]);
  try {
    // A promessa do plugin resolve quando a pessoa ganha o prêmio (o vídeo ainda está na tela) e é
    // rejeitada se ela fechar antes ou se o vídeo não abrir. O jogo só volta quando o vídeo fecha.
    AdMob.showRewardVideoAd()
      .then(() => (earned = true))
      .catch(() => closed());
    await adClosed;
  } finally {
    handles.forEach((handle) => void handle.remove());
    void loadRewarded();
  }
  return earned;
}

/** Partida terminada (GameScene): conta para a regra e garante um anúncio carregado. */
export function recordGameOver(): void {
  if (!isNativeApp) return;
  writeCounter(countGame(readCounter(), today()));
  if (canRequestAds && !interstitialReady) void loadInterstitial();
  if (canRequestAds && !rewardedReady) void loadRewarded();
}

/**
 * Ao sair do fim de jogo: mostra o intersticial se a regra deixar e espera ele fechar.
 * Sem anúncio carregado ou fora da regra, volta na hora.
 */
export async function showInterstitialIfDue(): Promise<void> {
  if (!isNativeApp || !canRequestAds || !interstitialReady) return;
  const counter = readCounter();
  if (!isInterstitialDue(counter, Date.now())) return;

  interstitialReady = false;
  let closed!: () => void;
  const adClosed = new Promise<void>((resolve) => (closed = resolve));
  const handles = await Promise.all([
    AdMob.addListener(InterstitialAdPluginEvents.Showed, () =>
      writeCounter({ ...counter, gamesSinceAd: 0, lastAdAt: Date.now() }),
    ),
    AdMob.addListener(InterstitialAdPluginEvents.Dismissed, () => closed()),
    AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, () => closed()),
  ]);
  try {
    await AdMob.showInterstitial();
    await adClosed;
  } catch {
    // O anúncio não abriu: o jogo segue sem ele
  } finally {
    handles.forEach((handle) => void handle.remove());
    void loadInterstitial();
  }
}

/** Se a tela de créditos deve mostrar o botão para rever o consentimento dos anúncios. */
export function needsAdPrivacyOptions(): boolean {
  return privacyOptionsRequired;
}

/** Abre a janela da Google para a pessoa rever o consentimento dos anúncios. */
export function showAdPrivacyOptions(): void {
  AdMob.showPrivacyOptionsForm().catch((error) => console.warn('Não abriu a privacidade dos anúncios:', error));
}
