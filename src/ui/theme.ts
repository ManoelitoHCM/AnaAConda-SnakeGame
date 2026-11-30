import 'phaser';

export const FONT = 'PressStart2P';

export const COLORS = {
  cream: '#fff7d6',
  sun: '#fff3b0',
  orange: '#ff9d5c',
  wood: '#3b2414',
  woodDark: '#2a170c',
  forest: '#14261a',
  night: '#151a33',
};

// Telas foram pensadas em 1280x720; tudo escala a partir disso
export function uiScale(scene: Phaser.Scene): number {
  const { width, height } = scene.scale;
  return Math.min(width / 1280, height / 720);
}

// A fonte pixel fica nítida em múltiplos de 8
export function fontSize(scene: Phaser.Scene, base: number): string {
  const size = Math.max(8, Math.round((base * uiScale(scene)) / 8) * 8);
  return `${size}px`;
}

export function addText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  base: number,
  color: string = COLORS.cream,
  shadow: string = COLORS.forest,
): Phaser.GameObjects.Text {
  const offset = Math.max(2, Math.round(4 * uiScale(scene)));
  return scene.add
    .text(x, y, text, {
      fontFamily: FONT,
      fontSize: fontSize(scene, base),
      color,
      align: 'center',
      lineSpacing: 12,
    })
    .setShadow(offset, offset, shadow, 0, false, true)
    .setOrigin(0.5);
}

// Fundo cobrindo a tela inteira, em qualquer proporção
export function addBackground(scene: Phaser.Scene, key: string): Phaser.GameObjects.Image {
  const { width, height } = scene.scale;
  const bg = scene.add.image(width / 2, height / 2, key);
  bg.setScale(Math.max(width / bg.width, height / bg.height));
  return bg;
}

export function addPanel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number,
): Phaser.GameObjects.NineSlice {
  return scene.add.nineslice(x, y, 'ui-panel', undefined, width, height, 24, 24, 24, 24);
}
