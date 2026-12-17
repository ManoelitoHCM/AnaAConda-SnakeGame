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

function run(command, cwd = root) {
  console.log(`\n> ${command}`);
  const result = spawnSync(command, { cwd, stdio: 'inherit', shell: true });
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
// Sem ele, o app sai sem App Check (Play Integrity) e, com a exigência ligada, não salva recordes.
if (!existsSync(join(root, 'android', 'app', 'google-services.json'))) {
  problems.push('Falta android/app/google-services.json (Firebase do app Android, fora do Git). Veja APP_CHECK.md.');
}
// O app só fala com o Firebase por HTTPS: nada de liberar HTTP no manifesto.
const manifest = read('android/app/src/main/AndroidManifest.xml');
if (/usesCleartextTraffic="true"|networkSecurityConfig/.test(manifest)) {
  problems.push('O AndroidManifest.xml libera HTTP: tire o usesCleartextTraffic.');
}
if (!/^\d+\.\d+\.\d+$/.test(version)) {
  problems.push(`Versão "${version}" fora do formato 1.2.3 (npm version patch|minor|major).`);
}
if (problems.length > 0) {
  console.error('Build de release bloqueado:');
  problems.forEach((problem) => console.error(`- ${problem}`));
  process.exit(1);
}

// 2. Build do jogo, cópia para o projeto Android e build assinado.
run('npm run build');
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
