import 'phaser';

export const TILE = 32;

/**
 * Mapa do Tiled desenhado a partir de (0, 0) do mundo.
 * Coordenadas da cobra e das maçãs são em tiles: (x, y) ocupa o pixel x*32..x*32+31.
 * A borda de arbustos (primeira/última linha e coluna) é parede.
 */
export default class GameMap {
  private tilemap: Phaser.Tilemaps.Tilemap;

  constructor(scene: Phaser.Scene, tilemapKey: string, tilesetKey: string, tilesetImageKey: string) {
    this.tilemap = scene.make.tilemap({ key: tilemapKey });
    const tileset = this.tilemap.addTilesetImage(tilesetKey, tilesetImageKey);
    const layer = this.tilemap.createLayer('terrain', tileset, 0, 0);

    if (!layer) {
      throw new Error('A camada "terrain" não foi encontrada. Verifique o nome no Tiled.');
    }
  }

  get widthInTiles(): number {
    return this.tilemap.width;
  }

  get heightInTiles(): number {
    return this.tilemap.height;
  }

  getBounds(): { width: number; height: number } {
    return { width: this.tilemap.widthInPixels, height: this.tilemap.heightInPixels };
  }

  isOutOfBounds(x: number, y: number): boolean {
    return x <= 0 || y <= 0 || x >= this.widthInTiles - 1 || y >= this.heightInTiles - 1;
  }

  // Zoom para o mapa inteiro caber na tela, ocupando o máximo de espaço
  fitCamera(camera: Phaser.Cameras.Scene2D.Camera): void {
    const { width, height } = this.getBounds();
    camera.setZoom(Math.min(camera.width / width, camera.height / height));
    camera.centerOn(width / 2, height / 2);
  }
}
