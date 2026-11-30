import { auth, db } from './FirebaseConfig';
import { signInAnonymously, User } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, setDoc, query, orderBy, limit, serverTimestamp } from 'firebase/firestore';

// Mesma regra usada no firestore.rules
export const PLAYER_NAME_PATTERN = /^[a-zA-Z0-9-]{1,20}$/;

export type SaveResult = 'saved' | 'not-a-record';

class ScoreService {
    // Login anônimo: cada navegador ganha um uid fixo, e o recorde fica em scores/{uid}.
    // As regras do Firestore só deixam o dono do uid escrever no próprio documento.
    private async getUser(): Promise<User> {
        await auth.authStateReady(); // espera restaurar a sessão salva, senão criaria um uid novo a cada visita
        return auth.currentUser ?? (await signInAnonymously(auth)).user;
    }

    async saveScore(playerName: string, score: number): Promise<SaveResult> {
        if (!PLAYER_NAME_PATTERN.test(playerName)) {
            throw new Error('O nome deve ter até 20 caracteres: letras, números ou hífen.');
        }

        const user = await this.getUser();
        const ref = doc(db, 'scores', user.uid);

        // As regras recusam atualização com pontuação menor ou igual; checar antes evita o erro
        const current = await getDoc(ref);
        if (current.exists() && current.data().score >= score) {
            return 'not-a-record';
        }

        await setDoc(ref, {
            name: playerName,
            score,
            timestamp: serverTimestamp(),
        });
        return 'saved';
    }

    async getScores(): Promise<{ name: string, score: number }[]> {
        try {
            const scoresQuery = query(collection(db, 'scores'), orderBy('score', 'desc'), limit(10));
            const querySnapshot = await getDocs(scoresQuery);
            return querySnapshot.docs.map((d) => ({
                name: d.data().name,
                score: d.data().score,
            }));
        } catch (e) {
            console.error("Erro ao buscar os scores: ", e);
            return [];
        }
    }
}

export default ScoreService;
