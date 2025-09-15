
export type ObjectShape = 'sphere' | 'triangle' | 'square' | 'rhomboid';
export type ObjectType = 'glass' | 'planet' | 'llm-image' | ObjectShape;
export type SeparationMode = 'random' | 'linear';

export interface GlassConfig {
  type: 'glass';
  color: string;
  scale: number;
}

export interface PlanetConfig {
  type: 'planet';
  color: string;
  scale: number;
}

export interface LLMImageConfig {
  type: 'llm-image';
  prompt: string;
  model: string;
  apiKey: string;
  scale: number;
  imageUrl?: string;
}

export interface ShapeConfig {
  type: ObjectShape;
  color: string;
  scale: number;
}

export type LevelObjectConfig = GlassConfig | PlanetConfig | LLMImageConfig | ShapeConfig;

export interface LevelConfig {
  id: number;
  label: string;
  enabled: boolean;
  objectCount: number;
  clusterRadius: number;
  objectSeparation: number;
  verticalScatter: number;
  shakeIntensity: number;
  separationMode: SeparationMode;
  objectConfig: LevelObjectConfig;
}

export interface WorldConfig {
  global: {
    ambientLightIntensity: number;
    backgroundColor: string;
    backgroundColor2: string;
    backgroundAnimated: boolean;
    clusterSeparation: number;
    cameraFrustum: number;
    cameraNear: number;
    cameraFar: number;
    debugCamera: boolean;
    grid: {
      enabled: boolean;
      animated: boolean;
      color1: string;
      color2: string;
    };
  };
  levels: LevelConfig[];
}

export const DEFAULT_WORLD_CONFIG: WorldConfig = {
  global: {
    ambientLightIntensity: 1.5,
    backgroundColor: '#F0F4F8',
    backgroundColor2: '#B0B4B8',
    backgroundAnimated: false,
    clusterSeparation: 6,
    cameraFrustum: 150,
    cameraNear: 0.1,
    cameraFar: 2000,
    debugCamera: false,
    grid: {
      enabled: true,
      animated: false,
      color1: '#00ff00',
      color2: '#004400',
    },
  },
  levels: Array.from({ length: 5 }, (_, i) => ({
    id: i + 1,
    label: `Level ${i + 1}`,
    enabled: true,
    objectCount: 20 * (i + 1),
    clusterRadius: 3.5,
    objectSeparation: 0.5,
    verticalScatter: 0.2,
    shakeIntensity: 0,
    separationMode: 'random',
    objectConfig: {
      type: 'sphere',
      color: ['#4D94DB', '#5B92CB', '#698FB9', '#768DA8', '#848C96'][i],
      scale: 1,
    },
  })),
};
