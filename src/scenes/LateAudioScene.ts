import 'phaser';
import highSpeedMusic from '../assets/soundtrack/fast-snake.mp3';
import gameOverMusic from '../assets/soundtrack/game-over.mp3';

/**
 * Baixa em segundo plano as músicas que só tocam mais tarde: a da cobra veloz e a do fim de jogo
 * (juntas, uns 2,5 MB). Assim o jogo abre só com o que o menu e o começo da partida usam.
 *
 * Roda em paralelo às outras telas (scene.launch) e não desenha nada. Precisa ser uma cena à parte:
 * o carregador de uma cena para quando ela fecha, e o menu fecha ao começar a partida.
 */
export default class LateAudioScene extends Phaser.Scene {
  constructor() {
    super('LateAudioScene');
  }

  preload(): void {
    this.load.audio('highSpeedMusic', highSpeedMusic);
    this.load.audio('gameOverMusic', gameOverMusic);
  }

  create(): void {
    // O áudio fica no cache global do jogo; a cena já pode sair
    this.scene.stop();
  }
}
