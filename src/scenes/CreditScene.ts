import 'phaser';
import { addBackground, addPanel, addText, COLORS, fontSize, isTouch, makeClickable, relayoutOnResize, uiScale } from '../ui/theme';
import { onBack } from '../ui/back';
import { isNativeApp } from '../native/app';
import { needsAdPrivacyOptions, showAdPrivacyOptions } from '../services/AdService';

// No app, a política abre no navegador do celular: o Capacitor manda para fora todo endereço que não é
// do próprio app, e o jogo continua aberto por trás. No site, é a página public/privacidade.html.
const PRIVACY_URL = 'https://ana-conda-o-jogo.web.app/privacidade.html';

export default class CreditsScene extends Phaser.Scene {
  constructor() {
    super('CreditsScene');
  }

  create(): void {
    const { width, height } = this.scale;
    const s = uiScale(this);
    const cx = width / 2;
    const cy = height / 2;

    addBackground(this, 'bg-day');
    this.add.rectangle(cx, cy, width, height, 0x0a141e, 0.45);

    // Quadro: 1000x480 na escala da tela, maior no celular (lá as letras arredondam para cima)
    // e sempre deixando espaço para o VOLTAR embaixo
    const panelW = Math.round(Math.min(width * 0.92, Math.max(1000 * s, width * 0.85)));
    const panelH = Math.round(Math.min(height * 0.8, Math.max(480 * s, height * 0.7)));
    addPanel(this, cx, cy, panelW, panelH);

    // Margem interna: os cantos do quadro têm 24 px e não diminuem com a tela
    const pad = Math.round(Math.max(32, 40 * s));
    const innerW = panelW - 2 * pad;
    const top = cy - panelH / 2 + pad;
    const bottom = cy + panelH / 2 - pad;
    const gap = Math.round(16 * s);

    const title = addText(this, cx, top, 'CREDITOS', 32, COLORS.sun, COLORS.wood).setOrigin(0.5, 0);

    // A Play exige o link da política dentro do app, e no app não há a capa com o rodapé.
    // Onde a lei pede (Europa, alguns estados dos EUA), o app também oferece rever o consentimento dos anúncios.
    const links = [addText(this, cx, bottom, 'Política de privacidade', 16, COLORS.sun, COLORS.wood).setOrigin(0.5, 1)];
    makeClickable(links[0], () => {
      window.location.href = isNativeApp ? PRIVACY_URL : '/privacidade.html';
    });
    if (needsAdPrivacyOptions()) {
      const ads = addText(this, cx, bottom, 'Privacidade dos anúncios', 16, COLORS.sun, COLORS.wood).setOrigin(0.5, 1);
      makeClickable(ads, showAdPrivacyOptions);
      links.push(ads);
    }
    // Lado a lado se couberem; senão, um embaixo do outro
    const linksTop = this.placeLinks(links, cx, bottom, innerW, gap);

    // Texto dos créditos no espaço que sobra entre o título e os links: quebra as linhas na largura
    // do quadro e, se ainda não couber na altura, diminui o espaço entre linhas e depois a letra
    const creditLines = [
      'Desenvolvido por: Manoelito Holanda',
      'Ferramentas: Phaser, TypeScript, Tiled',
      'Música: Referências do Pixabay',
      'Fonte: Press Start 2P (SIL OFL)',
      'Inspiração: jogo da cobrinha do Nokia',
      'Agradecimentos: terapeuta, família e amigos',
    ];
    const areaTop = title.y + title.height + gap;
    const areaH = linksTop - gap - areaTop;
    const body = addText(this, cx, 0, creditLines.join('\n'), 16, COLORS.cream, COLORS.wood).setWordWrapWidth(innerW);
    fit: for (let px = parseInt(fontSize(this, 16), 10); px >= 8; px -= 8) {
      for (const spacing of [px, px / 2, px / 4]) {
        body.setFontSize(px).setLineSpacing(Math.max(2, Math.round(spacing)));
        if (body.height <= areaH) break fit;
      }
    }
    body.setY(areaTop + areaH / 2);

    const back = () => this.scene.start('MainScene');
    makeClickable(addText(this, cx, height - 30 * s, isTouch() ? '< VOLTAR' : 'ESC - VOLTAR', 16), back);
    onBack(this, back);
    relayoutOnResize(this);
  }

  // Posiciona os links no rodapé do quadro e devolve onde o primeiro deles começa (topo)
  private placeLinks(links: Phaser.GameObjects.Text[], cx: number, bottom: number, innerW: number, gap: number): number {
    const sideBySide = links.reduce((sum, l) => sum + l.width, 0) + gap * 2 * (links.length - 1) <= innerW;
    if (sideBySide && links.length === 2) {
      const spacing = (links[0].width + links[1].width) / 2 + gap * 2;
      links[0].setX(cx - spacing / 2);
      links[1].setX(cx + spacing / 2);
      return bottom - Math.max(links[0].height, links[1].height);
    }
    let y = bottom;
    for (const link of [...links].reverse()) {
      link.setWordWrapWidth(innerW).setY(y);
      y -= link.height + gap / 2;
    }
    return y + gap / 2;
  }
}
