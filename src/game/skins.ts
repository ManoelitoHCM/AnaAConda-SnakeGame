import ana from '../assets/images/skins/snake-ana.png';
import coral from '../assets/images/skins/snake-coral.png';
import piton from '../assets/images/skins/snake-piton.png';
import naja from '../assets/images/skins/snake-naja.png';
import albina from '../assets/images/skins/snake-albina.png';

export interface Skin {
  id: string;
  name: string;
  image: string;
  unlockScore: number; // recorde necessário para liberar
}

// Todas as folhas de sprite têm o mesmo layout; só mudam as cores
export const SKINS: Skin[] = [
  { id: 'ana', name: 'ANA', image: ana, unlockScore: 0 },
  { id: 'coral', name: 'CORAL', image: coral, unlockScore: 10 },
  { id: 'piton', name: 'PITON', image: piton, unlockScore: 25 },
  { id: 'naja', name: 'NAJA', image: naja, unlockScore: 50 },
  { id: 'albina', name: 'ALBINA', image: albina, unlockScore: 80 },
];

export const skinTextureKey = (id: string) => `snake-${id}`;
