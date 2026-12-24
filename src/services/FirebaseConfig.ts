import { initializeApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import {
  browserLocalPersistence, browserSessionPersistence, indexedDBLocalPersistence, initializeAuth,
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore/lite';
// Config web do Firebase (apiKey, projectId...). Não é segredo: vai para o navegador de qualquer jeito.
import firebaseConfig from '../config/serviceAccountKey.json';
import { isNativeApp } from '../native/app';

const app = initializeApp(firebaseConfig);

// Analytics só no site. No app Android, o jogo não coleta dados de uso: na "Segurança dos dados" da
// Play entram só o placar e os anúncios (PLAY_STORE.md).
// Quem bloqueia os cookies fica fora das estatísticas (isSupported), como diz a política de privacidade.
if (!isNativeApp) void isSupported().then((supported) => supported && getAnalytics(app));

// Só login anônimo. O getAuth() traria junto o login por popup, que no celular carrega um script e um
// iframe do Google ao abrir o jogo. A lista é a mesma dele: quem já tem recorde continua com o mesmo uid.
export const auth = initializeAuth(app, {
  persistence: [indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence],
});
export const db = getFirestore(app);
