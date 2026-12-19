# Publicar o Ana Conda na Play Store

O jogo vira app Android pelo **Capacitor**: o mesmo build web (`dist/`) roda dentro de um WebView, na pasta `android/`. O código do app já está pronto. O que está aqui é feito à mão, uma vez (conta, chave e ficha da loja) ou a cada versão (build e envio).

## O que o app faz diferente do site

- Abre direto no menu, deitado e em tela cheia (modo imersivo: um deslize na borda mostra as barras do sistema por alguns segundos). Sem a capa do site e sem o aviso "gire o celular".
- **Botão voltar do Android** = ESC: pausa a partida, continua, volta ao menu. No menu, o app vai para segundo plano.
- Foi para outro app (ou chegou uma ligação): a partida pausa e o som para na hora.
- Analógico no canto esquerdo da tela (também no site, em tela de toque).
- **Sem Firebase Analytics**: o app só usa o login anônimo e o placar (veja "Segurança dos dados").
- **Sem anúncios desde a 1.2.1.** A 1.1.0 e a 1.2.0 tinham um intersticial do AdMob ao sair do fim de jogo, mas o build de release fechava ao abrir: o SDK traz o WorkManager, e o R8 tirava o construtor do banco dele ("Failed to create an instance of androidx.work.impl.WorkDatabase"). Para voltar com os anúncios, desfaça o commit "fix: tira o AdMob do app, que fechava ao abrir" (`git revert`) e ponha em `android/app/proguard-rules.pro` a regra `-keep class * extends androidx.room.RoomDatabase { <init>(); }`; teste o APK de release no emulador antes de enviar.

Esse código fica em `src/native/app.ts`, `src/ui/back.ts`, `src/ui/Joystick.ts`, `src/services/AdService.ts` e `android/app/src/main/java/.../MainActivity.java`.

## 1. Rodar no celular ou no emulador

```bash
npm run android:sync          # build do jogo + cópia para android/
npm run android:open          # abre no Android Studio (Run ▶ instala no aparelho)
```

Sem o Android Studio: `cd android && gradlew assembleDebug` e `adb install -r app/build/outputs/apk/debug/app-debug.apk`. Na primeira vez, o Gradle precisa do `android/local.properties` com `sdk.dir=C:/Users/<você>/AppData/Local/Android/Sdk` (o Android Studio cria sozinho ao abrir o projeto; fica fora do Git).

O build precisa do `src/config/serviceAccountKey.json` (configuração web do Firebase, fora do Git), como o site.

## 2. Conta no Play Console (uma vez)

- A mesma conta de desenvolvedor do Meu Cofrinho: a taxa de US$ 25 é paga uma vez só.
- Contas pessoais novas precisam de um **teste fechado com pelo menos 12 testadores, por 14 dias seguidos**, antes de liberar a produção. A regra vale **por app**, mas os mesmos testadores servem para os dois.

## 3. Chave de envio (uma vez, e nunca perder)

O Google assina o app que chega aos celulares (Play App Signing). Você guarda só a **chave de envio**, que prova que o `.aab` veio de você. Uma chave por app.

```bash
keytool -genkeypair -v -keystore C:/Users/<você>/chaves/ana-conda-upload.jks -alias upload -keyalg RSA -keysize 4096 -validity 10000
```

- O `keytool` vem com o JDK (o do Android Studio fica em `C:\Program Files\Android\Android Studio\jbr\bin`).
- Guarde o `.jks` **fora do repositório**, com cópia num lugar seguro; as senhas vão para o gerenciador de senhas.
- Crie `android/keystore.properties` com as quatro linhas abaixo (no caminho, use barras normais `/`). Esse arquivo, os `.jks` e a pasta `release/` estão no `.gitignore`.

  ```properties
  storeFile=C:/Users/<você>/chaves/ana-conda-upload.jks
  storePassword=senha-do-arquivo
  keyAlias=upload
  keyPassword=senha-da-chave
  ```

## 4. Versão e build de release (a cada envio)

A versão vem do `"version"` do `package.json`: `1.0.0` vira `versionName 1.0.0` e `versionCode 10000`. A Play recusa um `versionCode` repetido, então suba a versão antes de cada envio:

```bash
npm version patch            # 1.0.0 → 1.0.1 (minor: 1.1.0; major: 2.0.0)
npm run android:release
```

O `android:release` confere a chave, a configuração do Firebase, o manifesto sem HTTP e a versão; faz o build, o `cap sync` e o `gradlew bundleRelease assembleRelease`; e deixa em `release/`:
- `ana-conda-<versão>.aab`, que vai para a Play Store;
- `ana-conda-<versão>.apk`, assinado, para instalar direto no celular.

Para testar o APK de release, desinstale antes o de debug (as assinaturas são diferentes; os recordes salvos no aparelho se perdem):

```bash
adb uninstall io.github.manoelitohcm.anaconda
adb install release/ana-conda-1.0.0.apk
```

O nome do pacote, `io.github.manoelitohcm.anaconda` (`capacitor.config.ts`), **não muda mais** depois do primeiro envio.

**AdMob (fora do app desde a 1.2.1):** os IDs do jogo ficaram no histórico do Git (`src/config/admob.json`, apagado no mesmo commit). O `public/app-ads.txt` continua no site, porque o AdMob confere a conta por ele. Nunca toque nos anúncios de verdade do próprio jogo: a Google trata como clique inválido e pode bloquear a conta.

Ícone e abertura saem de `resources/` (a maçã do `public/icon-512.png`, sobre o verde `#14261a`). Mudou o desenho: `npm run android:assets`.

## 5. Antes do primeiro envio

- [x] **Política de privacidade**: `public/privacidade.html`, no ar em https://ana-conda-o-jogo.web.app/privacidade.html depois do merge na `main`. O jogo também a abre em Créditos (a Play exige o link dentro do app). Mudou o que o jogo coleta (anúncios, por exemplo)? Atualize a página e a data da versão.
- [ ] **Licenças** das imagens (`fruits.png`, `terrain_tiles_v2.png`, `bg-day.webp`, `bg-dusk.webp`, as da interface e das cobras): na loja, o jogo é distribuído; confirme que cada uma permite.
- [ ] **Teste no celular** com o APK de release: salvar um recorde (testa o login anônimo dentro do app), som, analógico, voltar, sair e voltar no meio da partida, e Créditos › Política de privacidade (abre no navegador do celular; voltar retorna ao jogo).

## 6. Ficha da loja (uma vez)

No Play Console: **Criar app** → nome "Ana Conda: Jogo da Cobrinha", português (Brasil), **jogo**, gratuito.

- **Descrição curta** (até 80): *Jogo da cobrinha em pixel art com frutas especiais, 5 cobras e ranking online.*
- **Descrição completa** (rascunho; sem "Nokia", que é marca de outra empresa):

  > Ana Conda é o jogo da cobrinha em pixel art: guie a Ana, coma as frutas e cresça sem bater na parede nem no próprio corpo.
  >
  > Frutas especiais aparecem conforme você pontua: o mirtilo deixa a cobra mais lenta, a carambola dá pontos em dobro, o kiwi encolhe a cobra e a uva deixa atravessar o próprio corpo. Cuidado com as armadilhas: a pimenta acelera (mas os pontos valem 1,5×) e a fruta podre inverte os controles.
  >
  > Bata recordes para liberar novas cobras (Coral, Píton, Naja e Albina) e salve seu recorde no placar online com um apelido.
  >
  > Controles: analógico no canto esquerdo ou deslize o dedo na tela. Sem cadastro: é abrir e jogar.
  >
  > Código aberto (GPL-3.0): https://github.com/ManoelitoHCM/AnaAConda-SnakeGame

- **Categoria:** Jogos › Arcade.
- **Ícone 512×512:** `store/icon-512.png`.
- **Imagem de destaque 1024×500:** `store/feature-graphic.png`.
- **Capturas de tela** (1920×1080, deitadas): `store/screenshots/` (menu, partida com o analógico, escolha da cobra, como jogar).
- **E-mail de contato:** `mhcm.dev@gmail.com` (o mesmo do Meu Cofrinho). **Política de privacidade:** https://ana-conda-o-jogo.web.app/privacidade.html.
- O link do código na descrição é o que a GPL pede a quem distribui o app.

## 7. Conteúdo do app (uma vez)

- **Acesso ao app:** tudo funciona sem login.
- **Anúncios:** **não** desde a 1.2.1, que tirou o AdMob (a 1.1.0 e a 1.2.0 tinham). Ao enviar a 1.2.1, marque "não" em Anúncios e no **ID de publicidade** (a permissão `AD_ID` saiu com o SDK) e tire da "Segurança dos dados" o que só o AdMob coletava (abaixo).
- **Classificação de conteúdo:** questionário de jogo, sem violência. O placar mostra apelidos digitados por outros jogadores: responda que há conteúdo de usuários visível a outros (só o apelido, até 20 letras, números ou hífen; sem chat).
- **Público-alvo:** 13 anos ou mais; o jogo não é feito para crianças (sair da categoria infantil evita as regras da política Famílias).
- **Segurança dos dados:**
  - Coletados, e só quando a pessoa **salva um recorde** (portanto opcionais, não efêmeros): o apelido (**Informações pessoais › Nome**: a Google põe apelido em Nome), o id anônimo do login do Firebase (**Informações pessoais › IDs do usuário**) e a pontuação (**Atividade no app › Outras ações**, jogabilidade). Finalidade: funcionalidade do app (o placar). Nada é compartilhado: o Firebase guarda os dados por conta do jogo, e o apelido aparecer no placar é o que a pessoa escolheu ao salvar.
  - **Só com o AdMob (1.1.0 e 1.2.0; não vale para a 1.2.1):** o SDK coleta sozinho, de todos, e compartilha com o Google para publicidade: o endereço IP (**Local aproximado**), o ID de publicidade e o do conjunto de apps (**IDs do dispositivo ou outros**), as interações com os anúncios (**Atividade no app › Interações com o app**) e dados de diagnóstico (**Informações e desempenho do app › Diagnóstico**). Finalidades: publicidade, análise e prevenção de fraudes. Confira a lista na página de divulgação de dados do SDK dos anúncios do Google antes de enviar.
  - O progresso (cobras liberadas, recorde local) fica só no aparelho.
  - Criptografia em trânsito: sim (HTTPS).
  - Exclusão: a pedido, pelo e-mail de contato; explique na política de privacidade.

## 8. Teste fechado → produção

1. **Testes → Teste fechado → Criar faixa**, com os testadores por lista de e-mails ou Grupo do Google.
2. **Criar versão:** envie o `.aab`, escreva as notas da versão e publique na faixa.
3. Mande o **link de participação** aos testadores; cada um aceita e instala pela Play Store.
4. Com **14 dias seguidos e 12 ou mais testadores**, o Play Console libera **Solicitar acesso à produção**.
5. Aprovado: crie a versão de produção (pode promover a do teste fechado).

## 9. CI/CD automático no GitHub Actions

O workflow [playstore.yml](.github/workflows/playstore.yml) gera o `.aab`/`.apk` assinado via `npm run android:release` e envia o `.aab` para a Play Store:
- **Automático:** ao enviar uma tag `v*` (`npm version patch && git push --follow-tags`), publica na faixa `internal`.
- **Manual:** na aba **Actions → Deploy Play Store → Run workflow**, você escolhe a faixa (`internal`, `alpha`, `beta` ou `production`) e o status (`completed` ou `draft`).

### Secrets necessários no GitHub (`Settings → Secrets and variables → Actions`)

- `FIREBASE_WEB_CONFIG`: já usado pelo workflow do site.
- `ANDROID_KEYSTORE_BASE64`: conteúdo do seu `.jks` em base64 (no PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\caminho\para\ana-conda-upload.jks")) | Set-Clipboard`).
- `ANDROID_KEYSTORE_PASSWORD`: senha do arquivo `.jks` (`storePassword`).
- `ANDROID_KEY_ALIAS`: alias da chave (`keyAlias`, ex.: `upload`).
- `ANDROID_KEY_PASSWORD`: senha da chave (`keyPassword`).
- `PLAY_STORE_SERVICE_ACCOUNT`: JSON da conta de serviço do Google Cloud com a API **Google Play Android Developer API** ativada e permissão **Gerenciar versões** no Play Console (em *Usuários e permissões*).

> [!NOTE]
> A **primeira** versão de um app novo precisa ser enviada manualmente pelo Play Console antes da API aceitar envios automáticos. Enquanto o app ainda estiver em rascunho na loja, use `status: draft` ao rodar manualmente.
