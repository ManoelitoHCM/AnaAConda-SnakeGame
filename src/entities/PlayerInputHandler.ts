import 'phaser';
import { PLAYER_NAME_PATTERN } from '../services/ScoreService';
import { COLORS, FONT, fontSize, isTouch } from '../ui/theme';
import { t, type TextKey } from '../i18n';

/**
 * Campo de nome como <input> HTML comum, posicionado por cima do canvas.
 * Fica dentro do #game, a caixa do canvas, com posição absoluta: coordenada da cena = pixel do
 * #game. Com posição fixa ele seria medido pela janela e ficaria deslocado do painel pela borda
 * que o #game deixa para o recorte da câmera (celular deitado).
 */
export default class PlayerInputHandler {
  private input: HTMLInputElement;
  private onSave: (playerName: string) => void;
  private showMessage: (message: TextKey) => void;

  /** onSave recebe o nome já conferido; showMessage mostra embaixo do campo o convite para salvar ou um aviso. */
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    width: number,
    onSave: (playerName: string) => void,
    showMessage: (message: TextKey) => void,
  ) {
    const input = document.createElement('input');
    input.type = 'text';
    input.id = 'playerName';
    input.placeholder = t('gameOver.namePlaceholder');
    input.maxLength = 20;
    input.autocomplete = 'off';
    input.enterKeyHint = 'done';
    Object.assign(input.style, {
      position: 'absolute',
      left: `${x - width / 2}px`,
      top: `${y}px`,
      transform: 'translateY(-50%)',
      zIndex: '5',
      width: `${width}px`,
      boxSizing: 'border-box',
      padding: '10px',
      border: `4px solid ${COLORS.wood}`,
      background: COLORS.cream,
      color: COLORS.woodDark,
      fontFamily: FONT,
      fontSize: fontSize(scene, 18),
      textAlign: 'center',
      textTransform: 'uppercase',
      outline: 'none',
      userSelect: 'text',
      touchAction: 'manipulation',
    });
    // Dentro do mesmo elemento do canvas: em tela cheia só ele aparece
    (scene.game.canvas.parentElement ?? document.body).appendChild(input);
    this.input = input;
    this.onSave = onSave;
    this.showMessage = showMessage;

    // No celular o foco automático abriria o teclado virtual por cima da tela
    if (!isTouch()) input.focus();

    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') this.submit();
      // Quem morreu com W, A, S ou D apertado não escreve "DDDD" no nome
      if (event.repeat && event.key.length === 1) event.preventDefault();
    });

    // O convite para salvar. Se a pessoa volta a digitar, ele toma o lugar do aviso
    const invite = () => showMessage(isTouch() ? 'gameOver.saveTouch' : 'gameOver.save');
    invite();
    input.addEventListener('input', invite);

    // No app, o teclado encolhe a janela (e o canvas) até a borda dele, e com o celular deitado o
    // campo ficaria escondido atrás do teclado. Enquanto a altura visível não alcança o campo, ele
    // sobe para o meio dela; quando o teclado fecha, a altura volta e o campo volta para o painel.
    const onResize = (gameSize: Phaser.Structs.Size) => {
      input.style.top = `${Math.min(y, gameSize.height / 2)}px`;
    };
    scene.scale.on(Phaser.Scale.Events.RESIZE, onResize);

    // Sai da tela junto com a cena
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.scale.off(Phaser.Scale.Events.RESIZE, onResize);
      this.removeInput();
    });
  }

  // Enter no teclado (inclusive o "Ir" do teclado do celular) ou o botão SALVAR
  submit(): void {
    if (this.input.readOnly) return;
    const playerName = this.input.value.trim();

    // No celular o Enter não fecha o teclado, que cobriria a mensagem embaixo do campo
    if (isTouch()) this.input.blur();

    // Mesma validação do ScoreService e do firestore.rules
    if (PLAYER_NAME_PATTERN.test(playerName)) {
      this.onSave(playerName);
    } else {
      // Na própria tela: um alert() tiraria o celular da tela cheia
      this.showMessage(playerName ? 'gameOver.nameInvalid' : 'gameOver.nameEmpty');
    }
  }

  // readOnly, e não disabled: sem o foco no campo, outro Enter durante o "SALVANDO..." apertaria JOGAR DE NOVO
  disableInput(): void {
    this.input.readOnly = true;
  }

  enableInput(): void {
    this.input.readOnly = false;
    if (!isTouch()) this.input.focus();
  }

  removeInput(): void {
    this.input.blur();
    this.input.remove();
  }
}
