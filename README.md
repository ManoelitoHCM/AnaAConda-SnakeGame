# Ana Conda - O Jogo

Ana Conda é um jogo de estilo arcade desenvolvido em **Phaser** e **TypeScript**, inspirado no clássico jogo da cobrinha. O projeto foi criado para um trabalho acadêmico e oferece uma experiência divertida, com mecânicas de jogo simples e uma trilha sonora imersiva.

O jogo está atualmente hospedado no endereço: 

https://ana-conda-o-jogo.web.app/

## Visão Geral

Neste jogo, você controla **Ana**, a cobra, e precisa coletar maçãs mágicas para crescer e aumentar sua pontuação. A dificuldade aumenta conforme a cobra cresce, e novas mecânicas são introduzidas, como o aparecimento de duas maçãs em níveis mais avançados e a aceleração da cobra.

## Funcionalidades

- **Mecânicas clássicas de Snake**: Mova a cobra usando as teclas direcionais para coletar maçãs e crescer.
- **Aceleração progressiva**: A velocidade da cobra aumenta um pouco a cada maçã e chega ao máximo com 100 maçãs.
- **Modos de jogo**: Clássico (bateu na cerca, acabou), Sem cerca (sai de um lado e volta pelo outro) e Portais (entra num portal e sai no da mesma cor). O modo é escolhido depois de "Iniciar jogo".
- **Música de fundo**: Uma trilha sonora acompanha a jogabilidade, com controles para pausar e desativar.
- **Pausa e retomar**: Pause o jogo pressionando **ESC** e retome pressionando novamente.
- **Tela de Game Over e Scoreboard**: Após uma colisão, a tela de "Game Over" é exibida, com a possibilidade de reiniciar o jogo. O placar permite a visualização dos melhores resultados.
- **Timer de maçãs**: As maçãs têm um tempo de vida limitado e começam a piscar antes de desaparecer.
- **Português e inglês**: o jogo abre no idioma do aparelho e troca no canto do menu. Os textos ficam em `src/i18n/`; `npm test` confere se as duas línguas têm os mesmos textos.
- **Continuar a partida** (só no app Android): ao bater, com 5 pontos ou mais, dá para ver um vídeo e seguir jogando, uma vez por partida.

## Como Jogar

1. **Movimentação**: Use as teclas de seta ou `WASD` para mover a cobra. No celular, use o analógico no canto esquerdo da tela ou deslize o dedo.
2. **Pause**: Pressione **ESC** (no celular, o botão **PAUSE** ou o voltar do Android) para pausar ou retomar o jogo.
3. **Música**: Use o botão **MUSICA** no canto (menu e partida) ou a tecla **M** para ligar/desligar. A escolha fica salva no aparelho.
4. **Objetivo**: Colete o máximo de maçãs possível e alcance a maior pontuação.

## Pré-requisitos

- **Node.js** e **npm** instalados.
- **Phaser** e **TypeScript** configurados no projeto.

## App Android

O jogo também é empacotado como app Android com o **Capacitor** (pasta `android/`): `npm run android:sync` copia o build para o projeto e `npm run android:open` abre no Android Studio. O passo a passo para publicar na Play Store está em [PLAY_STORE.md](PLAY_STORE.md).

## Créditos

**Desenvolvido por**: Manoelito Holanda  
**Ferramentas**: Phaser, TypeScript, Tiled  
**Inspiração**: Jogo da cobrinha clássico dos celulares Nokia  
**Ponto de partida**: o projeto nasceu do esqueleto Phaser + TypeScript de Níckolas Da Silva ([nawarian](https://github.com/nawarian)), sob a GPL-3.0; o código que veio dele foi reescrito em dezembro de 2026

## Licença

GPL-3.0 (`LICENSE.md`), com uma permissão adicional (`LICENSE-EXCEPTION.md`) para o app Android usar as bibliotecas fechadas do Google: os anúncios do AdMob, a janela de consentimento e as compras pela Play.
