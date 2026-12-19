import 'phaser';
import Snake from '../entities/SnakeController';
import GameMap, { TILE } from '../entities/MapController';
import AppleController from '../entities/AppleController';
import MusicController from '../entities/MusicController';
import MovementController from '../entities/MovementController';
import PowerUpManager from '../entities/PowerUpManager';
import { isPortraitTouch, isTouch } from '../ui/theme';
import { getSelectedMode, getSelectedSkin } from '../services/ProgressService';
import { skinTextureKey } from '../game/skins';
import { onBack } from '../ui/back';
import { canOfferContinue, recordGameOver } from '../services/AdService';

// Velocidade da cobra em casas por milissegundo: 0,01 é um passo a cada 100 ms.
// Sobe um pouco a cada maçã, em linha reta, até chegar a MAX_SPEED na maçã número APPLES_TO_MAX_SPEED.
// (MAX_SPEED é a mesma velocidade máxima de antes; antes ela chegava em 20 maçãs.)
const START_SPEED = 0.01; // um passo a cada 100 ms
const MAX_SPEED = 0.018; // um passo a cada ~56 ms
const APPLES_TO_MAX_SPEED = 100;
// No celular (tela de toque, no app ou no navegador), 15% mais devagar: o analógico e o deslizar
// são menos precisos que o teclado.
const TOUCH_SPEED_FACTOR = 0.85;
// Continuar depois do vídeo premiado: a cobra espera um pouco antes de andar e fica uns segundos
// piscando, sem bater no próprio corpo
const REVIVE_HOLD_MS = 1200;
const REVIVE_SHIELD_MS = 3000;

export default class GameScene extends Phaser.Scene {
  private snake: Snake;
  private gameMap: GameMap;
  private appleController: AppleController;
  private musicController: MusicController;
  private movementController: MovementController;
  private powerUps: PowerUpManager;
  private score: number = 0; // pode ter fração por causa do x1,5; mostra-se arredondado para baixo
  private applesEaten: number = 0;
  private pauseKey: Phaser.Input.Keyboard.Key;
  private isHighSpeedMusicPlaying: boolean = false;
  private speedFactor: number = 1;
  private continued = false; // já usou o "continuar" nesta partida
  private holdMs = 0; // tempo parada depois de continuar

  constructor() {
    super('GameScene');
  }

  create(): void {
    this.score = 0;
    this.applesEaten = 0;
    this.isHighSpeedMusicPlaying = false;
    this.continued = false;
    this.holdMs = 0;
    this.speedFactor = isTouch() ? TOUCH_SPEED_FACTOR : 1;
    const skinKey = skinTextureKey(getSelectedSkin().id);
    this.registry.set('score', 0);

    this.gameMap = new GameMap(this, 'map', 'tile_set', 'tile_set', getSelectedMode().id);
    this.cameras.main.setBackgroundColor('#173d1e');
    this.gameMap.fitCamera(this.cameras.main);

    // Começa no meio do mapa, indo para a direita
    const startX = Math.floor(this.gameMap.widthInTiles / 2);
    const startY = Math.floor(this.gameMap.heightInTiles / 2);
    this.snake = new Snake(this, startX, startY, 1, START_SPEED * this.speedFactor, 4, skinKey, TILE, TILE);
    this.snake.resolveMove = (target, dx, dy) => this.gameMap.resolveMove(target, dx, dy);
    this.snake.drawSnake();

    this.appleController = new AppleController(this, this.gameMap, skinKey, 15);
    this.appleController.addApple(this.snake);

    this.musicController = new MusicController(this, 'backgroundMusic');
    this.musicController.playMusic();

    this.movementController = new MovementController(this, this.snake);
    this.powerUps = new PowerUpManager(this, this.gameMap, this.snake, this.appleController, this.movementController, () =>
      Math.floor(this.score),
    );

    this.pauseKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    // Voltar do Android pausa, como o ESC (que é lido no update)
    onBack(this, () => this.pauseGame(), { esc: false });

    // Placar e botão de pause ficam numa cena por cima, sem o zoom do mapa
    this.scene.launch('HudScene');

    // Girou o celular / redimensionou a janela: reajusta o zoom
    const onResize = () => this.gameMap.fitCamera(this.cameras.main);
    this.scale.on('resize', onResize);

    // Foi para outro app, atendeu uma ligação ou trocou de aba: ao voltar, a partida está pausada
    // (sem isso, a cobra volta andando e pode bater antes de a pessoa perceber)
    const onHidden = () => this.pauseGame();
    this.game.events.on(Phaser.Core.Events.HIDDEN, onHidden);

    // Só depois do create dá para pausar a cena (o Phaser marca a cena como rodando ao fim dele)
    this.events.once(Phaser.Scenes.Events.CREATE, () => this.startCountdown());

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scene.stop('CountdownScene');
      this.scale.off('resize', onResize);
      this.game.events.off(Phaser.Core.Events.HIDDEN, onHidden);
      this.scene.stop('HudScene');
      // As capturas de tecla são globais no Phaser e sobrevivem à troca de cena.
      // Limpa ao sair do jogo para o campo de nome do Game Over receber todas as teclas.
      this.input.keyboard.clearCaptures();
    });
  }

  // Lido pela HUD para mostrar os efeitos ativos
  public getActiveEffects() {
    return this.powerUps?.getActiveEffects() ?? [];
  }

  // Analógico do celular (HudScene): a direção segurada, ou null com o dedo no centro ou fora dele
  public steer(direction: number | null): void {
    this.movementController.stickDirection = direction;
  }

  // Chamado pela tecla ESC e pelo botão de pause da HUD.
  // Também chamado pelo voltar do Android, ao ir para segundo plano e pelo ESC durante a contagem
  public pauseGame(): void {
    if (this.scene.isActive()) {
      this.scene.pause();
    } else if (!this.scene.isActive('CountdownScene')) {
      return; // já está no PAUSE (ou fora da partida)
    }
    // Pausar na contagem (ou no "VAI!") volta para o PAUSE; ao continuar, conta de novo
    this.scene.stop('CountdownScene');
    this.musicController.pauseMusic();
    this.scene.launch('PauseScene');
  }

  // Cobra parada até a contagem 3, 2, 1 acabar (CountdownScene retoma a partida)
  public startCountdown(): void {
    this.scene.pause();
    this.scene.launch('CountdownScene');
  }

  // Chamado pela PauseScene ao continuar
  public resumeFromPause(): void {
    this.musicController.resumeMusic();
    this.startCountdown();
  }

  // "Sair para o menu" da pausa: a partida acaba sem ir para o Game Over
  public quitToMenu(): void {
    this.musicController.stopMusic();
    this.scene.stop('PauseScene');
    this.scene.start('MainScene');
  }

  update(time: number, delta: number): void {
    // Celular em pé: o aviso "gire o celular" cobre a tela e o jogo espera
    if (isPortraitTouch()) return;

    if (Phaser.Input.Keyboard.JustDown(this.pauseKey)) {
      this.pauseGame();
      return;
    }

    this.movementController.updateDirection();

    // Depois de continuar: dá tempo de ver onde a cobra está e de escolher a direção
    if (this.holdMs > 0) {
      this.holdMs -= delta;
      this.snake.drawSnake();
      return;
    }

    if (this.snake.canMove(delta)) {
      const nextMove = this.snake.nextPosition();
      if (this.gameMap.isOutOfBounds(nextMove.x, nextMove.y) || this.snake.checkSelfCollision(nextMove.x, nextMove.y)) {
        if (!this.continued && canOfferContinue(Math.floor(this.score))) {
          this.offerContinue();
        } else {
          this.gameOver();
        }
        return;
      }

      this.powerUps.checkCollision(nextMove);

      if (this.appleController.checkCollisionWithSnake(this.snake)) {
        this.snake.grow();
        this.applesEaten += 1;
        this.score += this.powerUps.scoreMultiplier();
        this.registry.set('score', Math.floor(this.score));

        // Acelera um pouco a cada maçã, até a velocidade máxima
        const progress = Math.min(this.applesEaten, APPLES_TO_MAX_SPEED) / APPLES_TO_MAX_SPEED;
        this.snake.setSpeed((START_SPEED + (MAX_SPEED - START_SPEED) * progress) * this.speedFactor);

        if (this.score > 20 && !this.isHighSpeedMusicPlaying) {
          this.musicController.changeTrack('highSpeedMusic');
          this.isHighSpeedMusicPlaying = true;
        }

        this.appleController.addApple(this.snake, this.applesEaten % 10 === 0 ? 2 : 1);
      }

      this.snake.move();
    }

    this.snake.drawSnake();
  }

  // Bateu: pergunta se quer ver um vídeo para continuar (ContinueScene), uma vez por partida
  private offerContinue(): void {
    this.continued = true;
    this.movementController.stickDirection = null;
    this.scene.pause();
    this.musicController.pauseMusic();
    this.scene.launch('ContinueScene');
  }

  /** Viu o vídeo até o fim: a cobra volta pela cauda, com a mesma pontuação. */
  public revive(): void {
    this.snake.reverse();
    this.snake.shielded = true;
    this.holdMs = REVIVE_HOLD_MS;
    this.time.delayedCall(REVIVE_HOLD_MS + REVIVE_SHIELD_MS, () => (this.snake.shielded = false));
    this.musicController.resumeMusic();
    this.scene.resume();
  }

  /** Não quis continuar (ou o vídeo não terminou): a partida acaba como sempre. */
  public endGame(): void {
    this.gameOver();
  }

  private gameOver(): void {
    recordGameOver(); // conta a partida para a regra dos anúncios
    this.musicController.stopMusic();
    this.input.keyboard.removeAllListeners();
    this.scene.start('GameOverScene', { score: Math.floor(this.score) });
  }
}
