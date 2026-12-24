import 'phaser';

export default class MusicController {
  private scene: Phaser.Scene;
  private currentMusic: Phaser.Sound.BaseSound | null = null;

  constructor(scene: Phaser.Scene, musicKey: string) {
    this.scene = scene;
    this.currentMusic = this.addMusic(musicKey);
  }

  // As músicas da cobra veloz e do fim de jogo chegam em segundo plano (LateAudioScene). Se o jogador for
  // mais rápido que o download, a música ainda não está no cache: segue sem ela em vez de quebrar a tela.
  // O som é um só por música: um novo a cada partida ficaria para sempre no gerenciador do Phaser.
  private addMusic(key: string): Phaser.Sound.BaseSound | null {
    if (!this.scene.cache.audio.exists(key)) return null;
    return this.scene.sound.get(key) ?? this.scene.sound.add(key, { loop: true, volume: 0.5 });
  }

  public playMusic(): void {
    if (this.currentMusic && !this.currentMusic.isPlaying) {
      this.currentMusic.play();
    }
  }

  public pauseMusic(): void {
    if (this.currentMusic?.isPlaying) {
      this.currentMusic.pause();
    }
  }

  public resumeMusic(): void {
    if (this.currentMusic?.isPaused) {
      this.currentMusic.resume();
    }
  }

  public stopMusic(): void {
    if (this.currentMusic?.isPlaying || this.currentMusic?.isPaused) {
      this.currentMusic?.stop();
    }
  }

  /** Troca a música. Devolve false se a nova ainda está baixando: continua a atual, e dá para tentar de novo. */
  changeTrack(newMusicKey: string): boolean {
    const next = this.addMusic(newMusicKey);
    if (!next) return false;
    this.currentMusic?.stop(); // Para a música atual
    this.currentMusic = next;
    this.playMusic(); // Toca a nova música
    return true;
  }
}
