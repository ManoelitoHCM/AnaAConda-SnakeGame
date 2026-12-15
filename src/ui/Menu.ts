import 'phaser';
import { COLORS, fontSize, FONT, uiScale } from './theme';

export interface MenuItem {
  label: string;
  action: () => void;
}

interface Button {
  normal: Phaser.GameObjects.NineSlice;
  hover: Phaser.GameObjects.NineSlice;
  text: Phaser.GameObjects.Text;
}

/**
 * Lista vertical de botões de madeira.
 * Mouse: hover e clique. Teclado: setas ou W/S para escolher, Enter ou Espaço para confirmar.
 */
export default class Menu {
  private scene: Phaser.Scene;
  private items: MenuItem[];
  private buttons: Button[] = [];
  private selected = 0;
  private keyboardEnabled = true;
  private done = false; // evita disparar duas ações (ex.: Enter + clique)
  private onSelect?: (index: number) => void;

  /** options.selected: botão já marcado ao abrir; options.onSelect: avisa quando o botão marcado muda. */
  constructor(
    scene: Phaser.Scene,
    items: MenuItem[],
    x: number,
    y: number,
    options: { selected?: number; onSelect?: (index: number) => void } = {},
  ) {
    this.scene = scene;
    this.items = items;
    this.onSelect = options.onSelect;

    const s = uiScale(scene);
    const height = Math.round(64 * s);
    const gap = Math.round(20 * s);

    // Todos os botões com a mesma largura, cabendo o maior texto
    const labels = items.map((item) =>
      scene.add.text(0, 0, item.label, { fontFamily: FONT, fontSize: fontSize(scene, 20), color: COLORS.cream }).setOrigin(0.5),
    );
    const width = Math.max(Math.round(360 * s), ...labels.map((t) => Math.ceil(t.width + 48 * s)));

    items.forEach((item, i) => {
      const by = y + i * (height + gap);
      const normal = scene.add.nineslice(x, by, 'ui-button', undefined, width, height, 16, 16, 16, 16);
      const hover = scene.add
        .nineslice(x, by, 'ui-button-hover', undefined, width, height, 16, 16, 16, 16)
        .setVisible(false);
      const text = labels[i].setPosition(x, by + 2).setDepth(1);

      normal.setInteractive({ cursor: 'pointer' });
      normal.on('pointerover', () => this.select(i));
      normal.on('pointerdown', () => this.run(i));

      this.buttons.push({ normal, hover, text });
    });

    this.select(options.selected ?? 0);

    // Listener nativo: a fila de teclado do Phaser pode entregar o mesmo evento duas vezes na troca de cena
    const onKey = (event: KeyboardEvent) => this.handleKey(event);
    window.addEventListener('keydown', onKey);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.removeEventListener('keydown', onKey));
  }

  setKeyboardEnabled(enabled: boolean): void {
    this.keyboardEnabled = enabled;
  }

  private handleKey(event: KeyboardEvent): void {
    // Não rouba as teclas de quem está digitando (campo de nome do Game Over)
    if (this.done || event.repeat || !this.keyboardEnabled) return;
    if (document.activeElement instanceof HTMLInputElement) return;

    if (event.code === 'ArrowUp' || event.code === 'KeyW') {
      this.select((this.selected - 1 + this.items.length) % this.items.length);
    } else if (event.code === 'ArrowDown' || event.code === 'KeyS') {
      this.select((this.selected + 1) % this.items.length);
    } else if (event.code === 'Enter' || event.code === 'Space') {
      event.preventDefault();
      this.run(this.selected);
    }
  }

  private run(index: number): void {
    if (this.done) return;
    this.done = true;
    this.items[index].action();
  }

  private select(index: number): void {
    this.selected = index;
    this.buttons.forEach((b, i) => {
      const active = i === index;
      b.hover.setVisible(active);
      b.normal.setAlpha(active ? 0.001 : 1); // continua clicável
      b.text.setColor(active ? COLORS.woodDark : COLORS.cream);
    });
    this.onSelect?.(index);
  }
}
