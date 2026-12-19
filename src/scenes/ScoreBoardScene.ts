import 'phaser';
import ScoreService from '../services/ScoreService';
import { addBackground, addPanel, addText, COLORS, isTouch, makeClickable, relayoutOnResize, uiScale } from '../ui/theme';
import { onBack } from '../ui/back';
import { t } from '../i18n';

export default class ScoreBoardScene extends Phaser.Scene {
  private scoreService: ScoreService;

  constructor() {
    super('ScoreBoardScene');
    this.scoreService = new ScoreService();
  }

  async create(): Promise<void> {
    const { width, height } = this.scale;
    const s = uiScale(this);

    addBackground(this, 'bg-day');
    this.add.rectangle(width / 2, height / 2, width, height, 0x0a141e, 0.45);

    const panelW = Math.round(620 * s);
    const panelH = Math.round(560 * s);
    const top = height / 2 - panelH / 2;
    addPanel(this, width / 2, height / 2, panelW, panelH);
    addText(this, width / 2, top + 60 * s, t('scoreboard.title'), 32, COLORS.sun, COLORS.wood);

    const loading = addText(this, width / 2, height / 2, t('common.loading'), 16, COLORS.cream, COLORS.wood);
    const back = () => this.scene.start('MainScene');
    makeClickable(addText(this, width / 2, height - 30 * s, t(isTouch() ? 'common.backTouch' : 'common.back'), 16), back);
    onBack(this, back);
    relayoutOnResize(this);

    const scores = await this.scoreService.getScores();
    if (!this.sys.isActive()) return; // saiu da tela enquanto carregava
    loading.destroy();

    if (scores.length === 0) {
      addText(this, width / 2, height / 2, t('scoreboard.empty'), 16, COLORS.cream, COLORS.wood);
      return;
    }

    const left = width / 2 - panelW / 2 + 48 * s;
    const right = width / 2 + panelW / 2 - 48 * s;
    scores.forEach((entry, i) => {
      const y = top + 130 * s + i * 40 * s;
      const color = i === 0 ? COLORS.sun : COLORS.cream;
      addText(this, left, y, `${i + 1}. ${entry.name.toUpperCase()}`, 16, color, COLORS.wood).setOrigin(0, 0.5);
      addText(this, right, y, `${entry.score}`, 16, color, COLORS.wood).setOrigin(1, 0.5);
    });
  }
}
