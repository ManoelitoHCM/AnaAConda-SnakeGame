// Deixa o Node rodar os .ts do jogo sem o webpack (npm test): acha os arquivos sem extensão, e troca o
// Phaser e as imagens por um módulo vazio. Os testes são da lógica; nada é desenhado.
import { registerHooks } from 'node:module';

const VAZIO = 'data:text/javascript,export default ""';

registerHooks({
  resolve(nome, contexto, seguir) {
    if (nome === 'phaser' || /\.(png|webp|mp3|woff2)$/.test(nome)) return { url: VAZIO, shortCircuit: true };
    if (nome.endsWith('.json')) return { ...seguir(nome, contexto), importAttributes: { type: 'json' } };
    if (!nome.startsWith('.') || /\.\w+$/.test(nome)) return seguir(nome, contexto);
    try {
      return seguir(`${nome}.ts`, contexto);
    } catch {
      return seguir(`${nome}/index.ts`, contexto);
    }
  },
});
