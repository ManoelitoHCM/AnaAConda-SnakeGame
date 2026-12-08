const path = require('path');
const htmlPlugin = require('html-webpack-plugin');
const TsconfigPathsPlugin = require('tsconfig-paths-webpack-plugin');
const CopyPlugin = require('copy-webpack-plugin');

const htmlPluginCfg = new htmlPlugin({
  template: path.resolve(__dirname, 'index.html'),
  filename: 'index.html',
  inject: 'body',
});

const tsconfigPathsPluginCfg = new TsconfigPathsPlugin();

// Arquivos servidos com o nome fixo, sem passar pelo bundle: ícones, imagem de prévia, robots, sitemap, manifesto
const copyPluginCfg = new CopyPlugin({ patterns: [{ from: 'public', to: '.' }] });

module.exports = {
  entry: './src/game.ts',
  output: {
    path: path.resolve(__dirname, 'dist'),
    // Hash no nome: cada deploy gera arquivos novos, então dá para cachear por 1 ano sem servir versão velha
    filename: 'bundle.[contenthash:8].js',
    clean: true, // limpa o dist antes de cada build
  },
  module: {
    rules: [
      {
        test: /\.(mp3|wav)$/,
        use: {
          loader: 'file-loader',
          options: {
            name: 'assets/[name].[contenthash:8].[ext]',
          },
        },
      },
      {
        test: /\.(png|jpe?g|svg|webp|woff2)$/i,
        loader: 'file-loader',
        options: {
          name: 'assets/[name].[contenthash:8].[ext]',
        },
      },
      {
        test: /\.ts$/,
        include: path.resolve(__dirname, 'src'),
        loader: 'ts-loader',
      },
    ],
  },
  plugins: [htmlPluginCfg, copyPluginCfg],
  // Jogo com músicas e telas cheias: o limite padrão de 244 KB não faz sentido aqui
  performance: {
    maxAssetSize: 3 * 1024 * 1024, // 3 MB
    maxEntrypointSize: 2 * 1024 * 1024, // 2 MB
  },
  devServer: {
    static: path.resolve(__dirname, './dist'),
    host: '0.0.0.0', // permite abrir pelo celular na mesma rede Wi-Fi
    allowedHosts: 'all',
    port: 8080,
    open: false,
    hot: true,
    watchFiles: ['src/**/*.ts', 'index.html'],
  },
  resolve: {
    extensions: ['.ts', '.js'],
    plugins: [tsconfigPathsPluginCfg],
  },
};
