import 'phaser';
import { COLORS, uiScale } from './theme';

// Ícones em pixel art, desenhados aqui mesmo (cada # é um pixel). Saem brancos e ganham cor
// com setTint, igual ao texto dos botões: creme no normal, madeira escura no botão marcado.
const ICONS: Record<string, string[]> = {
  'icon-sound-on': [
    '.....##.....',
    '....###..#..',
    '...####...#.',
    '#######.#..#',
    '#######..#.#',
    '#######..#.#',
    '#######.#..#',
    '...####...#.',
    '....###..#..',
    '.....##.....',
  ],
  'icon-sound-off': [
    '.....##.....',
    '....###.....',
    '...####.....',
    '#######.#..#',
    '#######..##.',
    '#######..##.',
    '#######.#..#',
    '...####.....',
    '....###.....',
    '.....##.....',
  ],
  'icon-pause': [
    '............',
    '..###..###..',
    '..###..###..',
    '..###..###..',
    '..###..###..',
    '..###..###..',
    '..###..###..',
    '..###..###..',
    '..###..###..',
    '............',
  ],
  // Celular deitado com o analógico no canto de baixo
  'icon-side-left': [
    '..............',
    '##############',
    '#............#',
    '#............#',
    '#............#',
    '#.###........#',
    '#.###........#',
    '#.###........#',
    '##############',
    '..............',
  ],
  'icon-side-right': [
    '..............',
    '##############',
    '#............#',
    '#............#',
    '#............#',
    '#........###.#',
    '#........###.#',
    '#........###.#',
    '##############',
    '..............',
  ],
};

export const ICON_HEIGHT = 10;

/** Cria as texturas dos ícones (uma vez, no BootScene). */
export function createIconTextures(scene: Phaser.Scene): void {
  for (const [key, rows] of Object.entries(ICONS)) {
    if (scene.textures.exists(key)) continue;
    const g = scene.make.graphics({}, false);
    g.fillStyle(0xffffff, 1);
    rows.forEach((row, y) => [...row].forEach((c, x) => c === '#' && g.fillRect(x, y, 1, 1)));
    g.generateTexture(key, rows[0].length, rows.length);
    g.destroy();
  }
}

/** Escala inteira (pixels nítidos) para o ícone ficar com uns `base` px de altura na tela de 1280x720. */
export function iconScale(scene: Phaser.Scene, base = 30): number {
  return Math.max(2, Math.round((base * uiScale(scene)) / ICON_HEIGHT));
}

export const tint = (hex: string) => Phaser.Display.Color.HexStringToColor(hex).color;

export interface IconButton {
  container: Phaser.GameObjects.Container;
  size: number;
  refresh: () => void;
}

/**
 * Botão quadrado de madeira com um ícone. Pelo menos 44 px (alvo de toque confortável).
 * `icon` é lido de novo a cada refresh, para botões que alternam (som ligado/desligado).
 */
export function addIconButton(scene: Phaser.Scene, x: number, y: number, icon: () => string, action: () => void): IconButton {
  const size = Math.max(44, Math.round(64 * uiScale(scene)));
  const normal = scene.add.nineslice(0, 0, 'ui-button', undefined, size, size, 16, 16, 16, 16);
  const hover = scene.add.nineslice(0, 0, 'ui-button-hover', undefined, size, size, 16, 16, 16, 16).setVisible(false);
  const image = scene.add
    .image(0, 1, icon())
    .setScale(Math.min(iconScale(scene), Math.floor((size * 0.6) / ICON_HEIGHT)))
    .setTint(tint(COLORS.cream));
  const container = scene.add.container(x, y, [normal, hover, image]);

  const highlight = (on: boolean) => {
    hover.setVisible(on);
    normal.setAlpha(on ? 0.001 : 1); // continua clicável
    image.setTint(tint(on ? COLORS.woodDark : COLORS.cream));
  };
  normal.setInteractive({ cursor: 'pointer' });
  normal.on('pointerover', () => highlight(true));
  normal.on('pointerout', () => highlight(false));
  normal.on('pointerdown', () => {
    scene.tweens.killTweensOf(container);
    container.setScale(1);
    scene.tweens.add({ targets: container, scale: 0.88, duration: 70, yoyo: true });
  });
  normal.on('pointerup', () => {
    action();
    // No toque não existe "sair de cima": tira o destaque logo depois
    if (scene.input.activePointer.wasTouch) highlight(false);
  });

  return { container, size, refresh: () => image.setTexture(icon()) };
}
