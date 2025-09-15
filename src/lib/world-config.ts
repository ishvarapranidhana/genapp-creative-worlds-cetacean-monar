
export type ObjectShape = 'sphere' | 'triangle' | 'square' | 'rhomboid';

export interface ShapeConfig {
  type: ObjectShape;
  color: string;
  scale: number;
}

export type LevelObjectConfig = ShapeConfig;

export type SeparationMode = 'random' | 'linear';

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
  };
  levels: LevelConfig[];
}

export const DEFAULT_WORLD_CONFIG: WorldConfig = {
  global: {
    ambientLightIntensity: 1.5,
    backgroundColor: '#000000',
    backgroundColor2: '#222222',
    backgroundAnimated: false,
    clusterSeparation: 6,
    cameraFrustum: 150,
    cameraNear: 0.1,
    cameraFar: 2000,
    debugCamera: false,
  },
  levels: [{
    id: 1,
    label: `Level 1`,
    enabled: true,
    objectCount: 50,
    clusterRadius: 10,
    objectSeparation: 1.2,
    verticalScatter: 2,
    shakeIntensity: 0,
    separationMode: 'random',
    objectConfig: {
      type: 'sphere',
      color: '#4D94DB',
      scale: 1,
    },
  }],
};
