// Regras fora da partida: analógico, idioma, recorde, anúncios e o que fica guardado no aparelho
import { beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { countAd, countGame, EMPTY_COUNTER, isInterstitialDue } from '../src/game/adRules.ts';
import { GAME_MODES } from '../src/game/modes.ts';
import { detectLang } from '../src/i18n/index.ts';
import * as progresso from '../src/services/ProgressService.ts';
import { inStickZone, stickDirection } from '../src/ui/Joystick.ts';
import { makeClickable } from '../src/ui/theme.ts';

const guardado = new Map();
beforeEach(() => {
  guardado.clear();
  globalThis.localStorage = { getItem: (k) => guardado.get(k) ?? null, setItem: (k, v) => guardado.set(k, v) };
});

test('analógico: parado perto do centro; fora dele, vale o eixo que andou mais', () => {
  assert.equal(stickDirection(2, 1, 10), null);
  const direcoes = [[0, -20], [20, 5], [3, 20], [-20, 0]].map(([dx, dy]) => stickDirection(dx, dy, 10));
  assert.deepEqual(direcoes, [0, 1, 2, 3]);
});

test('lado do analógico: 40% da tela, do lado escolhido; o resto é do deslize', () => {
  assert.deepEqual([399, 401].map((x) => inStickZone(x, 1000)), [true, false]);
  progresso.setControlSide('right');
  assert.deepEqual([599, 601].map((x) => inStickZone(x, 1000)), [false, true]);
});

test('texto que é botão: só vale se o toque começou nele, numa área de pelo menos 44 px de altura', () => {
  let toques = 0;
  let area;
  const setInteractive = (config) => (area = config);
  const texto = Object.assign(new EventEmitter(), { width: 100, height: 20, setInteractive });
  makeClickable(texto, () => toques++);
  const manda = (...eventos) => eventos.forEach((evento) => texto.emit(evento));
  manda('pointerup'); // começou fora
  manda('pointerdown', 'pointerout', 'pointerup'); // saiu antes de soltar
  assert.equal(toques, 0);
  manda('pointerdown', 'pointerup', 'pointerup');
  assert.equal(toques, 1);
  const dentro = [-13, -12, 32, 33].map((y) => area.hitAreaCallback(area.hitArea, 50, y));
  assert.deepEqual(dentro, [false, true, true, false]);
});

test('idioma: português para pt-*, inglês para o resto', () => {
  assert.equal(detectLang(['pt-PT', 'en']), 'pt-BR');
  assert.equal(detectLang(['fr', 'pt']), 'en-US');
  assert.equal(detectLang([]), 'en-US');
});

test('recorde novo libera as cobras até a pontuação dele', () => {
  assert.deepEqual(progresso.recordScore(30).map((cobra) => cobra.id), ['coral', 'piton']);
  assert.deepEqual(progresso.recordScore(30), []);
  assert.deepEqual(progresso.recordScore(12), []);
  assert.equal(progresso.getBestScore(), 30);
});

test('intersticial: 3 partidas livres por dia, e depois a cada 3 partidas e 3 minutos', () => {
  const agora = 10_000_000;
  let contagem = EMPTY_COUNTER;
  for (let i = 0; i < 3; i++) contagem = countGame(contagem, 'dia 1');
  assert.equal(isInterstitialDue(contagem, agora), false);
  contagem = countGame(contagem, 'dia 1');
  assert.equal(isInterstitialDue(contagem, agora), true);

  contagem = countAd(contagem, agora);
  for (let i = 0; i < 2; i++) contagem = countGame(contagem, 'dia 1');
  assert.equal(isInterstitialDue(contagem, agora + 180_000), false); // só 2 partidas depois do anúncio
  contagem = countGame(contagem, 'dia 1');
  assert.equal(isInterstitialDue(contagem, agora + 179_999), false);
  assert.equal(isInterstitialDue(contagem, agora + 180_000), true);
  assert.equal(countGame(contagem, 'dia 2').gamesToday, 1);
});

// Por último: com o armazenamento bloqueado, as escolhas ficam só na memória do módulo
test('localStorage bloqueado: as escolhas valem enquanto o jogo está aberto', () => {
  const bloqueado = () => {
    throw new Error('bloqueado');
  };
  globalThis.localStorage = { getItem: bloqueado, setItem: bloqueado };
  progresso.selectMode(GAME_MODES[1]);
  progresso.setMusicOn(false);
  progresso.setControlSide('right');
  progresso.recordScore(30);
  assert.equal(progresso.getSelectedMode().id, 'wrap');
  assert.equal(progresso.isMusicOn(), false);
  assert.equal(progresso.getControlSide(), 'right');
  assert.equal(progresso.getBestScore(), 30);
  // Voltou a gravar: vale o que foi gravado, e não o que estava na memória
  globalThis.localStorage = { getItem: (k) => guardado.get(k) ?? null, setItem: (k, v) => guardado.set(k, v) };
  progresso.setMusicOn(true);
  assert.equal(progresso.isMusicOn(), true);
});
