// Anúncios do app Android (AdMob). No site não há anúncios: fora do app, nada daqui roda.
// Regra (MONETIZACAO.md): um intersticial só ao sair do fim de jogo, nunca durante a partida,
// nunca nas 3 primeiras partidas do dia e no máximo a cada 3 partidas e 3 minutos.
import {
  AdMob,
  AdmobConsentStatus,
  InterstitialAdPluginEvents,
  MaxAdContentRating,
} from '@capacitor-community/admob';
import admob from '../config/admob.json';
import { isNativeApp } from '../native/app';

// ID de teste público da Google: mostra anúncio de teste, sem risco de clique inválido.
// Só o build de release (npm run android:release) usa o ID do jogo, de src/config/admob.json.
const TEST_INTERSTITIAL_ID = 'ca-app-pub-3940256099942544/1033173712';
const interstitialId = process.env.ADS_ENV === 'release' ? admob.interstitial : TEST_INTERSTITIAL_ID;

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
    if (canRequestAds) void loadInterstitial();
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

/** Partida terminada (GameScene): conta para a regra e garante um anúncio carregado. */
export function recordGameOver(): void {
  if (!isNativeApp) return;
  writeCounter(countGame(readCounter(), today()));
  if (canRequestAds && !interstitialReady) void loadInterstitial();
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
