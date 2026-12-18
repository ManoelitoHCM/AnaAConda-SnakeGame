// Idiomas do jogo. Todos os textos ficam em pt-BR.json e en-US.json, com as mesmas chaves.
// O jogo abre no idioma do aparelho (português → pt-BR; qualquer outro → en-US) e a pessoa pode
// trocar no menu; a escolha fica salva no aparelho.
import ptBR from './pt-BR.json';
import enUS from './en-US.json';

export type Strings = typeof ptBR;
export type Lang = 'pt-BR' | 'en-US';

// Se faltar uma chave no inglês, o TypeScript acusa aqui
const en: Strings = enUS;
const STRINGS: Record<Lang, Strings> = { 'pt-BR': ptBR, 'en-US': en };

// Todas as chaves de texto, em ponto: 'menu.start', 'powerUps.double.name'...
type Leaves<T> = {
  [K in keyof T & string]: T[K] extends string ? K : `${K}.${Leaves<T[K]>}`;
}[keyof T & string];
export type TextKey = Leaves<Strings>;

const LANG_KEY = 'anaconda.lang';

/** Idioma pelo aparelho: português vira pt-BR; o resto, inglês. */
export function detectLang(languages: readonly string[]): Lang {
  const first = languages.find(Boolean) ?? '';
  return first.toLowerCase().startsWith('pt') ? 'pt-BR' : 'en-US';
}

function readSaved(): Lang | null {
  try {
    const saved = localStorage.getItem(LANG_KEY);
    return saved === 'pt-BR' || saved === 'en-US' ? saved : null;
  } catch {
    return null;
  }
}

function deviceLanguages(): string[] {
  if (typeof navigator === 'undefined') return [];
  return navigator.languages?.length ? [...navigator.languages] : [navigator.language];
}

let current: Lang = readSaved() ?? detectLang(deviceLanguages());

export function getLang(): Lang {
  return current;
}

export function setLang(lang: Lang): void {
  current = lang;
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    /* sem armazenamento: vale só nesta sessão */
  }
  applyToPage();
}

export function toggleLang(): void {
  setLang(current === 'pt-BR' ? 'en-US' : 'pt-BR');
}

/** Texto da chave no idioma atual, trocando {nome} pelos valores. */
export function t(key: TextKey, params: Record<string, string | number> = {}, lang: Lang = current): string {
  const value = key.split('.').reduce<unknown>((node, part) => (node as Record<string, unknown>)?.[part], STRINGS[lang]);
  if (typeof value !== 'string') return key;
  return value.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match));
}

/**
 * Textos do index.html (capa do site e aviso "gire o celular"): cada elemento com data-i18n="chave"
 * recebe o texto da chave. O HTML vem em português para os buscadores; o resto troca aqui.
 */
export function applyToPage(): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = current;
  document.title = t('cover.title');
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    el.innerHTML = t(el.dataset.i18n as TextKey);
  });
}
