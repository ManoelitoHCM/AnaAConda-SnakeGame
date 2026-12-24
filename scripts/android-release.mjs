// Build de release do app Android para a Play Store: npm run android:release
// Gera o .aab (o que vai para a Play Store) e um .apk assinado (para instalar direto ou guardar),
// e copia os dois para release/ com a versão no nome. Para no primeiro erro.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const version = JSON.parse(read('package.json')).version;

function run(command, cwd = root, env = process.env) {
  console.log(`\n> ${command}`);
  const result = spawnSync(command, { cwd, env, stdio: 'inherit', shell: true });
  if (result.status !== 0) {
    console.error(`\nFalhou: ${command}`);
    process.exit(result.status ?? 1);
  }
}

// 1. Conferências antes de gastar tempo com o build.
const problems = [];
if (!existsSync(join(root, 'android', 'keystore.properties'))) {
  problems.push('Falta android/keystore.properties (chave de envio). Veja PLAY_STORE.md.');
}
if (!existsSync(join(root, 'src', 'config', 'serviceAccountKey.json'))) {
  problems.push('Falta src/config/serviceAccountKey.json (configuração do Firebase, fora do Git).');
}
// O app só fala com o Firebase por HTTPS: nada de liberar HTTP no manifesto.
const manifest = read('android/app/src/main/AndroidManifest.xml');
if (/usesCleartextTraffic="true"|networkSecurityConfig/.test(manifest)) {
  problems.push('O AndroidManifest.xml libera HTTP: tire o usesCleartextTraffic.');
}
// Anúncios: o release usa os IDs do jogo no AdMob, nunca os de teste.
const admob = JSON.parse(read('src/config/admob.json'));
const adUnit = /^ca-app-pub-\d+\/\d+$/;
if (!/^ca-app-pub-\d+~\d+$/.test(admob.appId) || !adUnit.test(admob.interstitial) || !adUnit.test(admob.rewarded)) {
  problems.push('Faltam os IDs do AdMob em src/config/admob.json (app, intersticial e vídeo premiado). Veja PLAY_STORE.md.');
}
if (!/^\d+\.\d+\.\d+$/.test(version)) {
  problems.push(`Versão "${version}" fora do formato 1.2.3 (npm version patch|minor|major).`);
}
if (problems.length > 0) {
  console.error('Build de release bloqueado:');
  problems.forEach((problem) => console.error(`- ${problem}`));
  process.exit(1);
}

// 2. Testes, build do jogo, cópia para o projeto Android e build assinado.
run('npm test');
run('npm run build', root, { ...process.env, ADS_ENV: 'release' });
run('npx cap sync android');
// Com o caminho (.\gradlew.bat): alguns terminais do Windows não procuram comandos na pasta atual.
const gradlew = process.platform === 'win32' ? '.\\gradlew.bat' : './gradlew';
run(`${gradlew} bundleRelease assembleRelease`, join(root, 'android'));

// 3. Guarda os arquivos com a versão no nome (release/ fica fora do Git).
const outputs = join(root, 'android', 'app', 'build', 'outputs');
const releaseDir = join(root, 'release');
mkdirSync(releaseDir, { recursive: true });
const aab = join(releaseDir, `ana-conda-${version}.aab`);
const apk = join(releaseDir, `ana-conda-${version}.apk`);
copyFileSync(join(outputs, 'bundle', 'release', 'app-release.aab'), aab);
copyFileSync(join(outputs, 'apk', 'release', 'app-release.apk'), apk);

console.log(`\nPronto (versão ${version}):`);
console.log(`- Play Store: ${aab}`);
console.log(`- Instalar direto: ${apk}`);
console.log('Antes do próximo envio, suba a versão: npm version patch (ou minor/major).');
