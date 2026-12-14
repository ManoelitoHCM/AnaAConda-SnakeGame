// Imagens, músicas e a fonte: o webpack põe cada arquivo no build com hash no nome,
// e o import devolve o endereço dele (ver webpack.config.js). O JSON do mapa vem do resolveJsonModule.
declare module '*.png' {
  const url: string;
  export default url;
}

declare module '*.webp' {
  const url: string;
  export default url;
}

declare module '*.mp3' {
  const url: string;
  export default url;
}

declare module '*.woff2' {
  const url: string;
  export default url;
}
