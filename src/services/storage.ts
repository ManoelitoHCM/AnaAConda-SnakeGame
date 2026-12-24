// O que o jogo guarda no aparelho (localStorage). Chave nova: citar também em public/privacidade.html e
// public/privacy.html, que listam todas.
type StorageKey =
  | 'anaconda.best'
  | 'anaconda.skin'
  | 'anaconda.mode'
  | 'anaconda.music'
  | 'anaconda.controlSide'
  | 'anaconda.lang'
  | 'anaconda.ads';

// O navegador pode bloquear o localStorage (modo anônimo, cookies recusados). O que não deu para gravar
// fica aqui e vale até fechar o jogo.
const session = new Map<StorageKey, string>();

export function read(key: StorageKey): string | null {
  const kept = session.get(key);
  if (kept !== undefined) return kept;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function write(key: StorageKey, value: string): void {
  try {
    localStorage.setItem(key, value);
    session.delete(key);
  } catch {
    session.set(key, value);
  }
}
