import 'phaser';
import ScoreService, { type ScoreEntry } from '../services/ScoreService';
import { addBackground, addPanel, addText, COLORS, fitWidth, relayoutOnResize, uiScale } from '../ui/theme';
import { addBackToMenu } from '../ui/back';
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
    addBackToMenu(this);
    relayoutOnResize(this);

    const innerW = panelW - 96 * s;
    let scores: ScoreEntry[] | null = null;
    try {
      scores = await this.scoreService.getScores();
    } catch (error) {
      console.error('Erro ao buscar o placar:', error);
    }
    if (!loading.active) return; // saiu da tela (ou ela se refez) enquanto carregava

    if (!scores?.length) {
      fitWidth(loading.setText(t(scores ? 'scoreboard.empty' : 'scoreboard.error')), innerW);
      return;
    }
    loading.destroy();

    const left = width / 2 - innerW / 2;
    const right = width / 2 + innerW / 2;
    scores.forEach((entry, i) => {
      const y = top + 130 * s + i * 40 * s;
      const color = i === 0 ? COLORS.sun : COLORS.cream;
      const text = `${i + 1}. ${entry.name.toUpperCase()}`;
      const name = addText(this, left, y, text, 16, color, COLORS.wood).setOrigin(0, 0.5);
      const score = addText(this, right, y, `${entry.score}`, 16, color, COLORS.wood).setOrigin(1, 0.5);
      fitWidth(name, innerW - score.width - 16 * s); // nome longo não encosta nos pontos
    });
  }
}
