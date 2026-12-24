// Confere os arquivos de idioma (npm test):
// - pt-BR.json e en-US.json têm as mesmas chaves e os mesmos {campos} em cada texto;
// - toda chave usada no código com t('...') existe;
// - os modos, as cobras e as frutas têm nome nos dois idiomas.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const langs = { 'pt-BR': JSON.parse(read('src/i18n/pt-BR.json')), 'en-US': JSON.parse(read('src/i18n/en-US.json')) };

const problems = [];

function flatten(node, prefix = '', out = {}) {
  for (const [key, value] of Object.entries(node)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === 'string') out[path] = value;
    else flatten(value, path, out);
  }
  return out;
}

const flat = Object.fromEntries(Object.entries(langs).map(([lang, strings]) => [lang, flatten(strings)]));
const fields = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

for (const [lang, strings] of Object.entries(flat)) {
  for (const [otherLang, other] of Object.entries(flat)) {
    if (lang === otherLang) continue;
    for (const key of Object.keys(strings)) {
      if (!(key in other)) problems.push(`${otherLang}: falta a chave ${key}`);
      else if (fields(strings[key]) !== fields(other[key])) problems.push(`${key}: campos diferentes entre ${lang} e ${otherLang}`);
    }
  }
  for (const [key, text] of Object.entries(strings)) {
    if (!text.trim()) problems.push(`${lang}: ${key} está vazia`);
  }
}

// Chaves usadas no código
function sourceFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? sourceFiles(path) : path.endsWith('.ts') ? [path] : [];
  });
}
const ids = (path, pattern) => [...read(path).matchAll(pattern)].map((m) => m[1]);
const dynamic = {
  modes: ids('src/game/modes.ts', /\{ id: '(\w+)'/g),
  skins: ids('src/game/skins.ts', /\{ id: '(\w+)'/g),
  powerUps: ids('src/game/powerUps.ts', /\{ id: '(\w+)'/g),
};
for (const file of sourceFiles(join(root, 'src'))) {
  const code = readFileSync(file, 'utf8');
  for (const [, key] of code.matchAll(/\bt\(\s*'([\w.]+)'/g)) {
    if (!(key in flat['pt-BR'])) problems.push(`${file.slice(root.length)}: chave ${key} não existe`);
  }
  for (const [, group, rest] of code.matchAll(/\bt\(\s*`(\w+)\.\$\{[^}]+\}([\w.]*)`/g)) {
    for (const id of dynamic[group] ?? []) {
      const key = `${group}.${id}${rest}`;
      if (!(key in flat['pt-BR'])) problems.push(`${file.slice(root.length)}: chave ${key} não existe`);
    }
  }
  // Chaves escolhidas antes de chamar o t(), como t(isTouch() ? 'common.backTouch' : 'common.back')
  for (const [, key] of code.matchAll(/'((?:\w+)\.[\w.]+)'/g)) {
    if (key.split('.')[0] in langs['pt-BR'] && !(key in flat['pt-BR'])) {
      problems.push(`${file.slice(root.length)}: chave ${key} não existe`);
    }
  }
}

if (problems.length > 0) {
  console.error(problems.map((p) => `- ${p}`).join('\n'));
  process.exit(1);
}
console.log(`Idiomas ok: ${Object.keys(flat['pt-BR']).length} textos em ${Object.keys(langs).join(' e ')}.`);
