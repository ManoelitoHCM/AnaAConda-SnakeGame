import { FirebaseApp } from 'firebase/app';
import { CustomProvider, initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import { FirebaseAppCheck } from '@capacitor-firebase/app-check';
import { isNativeApp } from '../native/app';

/**
 * Firebase App Check: cada pedido ao Firestore leva um atestado de que veio do site (reCAPTCHA v3)
 * ou do app instalado pela Play Store (Play Integrity). Com a exigência ligada no console do
 * Firebase, o placar recusa gravações de qualquer outro lugar (scripts, outro site, APK alterado).
 *
 * Enquanto a exigência estiver desligada, nada muda para quem joga: sem atestado o pedido passa igual.
 * Por isso aqui nenhum erro trava o jogo, só aparece no console. Passo a passo em APP_CHECK.md.
 */
export function setupAppCheck(app: FirebaseApp): void {
  try {
    if (isNativeApp) {
      setupAndroid(app);
    } else {
      setupWeb(app);
    }
  } catch (e) {
    console.warn('App Check não foi ligado.', e);
  }
}

// Site: reCAPTCHA v3. A chave do site vem da variável RECAPTCHA_SITE_KEY no build (webpack.config.js).
function setupWeb(app: FirebaseApp): void {
  const siteKey = process.env.RECAPTCHA_SITE_KEY;
  if (!siteKey) {
    console.warn('App Check desligado: build sem RECAPTCHA_SITE_KEY.');
    return;
  }
  // npm run dev: o navegador não passa no reCAPTCHA em localhost. O SDK mostra no console um token de
  // depuração, que se cadastra no console do Firebase (App Check > Apps > Gerenciar tokens de depuração).
  if (process.env.NODE_ENV !== 'production') {
    (self as any).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
  }
  initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider(siteKey),
    isTokenAutoRefreshEnabled: true,
  });
}

// App Android: o WebView não serve para o reCAPTCHA. O plugin pede o atestado ao Play Integrity no
// Android (SDK nativo do Firebase, que lê o android/app/google-services.json) e o repassa ao SDK web.
function setupAndroid(app: FirebaseApp): void {
  const ready = FirebaseAppCheck.initialize({ isTokenAutoRefreshEnabled: true });
  ready.catch((e) => console.warn('App Check nativo não iniciou (falta o google-services.json?).', e));

  initializeAppCheck(app, {
    provider: new CustomProvider({
      getToken: async () => {
        await ready;
        const { token, expireTimeMillis } = await FirebaseAppCheck.getToken({ forceRefresh: false });
        // Sem a validade, o SDK web pede um token novo daqui a 1 hora
        return { token, expireTimeMillis: expireTimeMillis ?? Date.now() + 60 * 60 * 1000 };
      },
    }),
    isTokenAutoRefreshEnabled: true,
  });
}
