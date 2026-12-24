import ana from '../assets/images/skins/snake-ana.png';
import coral from '../assets/images/skins/snake-coral.png';
import piton from '../assets/images/skins/snake-piton.png';
import naja from '../assets/images/skins/snake-naja.png';
import albina from '../assets/images/skins/snake-albina.png';

export type SkinId = 'ana' | 'coral' | 'piton' | 'naja' | 'albina';

// O nome de cada cobra fica nos arquivos de idioma (src/i18n), em skins.<id>
export interface Skin {
  id: SkinId;
  image: string;
  unlockScore: number; // recorde necessário para liberar
}

// Todas as folhas de sprite têm o mesmo layout; só mudam as cores
export const SKINS: Skin[] = [
  { id: 'ana', image: ana, unlockScore: 0 },
  { id: 'coral', image: coral, unlockScore: 10 },
  { id: 'piton', image: piton, unlockScore: 25 },
  { id: 'naja', image: naja, unlockScore: 50 },
  { id: 'albina', image: albina, unlockScore: 80 },
];

export const skinTextureKey = (id: string) => `snake-${id}`;

// A maçã fica na folha de cada cobra
export const APPLE_FRAME = 15;
