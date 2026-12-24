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

/** A cor em número, como o Phaser pede para desenhar e tingir ('#fff7d6' vira 0xfff7d6). */
export const colorNumber = (hex: string) => Phaser.Display.Color.HexStringToColor(hex).color;

// Telas foram pensadas em 1280x720; tudo escala a partir disso.
// O piso de 0.5 mantém textos e botões legíveis/tocáveis em celular.
export function uiScale(scene: Phaser.Scene): number {
  const { width, height } = scene.scale;
  return Math.max(0.5, Math.min(width / 1280, height / 720));
}

// Tela de toque (celular/tablet)
export function isTouch(): boolean {
  return window.matchMedia('(pointer: coarse)').matches;
}

// Celular em pé: o jogo fica pausado atrás do aviso "gire o celular"
export function isPortraitTouch(): boolean {
  return isTouch() && window.matchMedia('(orientation: portrait)').matches;
}

/**
 * Recria a tela quando a janela muda de tamanho (girar o celular, redimensionar o navegador).
 * Espera o tamanho estabilizar para não recriar várias vezes seguidas.
 */
export function relayoutOnResize(scene: Phaser.Scene): void {
  let timer: Phaser.Time.TimerEvent | null = null;
  const onResize = () => {
    timer?.remove();
    timer = scene.time.delayedCall(150, () => scene.scene.restart());
  };
  scene.scale.on('resize', onResize);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.scale.off('resize', onResize));
}

/** Chama a ação ao soltar, só se o toque também começou ali (e não num deslize ou na tela anterior). */
export function onTap(obj: Phaser.GameObjects.GameObject, action: () => void): void {
  let pressed = false;
  obj.on('pointerdown', () => (pressed = true));
  obj.on('pointerout', () => (pressed = false));
  obj.on('pointerup', () => {
    if (!pressed) return;
    pressed = false;
    action();
  });
}

/**
 * Texto que também funciona como botão (toque ou clique).
 * A área de toque acompanha o texto e tem pelo menos `minHeight` px de altura: no celular a letra é pequena.
 */
export function makeClickable(text: Phaser.GameObjects.Text, action: () => void, minHeight = 44): void {
  text.setInteractive({
    cursor: 'pointer',
    hitArea: text,
    hitAreaCallback: (area: Phaser.GameObjects.Text, x: number, y: number) => {
      const extraY = Math.max(0, (minHeight - area.height) / 2);
      return x >= -12 && x <= area.width + 12 && y >= -extraY && y <= area.height + extraY;
    },
  });
  onTap(text, action);
}

// A fonte pixel fica nítida em múltiplos de 8
export function fontSize(scene: Phaser.Scene, base: number): string {
  const s = uiScale(scene);
  // Em telas pequenas arredonda para cima, senão os textos ficam miúdos demais
  const steps = (base * s) / 8;
  const size = Math.max(8, (s < 0.8 ? Math.ceil(steps) : Math.round(steps)) * 8);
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

/** Diminui a letra, de 8 em 8 px (a fonte pixel só fica nítida assim), até o texto caber. */
export function fitWidth(text: Phaser.GameObjects.Text, maxWidth: number): void {
  let px = parseInt(String(text.style.fontSize), 10);
  while (px > 8 && text.width > maxWidth) {
    px -= 8;
    text.setFontSize(px);
  }
}

// Faixa escura atrás de um texto pequeno sobre o fundo desenhado (linhas de ajuda)
export function withBackdrop(scene: Phaser.Scene, text: Phaser.GameObjects.Text): Phaser.GameObjects.Text {
  const s = uiScale(scene);
  return text.setBackgroundColor('rgba(10, 20, 30, 0.6)').setPadding(Math.round(16 * s), Math.round(10 * s));
}

// Entrada suave da tela, a partir do verde-escuro do jogo (o mesmo do fundo do canvas)
export function fadeIn(scene: Phaser.Scene): void {
  scene.cameras.main.fadeIn(180, 0x14, 0x26, 0x1a);
}

// Fundo cobrindo a tela inteira, em qualquer proporção. Toda tela de menu começa por ele,
// então é aqui que ela ganha a entrada suave.
export function addBackground(scene: Phaser.Scene, key: string): Phaser.GameObjects.Image {
  const { width, height } = scene.scale;
  fadeIn(scene);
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
