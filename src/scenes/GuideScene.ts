import 'phaser';
import { POWER_UPS } from '../game/powerUps';
import { skinTextureKey } from '../game/skins';
import { addBackground, addPanel, addText, COLORS, isTouch, makeClickable, relayoutOnResize, uiScale } from '../ui/theme';
import { onBack } from '../ui/back';
import { getControlSide } from '../services/ProgressService';

interface GuideRow {
  texture: string;
  frame: number;
  name: string;
  description: string;
  trap: boolean;
}

/** Guia: controles do aparelho atual e o que cada fruta faz. */
export default class GuideScene extends Phaser.Scene {
  constructor() {
    super('GuideScene');
  }

  create(): void {
    const { width, height } = this.scale;
    const s = uiScale(this);
    const cx = width / 2;
    const cy = height / 2;

    addBackground(this, 'bg-day');
    this.add.rectangle(cx, cy, width, height, 0x0a141e, 0.45);
    addPanel(this, cx, cy, Math.round(1120 * s), Math.round(620 * s));
    addText(this, cx, cy - 265 * s, 'COMO JOGAR', 28, COLORS.sun, COLORS.wood);

    // Controles: mostra os do aparelho em uso.
    // (Sem acentos nos textos: na fonte pixel as maiúsculas acentuadas ficam estranhas)
    const controls = isTouch()
      ? [`MOVER: ANALOGICO NA ${getControlSide() === 'left' ? 'ESQUERDA' : 'DIREITA'} OU DESLIZE`, 'PAUSE E SOM: ICONES NO CANTO. LADO: OPCOES']
      : ['MOVER: SETAS OU W A S D', 'PAUSAR: ESC   MUSICA: M'];
    controls.forEach((line, i) => addText(this, cx, cy - 200 * s + i * 34 * s, line, 12, COLORS.cream, COLORS.wood));

    addText(this, cx, cy - 115 * s, 'FRUTAS (APARECEM CONFORME VOCE PONTUA)', 12, COLORS.sun, COLORS.wood);

    const rows: GuideRow[] = [
      { texture: skinTextureKey('ana'), frame: 15, name: 'MACA', description: '+1 PONTO E A COBRA CRESCE', trap: false },
      ...POWER_UPS.map((p) => ({
        texture: 'fruits',
        frame: p.frame,
        name: p.trap ? `${p.name} (ARMADILHA)` : p.name,
        description: `${p.description}\n${p.unlockAt > 0 ? `A PARTIR DE ${p.unlockAt} PONTOS` : 'DESDE O INICIO'}`,
        trap: p.trap,
      })),
    ];

    // Duas colunas: 4 à esquerda, 3 à direita
    const icon = Math.round(44 * s);
    const rowH = 82 * s;
    const colWidth = 520 * s;
    rows.forEach((row, i) => {
      const col = i < 4 ? 0 : 1;
      const x = cx - 520 * s + col * 540 * s;
      const y = cy - 60 * s + (i % 4) * rowH;

      this.add.image(x + icon / 2, y, row.texture, row.frame).setDisplaySize(icon, icon);
      const textX = x + icon + 16 * s;
      addText(this, textX, y - 14 * s, row.name, 12, row.trap ? COLORS.orange : COLORS.sun, COLORS.wood).setOrigin(0, 0.5);
      addText(this, textX, y + 4 * s, row.description, 8, COLORS.cream, COLORS.wood)
        .setFontSize(s >= 0.8 ? 12 : 8) // texto corrido: tamanho menor que o padrão da escala
        .setOrigin(0, 0)
        .setAlign('left')
        .setLineSpacing(6)
        .setWordWrapWidth(colWidth - icon - 16 * s);
    });

    const back = () => this.scene.start('MainScene');
    makeClickable(addText(this, cx, height - 30 * s, isTouch() ? '< VOLTAR' : 'ESC - VOLTAR', 16), back);
    onBack(this, back);
    relayoutOnResize(this);
  }
}
