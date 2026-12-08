import type { CapacitorConfig } from '@capacitor/cli';

/**
 * App Android que empacota o build web (dist/). O appId é o nome do pacote na Play Store:
 * depois do primeiro envio, não pode mais mudar.
 */
const config: CapacitorConfig = {
  appId: 'io.github.manoelitohcm.anaconda',
  appName: 'Ana Conda',
  webDir: 'dist',
  android: {
    // O jogo não usa WebView de depuração em produção; o build de debug continua depurável
    webContentsDebuggingEnabled: false,
  },
};

export default config;
