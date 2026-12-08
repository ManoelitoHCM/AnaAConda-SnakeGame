import 'phaser';

export default class MusicController {
  private scene: Phaser.Scene;
  private currentMusic: Phaser.Sound.BaseSound | null = null;
  private isMuted: boolean = false;

  constructor(scene: Phaser.Scene, musicKey: string, volume: number = 0.5) {
    this.scene = scene;
    this.currentMusic = this.addMusic(musicKey, volume);
  }

  // As músicas da partida chegam em segundo plano (LateAudioScene). Se o jogador for mais rápido
  // que o download, a música ainda não está no cache: segue sem ela em vez de quebrar a tela.
  private addMusic(key: string, volume: number): Phaser.Sound.BaseSound | null {
    if (!this.scene.cache.audio.exists(key)) return null;
    return this.scene.sound.add(key, { loop: true, volume });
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

  public toggleMute(): void {
    this.isMuted = !this.isMuted;
    this.scene.sound.mute = this.isMuted;
  }

  public isPlaying(): boolean {
    return this.currentMusic?.isPlaying ?? false;
  }

  public isPaused(): boolean {
    return this.currentMusic?.isPaused ?? false;
  }

  changeTrack(newMusicKey: string): void {
    const next = this.addMusic(newMusicKey, 0.5);
    if (!next) return; // ainda baixando: continua com a música atual
    this.currentMusic?.stop(); // Para a música atual
    this.currentMusic = next;
    this.playMusic(); // Toca a nova música
  }
}
