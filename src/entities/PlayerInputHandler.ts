import 'phaser';
import { PLAYER_NAME_PATTERN } from '../services/ScoreService';
import { FONT, fontSize, isTouch } from '../ui/theme';
import { t } from '../i18n';

/**
 * Campo de nome como <input> HTML comum, posicionado por cima do canvas.
 * Fica dentro do #game, a caixa do canvas, com posição absoluta: coordenada da cena = pixel do
 * #game. Com posição fixa ele seria medido pela janela e ficaria deslocado do painel pela borda
 * que o #game deixa para o recorte da câmera (celular deitado).
 */
export default class PlayerInputHandler {
  private input: HTMLInputElement;
  private onSave: (playerName: string) => void;

  constructor(scene: Phaser.Scene, x: number, y: number, width: number, onSave: (playerName: string) => void) {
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
      border: '4px solid #3b2414',
      background: '#fff7d6',
      color: '#2a170c',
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

    // No celular o foco automático abriria o teclado virtual por cima da tela
    if (!isTouch()) input.focus();

    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') this.submit();
    });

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
    if (this.input.disabled) return;
    const playerName = this.input.value.trim();

    // Mesma validação do ScoreService e do firestore.rules
    if (PLAYER_NAME_PATTERN.test(playerName)) {
      this.onSave(playerName);
    } else {
      alert(t('gameOver.nameInvalid'));
    }
  }

  disableInput(): void {
    this.input.disabled = true;
  }

  removeInput(): void {
    this.input.blur();
    this.input.remove();
  }
}
