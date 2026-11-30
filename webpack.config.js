const path = require('path');
const htmlPlugin = require('html-webpack-plugin');
const TsconfigPathsPlugin = require('tsconfig-paths-webpack-plugin');

const htmlPluginCfg = new htmlPlugin({
  template: path.resolve(__dirname, 'index.html'),
  filename: 'index.html',
  inject: 'body',
});

const tsconfigPathsPluginCfg = new TsconfigPathsPlugin();

module.exports = {
  entry: './src/game.ts',
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: 'bundle.js',
  },
  module: {
    rules: [
      {
        test: /\.(mp3|wav)$/,
        use: {
          loader: 'file-loader',
          options: {
            name: 'assets/[name].[ext]',
          },
        },
      },
      {
        test: /\.(png|jpe?g|svg)/i,
        loader: 'file-loader',
        options: {
          name: 'assets/[name].[ext]', // Garante que os arquivos de imagem sejam salvos em `dist/assets`
        },
      },
      {
        test: /\.ts$/,
        include: path.resolve(__dirname, 'src'),
        loader: 'ts-loader',
      },
    ],
  },
  plugins: [htmlPluginCfg],
  // Jogo com músicas e telas cheias: o limite padrão de 244 KB não faz sentido aqui
  performance: {
    maxAssetSize: 3 * 1024 * 1024, // 3 MB
    maxEntrypointSize: 2 * 1024 * 1024, // 2 MB
  },
  devServer: {
    static: path.resolve(__dirname, './dist'),
    host: 'localhost',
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
