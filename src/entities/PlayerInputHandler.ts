import { PLAYER_NAME_PATTERN } from '../services/ScoreService';
import { FONT, fontSize } from '../ui/theme';

export default class PlayerInputHandler {
  private inputElement: Phaser.GameObjects.DOMElement;
  private input: HTMLInputElement;

  constructor(scene: Phaser.Scene, x: number, y: number, width: number, onSave: (playerName: string) => void) {
    this.inputElement = scene.add.dom(x, y).createFromHTML(`
      <input type="text" id="playerName" placeholder="SEU NOME" maxlength="20" autocomplete="off"
        style="font-family: ${FONT}; font-size: ${fontSize(scene, 18)}; width: ${width}px; padding: 10px;
               box-sizing: border-box; border: 4px solid #3b2414; background: #fff7d6; color: #2a170c;
               text-align: center; text-transform: uppercase; outline: none;">
    `);
    this.input = this.inputElement.getChildByID('playerName') as HTMLInputElement;
    this.input.focus();

    this.input.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      const playerName = this.input.value.trim();

      // Mesma validação do ScoreService e do firestore.rules
      if (PLAYER_NAME_PATTERN.test(playerName)) {
        onSave(playerName);
      } else {
        alert('Use até 20 caracteres: letras sem acento, números ou hífen.');
      }
    });
  }

  disableInput(): void {
    this.input.disabled = true;
  }

  removeInput(): void {
    this.input.blur();
    this.inputElement.destroy();
  }
}
