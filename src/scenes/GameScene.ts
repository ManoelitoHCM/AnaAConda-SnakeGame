import 'phaser';
import Snake from '../entities/SnakeController';
import GameMap from '../entities/MapController';
import AppleController from '../entities/AppleController';
import MusicController from '../entities/MusicController';
import MovementController from '../entities/MovementController';
import { addText } from '../ui/theme';

import mapJson from '../assets/images/map_json.json';
import tileSetImage from '../assets/images/terrain_tiles_v2.png';
import snakeSpriteSheet from '../assets/images/snake-graphics.png';
import backgroundMusic from '../assets/soundtrack/game-start.mp3';
import highSpeedMusic from '../assets/soundtrack/fast-snake.mp3';

export default class GameScene extends Phaser.Scene {
  private snake: Snake;
  private gameMap: GameMap;
  private appleController: AppleController;
  private musicController: MusicController;
  private movementController: MovementController;
  private score: number = 0;
  private scoreText: Phaser.GameObjects.Text;
  private pauseKey: Phaser.Input.Keyboard.Key;
  private isHighSpeedMusicPlaying: boolean = false;

  constructor() {
    super({ key: 'GameScene' });
  }

  preload(): void {
    this.load.tilemapTiledJSON('map', mapJson);
    this.load.image('tile_set', tileSetImage);
    this.load.spritesheet('snakeSprite', snakeSpriteSheet, {
      frameWidth: 64,
      frameHeight: 64,
    });
    this.load.audio('backgroundMusic', backgroundMusic);
    this.load.audio('highSpeedMusic', highSpeedMusic);
  }

  create(): void {
    console.log('Inicializando o mapa...');
    this.gameMap = new GameMap(this, 'map', 'tile_set', 'tile_set', this.cameras.main);

    console.log('Inicializando a cobra...');
    this.snake = new Snake(this, 20, 18, 1, 0.01, 4, 'snakeSprite', 32, 32);
    this.snake.drawSnake();

    console.log('Inicializando o gerenciador de maçãs...');
    this.appleController = new AppleController(this, this.gameMap, 'snakeSprite', 15);
    this.appleController.addApple(this.snake);

    this.musicController = new MusicController(this, 'backgroundMusic');
    this.musicController.playMusic();

    this.movementController = new MovementController(this, this.snake);

    this.score = 0;
    this.cameras.main.setBackgroundColor('#173d1e');
    this.scoreText = addText(this, 24, 24, 'PONTOS: 0', 16).setOrigin(0, 0).setScrollFactor(0).setDepth(10);

    this.pauseKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

    // As capturas de tecla são globais no Phaser e sobrevivem à troca de cena.
    // Limpa ao sair do jogo para o campo de nome do Game Over receber todas as teclas.
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.keyboard.clearCaptures();
    });
  }

  update(time: number, delta: number): void {
    if (Phaser.Input.Keyboard.JustDown(this.pauseKey)) {
      this.scene.pause();
      this.musicController.pauseMusic();
      this.scene.launch('PauseScene');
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
        this.scoreText.setText(`PONTOS: ${this.score}`);

        if (this.score % 5 === 0 && this.score < 20) {
          this.snake.increaseSpeed(0.002);
        }

        if (this.score > 20 && !this.isHighSpeedMusicPlaying) {
          this.musicController.changeTrack('highSpeedMusic');
          this.isHighSpeedMusicPlaying = true;
        }

        if (this.score % 10 === 0) {
          this.appleController.addApple(this.snake, 2);
        } else {
          this.appleController.addApple(this.snake, 1);
        }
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
