# App Check do placar

O Firebase App Check faz cada pedido ao placar levar um atestado de que veio do **site** (reCAPTCHA v3) ou do **app Android instalado pela Play** (Play Integrity). Com a exigência ligada, gravações feitas por script, por outro site ou por um APK alterado são recusadas.

O código já está pronto (`src/services/AppCheck.ts`). Enquanto a exigência estiver desligada, nada muda para quem joga: pedido sem atestado passa igual. Por isso a ordem abaixo importa: **ligar a exigência é sempre o último passo**, senão o placar para.

## 1. Site (reCAPTCHA v3)

1. Em <https://www.google.com/recaptcha/admin/create>, crie uma chave **reCAPTCHA v3** (baseada em pontuação). Domínios: `ana-conda-o-jogo.web.app` e `ana-conda-o-jogo.firebaseapp.com`. Se pedir um projeto do Google Cloud, escolha o do Firebase. Anote a **chave do site** e a **chave secreta**.
2. Console do Firebase › **App Check** › aba **Apps** › app da Web › **reCAPTCHA**: cole a **chave secreta** e salve.
3. GitHub › repositório › **Settings › Secrets and variables › Actions** › aba **Variables** › **New repository variable**: nome `RECAPTCHA_SITE_KEY`, valor a **chave do site**. (É variável, não secret: a chave do site vai na página de qualquer jeito.)
4. Junte na `main`. O deploy publica o site já com o App Check.
5. Confira: salve um recorde no site e veja em **App Check › APIs › Cloud Firestore** se aparecem pedidos verificados.

Sem a variável, o build sai sem App Check no site (avisa no console do navegador) e o placar funciona como hoje.

## 2. App Android (Play Integrity)

1. Console do Firebase › **Configurações do projeto** › **Seus apps**: se ainda não existir o app Android, adicione com o pacote `io.github.manoelitohcm.anaconda`. Baixe o `google-services.json` e salve em `android/app/` (fica fora do Git, como o `serviceAccountKey.json`; o `npm run android:release` não roda sem ele).
2. Play Console › app › **Integridade do app** › **Play Integrity API**: vincule ao projeto do Google Cloud do Firebase.
3. Play Console › **Integridade do app** › **Assinatura do app**: copie o **SHA-256 do certificado da chave de assinatura do app** (o do Google, não o da sua chave de envio).
4. Console do Firebase › **Configurações do projeto** › app Android › **Adicionar impressão digital**: cole esse SHA-256.
5. Console do Firebase › **App Check** › **Apps** › app Android › **Play Integrity**: registre.
6. Nova versão: `npm version minor -m "chore: versão %s"` e `npm run android:release`. Envie o `.aab` para o teste interno, instale **pela Play** e salve um recorde.

O APK instalado direto (`adb install`) e o build de debug não passam no Play Integrity: o recorde salva enquanto a exigência estiver desligada, mas sem atestado. Teste pelo teste interno da Play.

## 3. Ligar a exigência (por último)

1. Publique a versão com App Check para todos e espere as pessoas atualizarem. Em **App Check › APIs › Cloud Firestore**, acompanhe as métricas: os pedidos não verificados devem cair perto de zero.
2. Clique em **Aplicar** (Enforce) no Cloud Firestore. Leva alguns minutos para valer.

Depois disso, quem ainda estiver com o app 1.2.1 ou anterior não vê nem salva o placar (a leitura também passa a exigir atestado). Para desfazer, é só desligar a exigência no mesmo lugar.

## Desenvolvimento local

`npm run dev` roda sem App Check. Depois da exigência ligada, o placar local só funciona assim:

```bash
RECAPTCHA_SITE_KEY=chave-do-site npm run dev
```

O SDK mostra um **token de depuração** no console do navegador. Cadastre em **App Check › Apps** › menu do app da Web › **Gerenciar tokens de depuração**. Não compartilhe esse token: ele passa pela exigência.
