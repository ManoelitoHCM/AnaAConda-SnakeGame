import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
// Config web do Firebase (apiKey, projectId...). Não é segredo: vai para o navegador de qualquer jeito.
import firebaseConfig from "../config/serviceAccountKey.json";

const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app);

export { analytics, auth, db };
