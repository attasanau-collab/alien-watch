import { ZoneId } from './types';

export const WORLD_RADIUS = 175;
export const SAVE_STORAGE_KEY = 'alien_watch_awakening_save_v1';

export interface ZoneMeta {
  id: ZoneId;
  name: string;
  thaiName: string;
  subtitle: string;
  center: [number, number];
  radius: number;
  color: string;
  fogColor: string;
  skyTop: string;
  ambientColor: string;
  ambientIntensity: number;
  sunColor: string;
}

export const ZONES: Record<ZoneId, ZoneMeta> = {
  nova_city: {
    id: 'nova_city',
    name: 'NOVA CITY',
    thaiName: 'โนวา ซิตี้',
    subtitle: 'Futuristic Metropolis & Research Hub',
    center: [0, 0],
    radius: 54,
    color: '#00f5d4',
    fogColor: '#09152b',
    skyTop: '#050c1f',
    ambientColor: '#4c79c9',
    ambientIntensity: 0.72,
    sunColor: '#a8e6ff',
  },
  crystal_forest: {
    id: 'crystal_forest',
    name: 'CRYSTAL FOREST',
    thaiName: 'ป่าคริสตัล',
    subtitle: 'Bioluminescent Alien Flora & Energy Spires',
    center: [-82, -55],
    radius: 56,
    color: '#00ff88',
    fogColor: '#072226',
    skyTop: '#04141c',
    ambientColor: '#37b89c',
    ambientIntensity: 0.78,
    sunColor: '#9effd6',
  },
  volcanic_wasteland: {
    id: 'volcanic_wasteland',
    name: 'VOLCANIC WASTELAND',
    thaiName: 'ดินแดนภูเขาไฟ',
    subtitle: 'Scorched Basalt Ridges & Magma Fissures',
    center: [86, -54],
    radius: 56,
    color: '#ff5500',
    fogColor: '#260d09',
    skyTop: '#160604',
    ambientColor: '#cf5c36',
    ambientIntensity: 0.74,
    sunColor: '#ffad70',
  },
  frozen_peak: {
    id: 'frozen_peak',
    name: 'FROZEN PEAK',
    thaiName: 'ยอดเขาน้ำแข็ง',
    subtitle: 'Glacial Caverns & Sub-Zero Ridges',
    center: [-82, 74],
    radius: 56,
    color: '#5ce1ff',
    fogColor: '#0c2036',
    skyTop: '#071526',
    ambientColor: '#7cbce8',
    ambientIntensity: 0.85,
    sunColor: '#d9f4ff',
  },
  alien_ruins: {
    id: 'alien_ruins',
    name: 'ALIEN RUINS',
    thaiName: 'ซากอารยธรรมต่างดาว',
    subtitle: 'Ancient Sanctuary of the Ten Origins',
    center: [82, 76],
    radius: 58,
    color: '#a855f7',
    fogColor: '#130c29',
    skyTop: '#090418',
    ambientColor: '#8b63d9',
    ambientIntensity: 0.72,
    sunColor: '#c9a6ff',
  },
};

export const ZONE_LIST: ZoneMeta[] = Object.values(ZONES);

export const GRAPHICS_PRESETS = {
  LOW: {
    dpr: [0.75, 1] as [number, number],
    shadows: false,
    shadowMapSize: 512,
    bloom: false,
    particleScale: 0.45,
    propDensity: 0.5,
    fogFar: 135,
  },
  MEDIUM: {
    dpr: [1, 1.35] as [number, number],
    shadows: true,
    shadowMapSize: 1024,
    bloom: true,
    particleScale: 0.75,
    propDensity: 0.78,
    fogFar: 175,
  },
  HIGH: {
    dpr: [1, 1.75] as [number, number],
    shadows: true,
    shadowMapSize: 2048,
    bloom: true,
    particleScale: 1,
    propDensity: 1,
    fogFar: 220,
  },
};
