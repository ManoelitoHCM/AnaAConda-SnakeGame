import 'phaser';
import { addBackground, addPanel, addText, COLORS, isTouch, makeClickable, relayoutOnResize, uiScale } from '../ui/theme';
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

    addBackground(this, 'bg-day');
    this.add.rectangle(width / 2, height / 2, width, height, 0x0a141e, 0.45);
    addPanel(this, width / 2, height / 2, Math.round(1000 * s), Math.round(480 * s));
    addText(this, width / 2, height / 2 - 180 * s, 'CREDITOS', 32, COLORS.sun, COLORS.wood);

    const creditLines = [
      'Desenvolvido por: Manoelito Holanda',
      'Ferramentas: Phaser, TypeScript, Tiled',
      'Música: Referências do Pixabay',
      'Fonte: Press Start 2P (SIL OFL)',
      'Inspiração: jogo da cobrinha do Nokia',
      'Agradecimentos: terapeuta, família e amigos',
    ];
    creditLines.forEach((line, i) => {
      addText(this, width / 2, height / 2 - 90 * s + i * 44 * s, line, 16, COLORS.cream, COLORS.wood);
    });

    // A Play exige o link da política dentro do app, e no app não há a capa com o rodapé.
    // Onde a lei pede (Europa, alguns estados dos EUA), o app também oferece rever o consentimento dos anúncios.
    const adOptions = needsAdPrivacyOptions();
    const linkY = height / 2 + 185 * s;
    const privacy = addText(this, adOptions ? width / 2 - 220 * s : width / 2, linkY, 'Política de privacidade', 16, COLORS.sun, COLORS.wood);
    makeClickable(privacy, () => {
      window.location.href = isNativeApp ? PRIVACY_URL : '/privacidade.html';
    });
    if (adOptions) {
      const ads = addText(this, width / 2 + 220 * s, linkY, 'Privacidade dos anúncios', 16, COLORS.sun, COLORS.wood);
      makeClickable(ads, showAdPrivacyOptions);
    }

    const back = () => this.scene.start('MainScene');
    makeClickable(addText(this, width / 2, height - 30 * s, isTouch() ? '< VOLTAR' : 'ESC - VOLTAR', 16), back);
    onBack(this, back);
    relayoutOnResize(this);
  }
}
