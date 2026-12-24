import 'phaser';
import { colorNumber, COLORS, fontSize, FONT, uiScale } from './theme';
import { iconScale } from './icons';

export interface MenuItem {
  /** Texto fixo, ou lido de novo a cada refresh (botões que alternam um valor). */
  label: string | (() => string);
  action: () => void;
  /** Textura do ícone à esquerda do texto (ver icons.ts), também relida no refresh. */
  icon?: () => string;
  /** Botão que alterna um valor: não fecha o menu e também responde às setas para os lados. */
  toggle?: boolean;
  /** O maior texto que o botão pode ter, para a largura não mudar ao alternar. */
  widest?: string;
}

interface Button {
  normal: Phaser.GameObjects.NineSlice;
  hover: Phaser.GameObjects.NineSlice;
  text: Phaser.GameObjects.Text;
  icon?: Phaser.GameObjects.Image;
  y: number;
}

// Altura do botão e espaço até o próximo, na tela de 1280x720 (a pausa usa para calcular o quadro)
export const BUTTON_H = 64;
export const BUTTON_GAP = 14;

// Logo que a tela abre, o segundo toque de um toque duplo (ou o dedo que ainda jogava) não aciona um botão
const IGNORE_TOUCH_MS = 300;

const labelOf = (item: MenuItem) => (typeof item.label === 'function' ? item.label() : item.label);

/**
 * Lista vertical de botões de madeira.
 * Mouse: hover e clique. Teclado: setas ou W/S para escolher, Enter ou Espaço para confirmar;
 * nos botões que alternam, as setas para os lados (ou A/D) também trocam o valor.
 */
export default class Menu {
  private scene: Phaser.Scene;
  private items: MenuItem[];
  private buttons: Button[] = [];
  private selected = 0;
  private done = false; // evita disparar duas ações (ex.: Enter + clique)
  private onSelect?: (index: number) => void;
  private x: number;
  private iconGap: number;
  private openedAt = performance.now();
  /** Borda de baixo do último botão, para posicionar o que vem embaixo. */
  readonly bottom: number;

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
    this.x = x;

    const s = uiScale(scene);
    const height = Math.round(BUTTON_H * s);
    const gap = Math.round(BUTTON_GAP * s);
    const iconW = items.some((i) => i.icon) ? 14 * iconScale(scene, 26) : 0;
    this.iconGap = Math.round(16 * s);

    // Todos os botões com a mesma largura, cabendo o maior texto (e o ícone)
    const style = { fontFamily: FONT, fontSize: fontSize(scene, 20), color: COLORS.cream };
    const measure = scene.add.text(0, 0, '', style);
    const widest = Math.max(
      ...items.map((item) => {
        const w = measure.setText(item.widest ?? labelOf(item)).width;
        return item.icon ? w + iconW + this.iconGap : w;
      }),
    );
    measure.destroy();
    const width = Math.max(Math.round(360 * s), Math.ceil(widest + 56 * s));

    items.forEach((item, i) => {
      const by = y + i * (height + gap);
      const normal = scene.add.nineslice(x, by, 'ui-button', undefined, width, height, 16, 16, 16, 16);
      const hover = scene.add
        .nineslice(x, by, 'ui-button-hover', undefined, width, height, 16, 16, 16, 16)
        .setVisible(false);
      const text = scene.add.text(x, by + 2, '', style).setOrigin(0.5).setDepth(1);
      const icon = item.icon
        ? scene.add.image(x, by + 1, item.icon()).setScale(iconScale(scene, 26)).setDepth(1)
        : undefined;

      normal.setInteractive({
        cursor: 'pointer',
        hitArea: new Phaser.Geom.Rectangle(0, -gap / 2, width, height + gap),
        hitAreaCallback: Phaser.Geom.Rectangle.Contains,
      });
      normal.on('pointerover', () => this.select(i));
      normal.on('pointerdown', () => {
        this.select(i);
        if (performance.now() - this.openedAt >= IGNORE_TOUCH_MS) this.run(i);
      });

      this.buttons.push({ normal, hover, text, icon, y: by });
    });
    this.bottom = y + (items.length - 1) * (height + gap) + height / 2;

    this.refresh();
    this.select(options.selected ?? 0);

    // Listener nativo: a fila de teclado do Phaser pode entregar o mesmo evento duas vezes na troca de cena
    const onKey = (event: KeyboardEvent) => this.handleKey(event);
    window.addEventListener('keydown', onKey);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.removeEventListener('keydown', onKey));
  }

  /** Relê textos e ícones (depois de alternar um valor, ou quando ele muda por fora, como a tecla M). */
  refresh(): void {
    this.items.forEach((item, i) => {
      const { text, icon } = this.buttons[i];
      text.setText(labelOf(item));
      if (!icon || !item.icon) return;
      // Ícone e texto centralizados juntos no botão
      icon.setTexture(item.icon());
      const total = icon.displayWidth + this.iconGap + text.width;
      const left = this.x - total / 2;
      icon.setX(left + icon.displayWidth / 2);
      text.setX(left + icon.displayWidth + this.iconGap + text.width / 2);
    });
  }

  private handleKey(event: KeyboardEvent): void {
    // Não rouba as teclas de quem está digitando (campo de nome do Game Over). Pelo alvo, e não pelo foco:
    // no celular, o Enter que envia o nome já tirou o foco do campo quando chega aqui
    if (this.done || event.repeat) return;
    if (event.target instanceof HTMLInputElement) return;

    const sideways = ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(event.code);
    if (event.code === 'ArrowUp' || event.code === 'KeyW') {
      this.select((this.selected - 1 + this.items.length) % this.items.length);
    } else if (event.code === 'ArrowDown' || event.code === 'KeyS') {
      this.select((this.selected + 1) % this.items.length);
    } else if (event.code === 'Enter' || event.code === 'Space' || (sideways && this.items[this.selected].toggle)) {
      event.preventDefault();
      this.run(this.selected);
    }
  }

  private run(index: number): void {
    if (this.done) return;
    const item = this.items[index];
    const { normal, hover, text, icon } = this.buttons[index];
    // Afunda um instante: confirma o toque mesmo quando a tela muda logo em seguida
    const parts = [normal, hover, text];
    this.scene.tweens.killTweensOf([...parts, ...(icon ? [icon] : [])]);
    parts.forEach((p) => p.setScale(1));
    this.scene.tweens.add({ targets: parts, scaleY: 0.92, duration: 60, yoyo: true });
    if (icon) {
      const k = iconScale(this.scene, 26);
      icon.setScale(k);
      this.scene.tweens.add({ targets: icon, scaleY: k * 0.92, duration: 60, yoyo: true });
    }
    if (!item.toggle) this.done = true;
    item.action();
    if (item.toggle) this.refresh();
  }

  private select(index: number): void {
    if (index === this.selected && this.buttons[index].hover.visible) return;
    this.selected = index;
    this.buttons.forEach((b, i) => {
      const active = i === index;
      b.hover.setVisible(active);
      b.normal.setAlpha(active ? 0.001 : 1); // continua clicável
      b.text.setColor(active ? COLORS.woodDark : COLORS.cream);
      b.icon?.setTint(colorNumber(active ? COLORS.woodDark : COLORS.cream));
    });
    this.onSelect?.(index);
  }
}

