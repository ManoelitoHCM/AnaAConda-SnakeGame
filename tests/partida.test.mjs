// A cobra, o mapa e os controles: andar, virar, crescer, bater, atravessar e voltar depois do "continuar"
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import Snake from '../src/entities/SnakeController.ts';
import GameMap from '../src/entities/MapController.ts';
import MovementController from '../src/entities/MovementController.ts';

const [CIMA, DIREITA, BAIXO, ESQUERDA] = [0, 1, 2, 3];
const LARGURA = 30;
const ALTURA = 20;

const novaCobra = () => new Snake(null, 10, 10, DIREITA, 0.01, 4, '', 32, 32);
const casas = (cobra) => cobra.getSegments().map(({ x, y }) => [x, y]);

// O mapa de verdade com um Phaser de mentira, só com o que ele usa para se montar
function novoMapa(modo) {
  globalThis.Phaser = { Math: { Clamp: (v, min, max) => Math.min(max, Math.max(min, v)) } };
  const circulo = { setStrokeStyle: () => circulo };
  const cena = {
    make: { tilemap: () => ({ width: LARGURA, height: ALTURA, addTilesetImage: () => ({}), createLayer: () => ({}) }) },
    add: { circle: () => circulo },
    tweens: { add() {} },
  };
  return new GameMap(cena, '', '', '', modo);
}

// Os controles de verdade com teclado e toque de mentira.
// O código de cada seta é a direção dela, e o da letra (W, D, S, A) é a direção + 4.
function novosControles() {
  globalThis.window = { matchMedia: () => ({ matches: false }) }; // sem analógico: a tela toda aceita o deslize
  globalThis.Phaser = {
    Input: { Keyboard: { KeyCodes: { UP: 0, RIGHT: 1, DOWN: 2, LEFT: 3, W: 4, D: 5, S: 6, A: 7 } } },
    Scenes: { Events: { PAUSE: 'pause', SHUTDOWN: 'shutdown' } },
  };
  const teclas = [];
  const addKey = (codigo) => (teclas[codigo] = Object.assign(new EventEmitter(), { isDown: false }));
  const cena = { input: Object.assign(new EventEmitter(), { keyboard: { addKey } }), events: new EventEmitter() };
  const cobra = novaCobra();
  const controles = new MovementController(cena, cobra);
  let hora = 0;
  return {
    cena,
    controles,
    aperta: (direcao) => Object.assign(teclas[direcao], { isDown: true, timeDown: ++hora }).emit('down'),
    solta: (direcao) => (teclas[direcao].isDown = false),
    // Um passo como no update() da partida; devolve para onde a cobra andou
    passo() {
      controles.updateDirection();
      cobra.move();
      return cobra.getSegments()[0].dir;
    },
  };
}

test('anda uma casa e o corpo segue a cabeça', () => {
  const cobra = novaCobra();
  cobra.move();
  assert.deepEqual(casas(cobra), [[11, 10], [10, 10], [9, 10], [8, 10]]);
});

test('não volta sobre si mesma', () => {
  const cobra = novaCobra();
  cobra.setDirection(ESQUERDA);
  cobra.move();
  assert.equal(cobra.direction, DIREITA);
});

test('retorno rápido: a segunda curva do mesmo passo vale no passo seguinte', () => {
  const cobra = novaCobra();
  cobra.setDirection(CIMA);
  cobra.setDirection(ESQUERDA);
  cobra.move();
  cobra.move();
  assert.deepEqual(casas(cobra).slice(0, 3), [[9, 9], [10, 9], [10, 10]]);
});

test('uma curva nova cancela a que estava esperando', () => {
  const cobra = novaCobra();
  cobra.setDirection(CIMA);
  cobra.setDirection(ESQUERDA);
  cobra.setDirection(BAIXO);
  cobra.move();
  assert.equal(cobra.direction, BAIXO);
});

test('teclas: a segurada não apaga o toque curto dado noutra', () => {
  const { aperta, solta, passo } = novosControles();
  aperta(DIREITA);
  aperta(CIMA);
  solta(CIMA);
  assert.deepEqual([passo(), passo()], [CIMA, DIREITA]);
});

test('teclas: com duas seguradas vale a mais nova, também no retorno rápido', () => {
  const { aperta, solta, passo, controles } = novosControles();
  aperta(CIMA + 4); // a letra W
  aperta(ESQUERDA);
  assert.deepEqual([passo(), passo(), passo()], [CIMA, ESQUERDA, ESQUERDA]);
  solta(ESQUERDA);
  assert.equal(passo(), CIMA);
  controles.reversed = true; // controles invertidos
  aperta(DIREITA);
  assert.equal(passo(), ESQUERDA);
});

test('deslize: vira a cada 24 px sem soltar o dedo, e recomeça de onde ele estiver depois do PAUSE', () => {
  const { cena, passo } = novosControles();
  const dedo = { id: 1, isDown: true, buttons: 1, x: 100, y: 100 };
  const anda = (x, y) => {
    cena.input.emit('pointermove', Object.assign(dedo, { x, y }));
    return passo();
  };
  cena.input.emit('pointerdown', dedo);
  assert.deepEqual([anda(100, 80), anda(100, 70), anda(70, 70)], [DIREITA, CIMA, ESQUERDA]);
  cena.events.emit('pause');
  assert.deepEqual([anda(70, 200), anda(70, 230)], [ESQUERDA, BAIXO]);
  dedo.buttons = 0; // o mouse soltou fora da janela: o Phaser não vê, e o isDown continua ligado
  assert.equal(anda(200, 230), BAIXO);
});

test('cresce uma parte por maçã e encolhe até 3', () => {
  const cobra = novaCobra();
  cobra.grow();
  cobra.move();
  assert.equal(cobra.getSegments().length, 5);
  cobra.shrink(3);
  assert.equal(cobra.getSegments().length, 3);
});

test('a cauda libera a casa dela no mesmo passo, menos quando a cobra cresce', () => {
  const cobra = novaCobra();
  for (const direcao of [DIREITA, BAIXO, ESQUERDA]) {
    cobra.setDirection(direcao);
    cobra.move();
  }
  cobra.setDirection(CIMA);
  const { x, y } = cobra.nextPosition();
  assert.equal(cobra.checkSelfCollision(x, y), false);
  cobra.grow();
  assert.equal(cobra.checkSelfCollision(x, y), true);
  cobra.ghost = true;
  assert.equal(cobra.checkSelfCollision(x, y), false);
});

test('sem cerca: sai de um lado e volta pelo outro', () => {
  const mapa = novoMapa('wrap');
  assert.deepEqual(mapa.resolveMove({ x: LARGURA - 1, y: 5 }, 1, 0), { x: 1, y: 5 });
  assert.deepEqual(mapa.resolveMove({ x: 0, y: 5 }, -1, 0), { x: LARGURA - 2, y: 5 });
  assert.deepEqual(mapa.resolveMove({ x: 5, y: 0 }, 0, -1), { x: 5, y: ALTURA - 2 });
  assert.deepEqual(mapa.resolveMove({ x: 5, y: ALTURA - 1 }, 0, 1), { x: 5, y: 1 });
});

test('portais: entra num e sai na casa depois do outro, na mesma direção', () => {
  const mapa = novoMapa('portals'); // um dos pares fica em (7, 5) e (22, 14)
  assert.deepEqual(mapa.resolveMove({ x: 7, y: 5 }, 1, 0), { x: 23, y: 14 });
  assert.deepEqual(mapa.resolveMove({ x: 22, y: 14 }, 0, -1), { x: 7, y: 4 });
  assert.deepEqual(mapa.resolveMove({ x: 8, y: 5 }, 1, 0), { x: 8, y: 5 });
});

test('a cerca é a primeira e a última linha e coluna', () => {
  const mapa = novoMapa('classic');
  const fora = [[0, 5], [5, 0], [LARGURA - 1, 5], [5, ALTURA - 1]];
  const dentro = [[1, 1], [LARGURA - 2, ALTURA - 2]];
  assert.ok(fora.every(([x, y]) => mapa.isOutOfBounds(x, y)));
  assert.ok(!dentro.some(([x, y]) => mapa.isOutOfBounds(x, y)));
});

test('ritmo: um passo a cada 100 ms, com a sobra guardada e sem rajada depois de um travamento', () => {
  const cobra = novaCobra();
  assert.deepEqual([60, 60, 60, 20].map((ms) => cobra.canMove(ms)), [false, true, false, true]);
  assert.deepEqual([5000, 0, 0].map((ms) => cobra.canMove(ms)), [true, true, false]);
});

test('continuar numa curva: sai por onde a cauda veio, sem virar para o corpo nem usar a curva pedida antes', () => {
  for (const tecla of [null, BAIXO]) {
    const cobra = novaCobra();
    cobra.move();
    cobra.setDirection(BAIXO);
    for (let i = 0; i < 3; i++) cobra.move(); // a cauda está em (11, 10), na curva, e o corpo embaixo dela
    cobra.setDirection(ESQUERDA);
    cobra.setDirection(CIMA); // retorno pedido que não chegou a valer
    cobra.reverse();
    if (tecla !== null) cobra.setDirection(tecla);
    assert.deepEqual(cobra.nextPosition(), { x: 10, y: 10 });
    cobra.move();
    assert.equal(cobra.direction, tecla ?? ESQUERDA);
  }
});

test('casa livre: nunca numa ocupada, num portal ou na cerca, e null com o campo cheio', () => {
  const mapa = novoMapa('portals');
  const ocupadas = [];
  for (let casa = mapa.freeCell(ocupadas); casa; casa = mapa.freeCell(ocupadas)) {
    assert.ok(!mapa.isOutOfBounds(casa.x, casa.y));
    assert.ok(!ocupadas.some((o) => o.x === casa.x && o.y === casa.y));
    ocupadas.push(casa);
  }
  assert.equal(ocupadas.length, (LARGURA - 2) * (ALTURA - 2) - 4); // o campo todo, menos os 4 portais
});

// Partidas sorteadas: depois do "continuar", a cobra nunca sai do mapa e mantém o tamanho
for (const modo of ['classic', 'wrap', 'portals']) {
  test(`continuar depois de bater: ${modo}`, () => {
    let semente = 7; // sorteio sempre igual, para o teste não falhar só às vezes
    const sorteia = (n) => {
      semente = (semente * 48271) % 2147483647;
      return Math.floor((semente / 2147483647) * n);
    };
    let batidas = 0;
    for (let partida = 0; partida < 1000; partida++) {
      const mapa = novoMapa(modo);
      const cobra = novaCobra();
      cobra.resolveMove = (casa, dx, dy) => mapa.resolveMove(casa, dx, dy);
      for (let passo = 0; passo < 400; passo++) {
        if (sorteia(4) === 0) cobra.setDirection(sorteia(4));
        const proxima = cobra.nextPosition();
        if (mapa.isOutOfBounds(proxima.x, proxima.y) || cobra.checkSelfCollision(proxima.x, proxima.y)) {
          const antes = casas(cobra);
          cobra.reverse();
          assert.deepEqual(casas(cobra), antes.reverse()); // a cauda virou a cabeça
          const volta = cobra.nextPosition();
          assert.ok(!mapa.isOutOfBounds(volta.x, volta.y));
          batidas++;
          break;
        }
        if (sorteia(3) === 0) cobra.grow();
        cobra.move();
      }
    }
    assert.ok(batidas > 500);
  });
}
