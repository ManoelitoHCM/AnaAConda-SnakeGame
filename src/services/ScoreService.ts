import { auth, db } from './FirebaseConfig';
import { signInAnonymously, type User, type UserCredential } from 'firebase/auth';
// A versão "lite" basta: grava e lê uma vez, sem escuta em tempo real nem cache. É bem menor e dá erro
// sem internet (a completa devolve a lista vazia e deixa a gravação esperando para sempre).
import { collection, doc, getDoc, getDocs, setDoc, query, orderBy, limit, serverTimestamp } from 'firebase/firestore/lite';

// Mesma regra usada no firestore.rules
export const PLAYER_NAME_PATTERN = /^[a-zA-Z0-9-]{1,20}$/;

export type SaveResult = 'saved' | 'not-a-record';

export interface ScoreEntry {
  name: string;
  score: number;
}

// Com sinal mas sem resposta (elevador, Wi-Fi sem internet), o navegador espera minutos antes de desistir
const TIMEOUT_MS = 15000;

function withTimeout<T>(request: Promise<T>): Promise<T> {
  const timeout = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error('O placar não respondeu.')), TIMEOUT_MS);
  });
  return Promise.race([request, timeout]);
}

// Um login por vez: tentar de novo com o primeiro ainda no ar criaria dois uids, ou seja, duas linhas no placar
let login: Promise<UserCredential> | null = null;

export default class ScoreService {
  // Login anônimo: cada navegador ganha um uid fixo, e o recorde fica em scores/{uid}.
  // As regras do Firestore só deixam o dono do uid escrever no próprio documento.
  private async getUser(): Promise<User> {
    // Espera restaurar a sessão salva, senão criaria um uid novo a cada visita
    await withTimeout(auth.authStateReady());
    if (auth.currentUser) return auth.currentUser;
    login ??= signInAnonymously(auth).finally(() => (login = null));
    return (await withTimeout(login)).user;
  }

  /** Grava o recorde do aparelho. Dá erro sem internet. */
  async saveScore(playerName: string, score: number): Promise<SaveResult> {
    if (!PLAYER_NAME_PATTERN.test(playerName)) {
      throw new Error('O nome deve ter até 20 caracteres: letras, números ou hífen.');
    }

    const user = await this.getUser();
    const ref = doc(db, 'scores', user.uid);

    // As regras recusam atualização com pontuação menor ou igual; checar antes evita o erro
    const current = (await withTimeout(getDoc(ref))).data();
    // Igual ao de agora: a tentativa anterior gravou, e só a resposta se perdeu no caminho
    if (current?.score === score && current.name === playerName) return 'saved';
    if (current && current.score >= score) return 'not-a-record';

    await withTimeout(setDoc(ref, { name: playerName, score, timestamp: serverTimestamp() }));
    return 'saved';
  }

  /** Os 10 maiores recordes. Dá erro sem internet: quem chama diferencia de placar vazio. */
  async getScores(): Promise<ScoreEntry[]> {
    const top10 = query(collection(db, 'scores'), orderBy('score', 'desc'), limit(10));
    const snapshot = await withTimeout(getDocs(top10));
    return snapshot.docs.map((d) => ({ name: d.data().name, score: d.data().score }));
  }
}
