// O que está escrito em mais de um lugar tem que bater: os números das regras nos textos, a capa do
// index.html (em português, para os buscadores) e o formato do nome no jogo e no Firestore
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { POWER_UPS } from '../src/game/powerUps.ts';
import { SKINS } from '../src/game/skins.ts';

const ler = (caminho) => readFileSync(new URL(`../${caminho}`, import.meta.url), 'utf8');
const idiomas = { 'pt-BR': JSON.parse(ler('src/i18n/pt-BR.json')), 'en-US': JSON.parse(ler('src/i18n/en-US.json')) };
const numeros = (texto) => (texto.match(/\d+([.,]\d+)?/g) ?? []).map((n) => Number(n.replace(',', '.')));

for (const [idioma, textos] of Object.entries(idiomas)) {
  test(`${idioma}: a capa e o guia dizem os pontos e os segundos de cada fruta`, () => {
    const capa = textos.cover.fruits.split('</li>'); // na mesma ordem de POWER_UPS
    POWER_UPS.forEach(({ id, unlockAt, duration }, i) => {
      const segundos = duration / 1000;
      if (unlockAt) assert.ok(numeros(capa[i]).includes(unlockAt), `cover.fruits: ${id} aparece com ${unlockAt} pontos`);
      if (!segundos) return;
      assert.ok(numeros(capa[i]).includes(segundos), `cover.fruits: ${id} dura ${segundos} s`);
      assert.ok(numeros(textos.powerUps[id].description).includes(segundos), `powerUps.${id}: dura ${segundos} s`);
    });
  });

  test(`${idioma}: a capa diz os recordes que liberam as cobras`, () => {
    assert.deepEqual(numeros(textos.cover.skins), SKINS.map((cobra) => cobra.unlockScore).filter(Boolean));
  });
}

test('a capa do index.html é a mesma do pt-BR.json', () => {
  const limpo = (html) => html.replace(/\s+/g, ' ').replace(/> </g, '><').trim();
  const trechos = [...ler('index.html').matchAll(/<(\w+)[^>]*data-i18n="cover\.(\w+)"[^>]*>(.*?)<\/\1>/gs)];
  assert.ok(trechos.length > 5);
  for (const [, , chave, html] of trechos) assert.equal(limpo(html), idiomas['pt-BR'].cover[chave], `cover.${chave}`);
});

test('o jogo e o firestore.rules aceitam os mesmos nomes', () => {
  const noJogo = ler('src/services/ScoreService.ts').match(/PLAYER_NAME_PATTERN = \/(.+)\/;/)[1];
  const nasRegras = ler('firestore.rules').match(/d\.name\.matches\('(.+)'\)/)[1];
  assert.equal(noJogo, nasRegras);
});
