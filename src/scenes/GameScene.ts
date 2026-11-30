import 'phaser';
import Snake from '../entities/SnakeController';
import GameMap, { TILE } from '../entities/MapController';
import AppleController from '../entities/AppleController';
import MusicController from '../entities/MusicController';
import MovementController from '../entities/MovementController';
import { isPortraitTouch } from '../ui/theme';


export default class GameScene extends Phaser.Scene {
  private snake: Snake;
  private gameMap: GameMap;
  private appleController: AppleController;
  private musicController: MusicController;
  private movementController: MovementController;
  private score: number = 0;
  private pauseKey: Phaser.Input.Keyboard.Key;
  private isHighSpeedMusicPlaying: boolean = false;

  constructor() {
    super({ key: 'GameScene' });
  }

  create(): void {
    this.score = 0;
    this.isHighSpeedMusicPlaying = false;
    this.registry.set('score', 0);

    this.gameMap = new GameMap(this, 'map', 'tile_set', 'tile_set');
    this.cameras.main.setBackgroundColor('#173d1e');
    this.gameMap.fitCamera(this.cameras.main);

    // Começa no meio do mapa, indo para a direita
    const startX = Math.floor(this.gameMap.widthInTiles / 2);
    const startY = Math.floor(this.gameMap.heightInTiles / 2);
    this.snake = new Snake(this, startX, startY, 1, 0.01, 4, 'snakeSprite', TILE, TILE);
    this.snake.drawSnake();

    this.appleController = new AppleController(this, this.gameMap, 'snakeSprite', 15);
    this.appleController.addApple(this.snake);

    this.musicController = new MusicController(this, 'backgroundMusic');
    this.musicController.playMusic();

    this.movementController = new MovementController(this, this.snake);

    this.pauseKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

    // Placar e botão de pause ficam numa cena por cima, sem o zoom do mapa
    this.scene.launch('HudScene');

    // Girou o celular / redimensionou a janela: reajusta o zoom
    const onResize = () => this.gameMap.fitCamera(this.cameras.main);
    this.scale.on('resize', onResize);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', onResize);
      this.scene.stop('HudScene');
      // As capturas de tecla são globais no Phaser e sobrevivem à troca de cena.
      // Limpa ao sair do jogo para o campo de nome do Game Over receber todas as teclas.
      this.input.keyboard.clearCaptures();
    });
  }

  // Chamado pela tecla ESC e pelo botão de pause da HUD
  public pauseGame(): void {
    if (!this.scene.isActive()) return;
    this.scene.pause();
    this.musicController.pauseMusic();
    this.scene.launch('PauseScene');
  }

  update(time: number, delta: number): void {
    // Celular em pé: o aviso "gire o celular" cobre a tela e o jogo espera
    if (isPortraitTouch()) return;

    if (Phaser.Input.Keyboard.JustDown(this.pauseKey)) {
      this.pauseGame();
      return;
    }

    this.movementController.updateDirection();

    if (this.snake.canMove(delta)) {
      const nextMove = this.snake.nextPosition();
      if (this.gameMap.isOutOfBounds(nextMove.x, nextMove.y) || this.snake.checkSelfCollision(nextMove.x, nextMove.y)) {
        this.gameOver();
        return;
      }

      if (this.appleController.checkCollisionWithSnake(this.snake)) {
        this.snake.grow();
        this.score += 1;
        this.registry.set('score', this.score);

        if (this.score % 5 === 0 && this.score < 20) {
          this.snake.increaseSpeed(0.002);
        }

        if (this.score > 20 && !this.isHighSpeedMusicPlaying) {
          this.musicController.changeTrack('highSpeedMusic');
          this.isHighSpeedMusicPlaying = true;
        }

        this.appleController.addApple(this.snake, this.score % 10 === 0 ? 2 : 1);
      }

      this.snake.move();
    }

    this.snake.drawSnake();
  }

  private gameOver(): void {
    this.musicController.stopMusic();
    this.input.keyboard.removeAllListeners();
    this.scene.start('GameOverScene', { score: this.score });
  }
}
