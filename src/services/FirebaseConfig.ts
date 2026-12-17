import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
// Config web do Firebase (apiKey, projectId...). Não é segredo: vai para o navegador de qualquer jeito.
import firebaseConfig from "../config/serviceAccountKey.json";
import { isNativeApp } from "../native/app";
import { setupAppCheck } from "./AppCheck";

const app = initializeApp(firebaseConfig);
// App Check antes de qualquer acesso ao Firestore: as gravações passam a levar o atestado do site ou do app
setupAppCheck(app);
// Analytics só no site. No app Android, o jogo não coleta dados de uso: na Play, a "Segurança dos
// dados" fica só com o id anônimo do login e o apelido do placar.
const analytics = isNativeApp ? null : getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app);

export { analytics, auth, db };
