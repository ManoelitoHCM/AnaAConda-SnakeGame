import 'phaser';
import { PORTAL_PAIRS, type GameModeId } from '../game/modes';

export const TILE = 32;

export type Cell = { x: number; y: number };

interface Portal extends Cell {
  exit: Cell; // o outro portal do par
}

/**
 * Mapa do Tiled desenhado a partir de (0, 0) do mundo.
 * Coordenadas da cobra e das maçãs são em tiles: (x, y) ocupa o pixel x*32..x*32+31.
 * A borda de arbustos (primeira/última linha e coluna) é parede, menos no modo sem cerca.
 */
export default class GameMap {
  private tilemap: Phaser.Tilemaps.Tilemap;
  private mode: GameModeId;
  private portals: Portal[] = [];

  constructor(scene: Phaser.Scene, tilemapKey: string, tilesetKey: string, tilesetImageKey: string, mode: GameModeId = 'classic') {
    this.tilemap = scene.make.tilemap({ key: tilemapKey });
    const tileset = this.tilemap.addTilesetImage(tilesetKey, tilesetImageKey);
    const layer = tileset && this.tilemap.createLayer('terrain', tileset, 0, 0);

    if (!layer) {
      throw new Error('Os blocos ou a camada "terrain" não foram encontrados. Verifique os nomes no Tiled.');
    }

    this.mode = mode;
    if (mode === 'portals') this.createPortals(scene);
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

  /** Sorteia uma casa do campo que não esteja em `taken` nem num portal; null se não sobrou nenhuma. */
  freeCell(taken: Cell[]): Cell | null {
    const key = (c: Cell) => c.y * this.widthInTiles + c.x;
    const busy = new Set([...taken, ...this.portals].map(key));
    const free: Cell[] = [];
    for (let y = 1; y < this.heightInTiles - 1; y++) {
      for (let x = 1; x < this.widthInTiles - 1; x++) {
        if (!busy.has(key({ x, y }))) free.push({ x, y });
      }
    }
    return free[Math.floor(Math.random() * free.length)] ?? null;
  }

  /**
   * Para onde a cabeça vai de fato ao andar um passo (dx, dy) até a casa `target`.
   * Sem cerca: passa por cima da borda e aparece do outro lado.
   * Portais: sai pela casa logo depois do outro portal, na mesma direção.
   */
  resolveMove(target: Cell, dx: number, dy: number): Cell {
    if (this.mode === 'wrap') {
      // Casas jogáveis: de 1 a tamanho - 2 (a borda de arbustos fica de fora)
      const w = this.widthInTiles - 2;
      const h = this.heightInTiles - 2;
      return { x: ((target.x - 1 + w) % w) + 1, y: ((target.y - 1 + h) % h) + 1 };
    }
    const portal = this.portals.find((p) => p.x === target.x && p.y === target.y);
    if (portal) return { x: portal.exit.x + dx, y: portal.exit.y + dy };
    return target;
  }

  // Os portais ficam a pelo menos 2 casas da cerca, então a saída nunca cai na borda
  private createPortals(scene: Phaser.Scene): void {
    const cell = ([fx, fy]: [number, number]): Cell => ({
      x: Phaser.Math.Clamp(Math.round(fx * (this.widthInTiles - 1)), 2, this.widthInTiles - 3),
      y: Phaser.Math.Clamp(Math.round(fy * (this.heightInTiles - 1)), 2, this.heightInTiles - 3),
    });

    for (const pair of PORTAL_PAIRS) {
      const a = cell(pair.a);
      const b = cell(pair.b);
      this.portals.push({ ...a, exit: b }, { ...b, exit: a });
      [a, b].forEach((p) => this.drawPortal(scene, p, pair.color));
    }
  }

  // Desenho simples: anel colorido que pulsa, sem precisar de arte nova
  private drawPortal(scene: Phaser.Scene, p: Cell, color: number): void {
    const cx = p.x * TILE + TILE / 2;
    const cy = p.y * TILE + TILE / 2;
    const glow = scene.add.circle(cx, cy, TILE * 0.45, color, 0.35);
    const ring = scene.add.circle(cx, cy, TILE * 0.32).setStrokeStyle(4, color);
    scene.add.circle(cx, cy, TILE * 0.12, 0x0a141e);
    scene.tweens.add({ targets: [glow, ring], scale: 1.15, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  // Zoom para o mapa inteiro caber na tela, ocupando o máximo de espaço
  fitCamera(camera: Phaser.Cameras.Scene2D.Camera): void {
    const { width, height } = this.getBounds();
    camera.setZoom(Math.min(camera.width / width, camera.height / height));
    camera.centerOn(width / 2, height / 2);
  }
}
