// Build do jogo: o TypeScript vira um bundle só; imagens, músicas e a fonte viram arquivos com hash no nome
const path = require('node:path');
const webpack = require('webpack');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const CopyPlugin = require('copy-webpack-plugin');
const TsconfigPathsPlugin = require('tsconfig-paths-webpack-plugin');

const fromRoot = (...parts) => path.join(__dirname, ...parts);

module.exports = {
  entry: fromRoot('src', 'game.ts'),
  output: {
    path: fromRoot('dist'),
    // Hash no nome: cada deploy gera arquivos novos, então dá para cachear por 1 ano sem servir versão velha
    filename: 'bundle.[contenthash:8].js',
    assetModuleFilename: 'assets/[name].[contenthash:8][ext]',
    clean: true, // limpa o dist antes de cada build
  },
  resolve: {
    extensions: ['.ts', '.js'],
    plugins: [new TsconfigPathsPlugin()], // os atalhos do tsconfig, como @scenes/...
  },
  module: {
    rules: [
      { test: /\.ts$/, exclude: /node_modules/, use: 'ts-loader' },
      // Recursos do webpack 5 (asset modules): o arquivo vai para dist/assets e o import devolve o endereço
      { test: /\.(png|webp|mp3|woff2)$/i, type: 'asset/resource' },
    ],
  },
  plugins: [
    // Chave do site do reCAPTCHA v3 para o App Check (não é segredo: vai na página). No deploy vem da
    // variável RECAPTCHA_SITE_KEY do GitHub; sem ela, o site roda sem App Check (veja APP_CHECK.md).
    new webpack.DefinePlugin({
      'process.env.RECAPTCHA_SITE_KEY': JSON.stringify(process.env.RECAPTCHA_SITE_KEY ?? ''),
    }),
    // O <script> do bundle vai no fim do <body>, depois da capa
    new HtmlWebpackPlugin({ template: fromRoot('index.html'), inject: 'body' }),
    // Arquivos servidos com o nome fixo, sem passar pelo bundle: ícones, imagem de prévia, robots, sitemap, manifesto
    new CopyPlugin({ patterns: [{ from: 'public', to: '.' }] }),
  ],
  // Jogo com músicas e telas cheias: o limite padrão de 244 KB não faz sentido aqui
  performance: {
    maxAssetSize: 3 * 1024 * 1024, // 3 MB
    maxEntrypointSize: 2 * 1024 * 1024, // 2 MB
  },
  // npm run dev: tudo servido da memória, recarregando quando o código ou a capa mudam
  devServer: {
    host: '0.0.0.0', // permite abrir pelo celular na mesma rede Wi-Fi
    allowedHosts: 'all',
    port: 8080,
    hot: true,
    watchFiles: ['src/**/*.ts', 'index.html'],
  },
};
