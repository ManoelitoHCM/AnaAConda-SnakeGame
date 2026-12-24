// Capa do jogo (o <main id="cover"> do index.html): mostra o que é o jogo e o botão Jogar.
// O toque em Jogar é a interação que o navegador exige para liberar áudio e tela cheia.

import { isNativeApp } from '../native/app';
import { isTouch } from './theme';

let played: Promise<void> | null = null;

/** Resolve quando o jogador toca em Jogar (ou aperta Enter/Espaço com a capa aberta). */
export function waitForPlay(): Promise<void> {
  if (!played) played = new Promise((resolve) => listen(resolve));
  return played;
}

function listen(resolve: () => void): void {
  const cover = document.getElementById('cover');
  const button = cover?.querySelector<HTMLButtonElement>('.play');
  // Sem capa na página (outro index.html) ou no app Android, que já abre em tela cheia, na horizontal
  // e com o áudio liberado: começa direto
  if (!cover || !button || isNativeApp) {
    if (cover) cover.hidden = true;
    resolve();
    return;
  }

  const play = () => {
    if (cover.hidden) return;
    cover.hidden = true;
    document.removeEventListener('keyup', onKeyUp);
    if (isTouch()) enterFullscreen();
    resolve();
  };

  // Clique, toque, leitor de tela ou o Enter com o botão em foco. Essa mesma tecla não aciona o menu do
  // jogo, que se abre depois dela e ignora a repetição de uma tecla segurada.
  button.addEventListener('click', play);
  button.disabled = false; // nasce apagado no index.html

  // Enter ou Espaço em qualquer lugar da capa, menos num link do rodapé, que abre a página dele
  const onKeyUp = (event: KeyboardEvent) => {
    if (event.target instanceof HTMLAnchorElement) return;
    if (event.key === 'Enter' || event.key === ' ') play();
  };
  document.addEventListener('keyup', onKeyUp);
}

// Celular: tela cheia e, onde o navegador permite (Android), trava na horizontal.
// No iPhone a trava não existe; lá vale o aviso "gire o celular".
function enterFullscreen(): void {
  const game = document.getElementById('game');
  if (!game?.requestFullscreen || document.fullscreenElement) return;
  game
    .requestFullscreen()
    .then(() => (screen.orientation as any)?.lock?.('landscape'))
    .catch(() => {});
}
