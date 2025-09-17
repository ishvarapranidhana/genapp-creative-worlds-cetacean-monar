
import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import { WorldConfiguration, Level, Cluster, InkexObject, GeneralParameters, ShapeType, SurfaceType, RotationMode, Centerpiece, WorldMode } from '../lib/world-types';
import { clusterGenerator } from '../lib/cluster-generator';
import { houseGenerator } from '../lib/house-generator';

interface WorldState {
  configuration: WorldConfiguration | null;
  isConfigPanelOpen: boolean;
  selectedLevel: number;
  selectedCluster: string | null;
  selectedObject: string | null;
  isGenerating: boolean;
  clusterSeparation: number;
  animationSpeed: number;
  worldMode: WorldMode;

  // Actions
  setConfiguration: (config: WorldConfiguration) => void;
  toggleConfigPanel: () => void;
  setSelectedLevel: (level: number) => void;
  setSelectedCluster: (clusterId: string | null) => void;
  setSelectedObject: (objectId: string | null) => void;
  setIsGenerating: (isGenerating: boolean) => void;
  setClusterSeparation: (separation: number) => void;
  setAnimationSpeed: (speed: number) => void;
  setWorldMode: (mode: WorldMode) => void;
  
  updateGeneralParameters: (params: Partial<GeneralParameters>) => void;
  updateLevelParameters: (levelIndex: number, params: Partial<Level['levelParameters']>) => void;
  updateClusterParameters: (levelIndex: number, clusterId: string, params: Partial<Cluster['clusterParameters']>) => void;
  updateCenterpiece: (params: Partial<Centerpiece>) => void;
  toggleCenterpiece: () => void;

  freezeWorld: () => void;
  unfreezeWorld: () => void;
  generateNewWorld: () => void;
  regenerateWithCircularClusters: () => void;
}

const shapeTypes: ShapeType[] = ['sphere', 'box', 'cylinder', 'icosahedron', 'torus', 'triangle', 'circle', 'square'];
const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;


// Initial default world configuration
const createDefaultWorld = (activeLayers?: boolean[], worldMode: WorldMode = 'abstract'): WorldConfiguration => {
  const levels: Level[] = Array.from({ length: 5 }, (_, i) => ({
    uuid: uuidv4(),
    levelParameters: {
      enabled: activeLayers ? activeLayers[i] : i === 0,
      llmPrompt: `A vibrant and colorful abstract shape, style of Wassily Kandinsky, level ${i + 1}`,
      apiRequestKeywords: `abstract,art,level${i+1}`,
      apiKey: '',
      verticalScatter: 4.0,
      shapeType: worldMode === 'builder' ? 'box' : shapeTypes[Math.floor(Math.random() * shapeTypes.length)],
      surfaceType: 'liquidPlastic',
      minObjectScale: 0.5,
      maxObjectScale: 1.5,
    },
    clusters: [],
  }));

  return {
    uuid: uuidv4(),
    frozen: false,
    timestamp: new Date().toISOString(),
    extension: {
      generalParameters: {
        pagePaddingPercent: 10,
        backgroundColor: '#000011',
      },
      levels,
      backgroundLevel: null,
      centerpiece: {
        enabled: false,
        url: 'https://www.inspiractional.space/wp-content/uploads/2025/09/flower-transformed.glb',
        position: [0, 0, 0],
        scale: [1, 1, 1],
      },
    },
  };
};

export const useWorldState = create<WorldState>((set, get) => ({
  configuration: null, // Start with null to avoid hydration errors
  isConfigPanelOpen: true,
  selectedLevel: 0,
  selectedCluster: null,
  selectedObject: null,
  isGenerating: false,
  clusterSeparation: 20,
  animationSpeed: 1,
  worldMode: 'abstract',

  setConfiguration: (config) => set({ configuration: config }),
  toggleConfigPanel: () => set((state) => ({ isConfigPanelOpen: !state.isConfigPanelOpen })),
  setSelectedLevel: (level) => set({ selectedLevel: level, selectedCluster: null }),
  setSelectedCluster: (clusterId) => set({ selectedCluster: clusterId, selectedObject: null }),
  setSelectedObject: (objectId) => set({ selectedObject: objectId }),
  setIsGenerating: (isGenerating) => set({ isGenerating }),
  setClusterSeparation: (separation) => set({ clusterSeparation: separation }),
  setAnimationSpeed: (speed) => set({ animationSpeed: speed }),
  setWorldMode: (mode) => {
    set({ worldMode: mode });
    get().generateNewWorld();
  },

  updateGeneralParameters: (params) => {
    set((state) => {
      if (!state.configuration) return {};
      const newState = {
        configuration: {
          ...state.configuration,
          extension: {
            ...state.configuration.extension,
            generalParameters: {
              ...state.configuration.extension.generalParameters,
              ...params,
            },
          },
        },
      };
      return newState;
    });
    if (params.pagePaddingPercent) {
      setTimeout(() => get().regenerateWithCircularClusters(), 100);
    }
  },
  
  updateLevelParameters: (levelIndex, params) => {
    set((state) => {
      if (!state.configuration) return {};
      const newLevels = [...state.configuration.extension.levels];
      if (newLevels[levelIndex]) {
        newLevels[levelIndex] = {
          ...newLevels[levelIndex],
          levelParameters: {
            ...newLevels[levelIndex].levelParameters,
            ...params,
          },
        };
      }
      return {
        configuration: {
          ...state.configuration,
          extension: { ...state.configuration.extension, levels: newLevels },
        },
      };
    });
    setTimeout(() => get().regenerateWithCircularClusters(), 100);
  },

  updateClusterParameters: (levelIndex, clusterId, params) => {
    set((state) => {
      if (!state.configuration) return {};
      const newLevels = [...state.configuration.extension.levels];
      const level = newLevels[levelIndex];

      const updateClusterRecursively = (cluster: Cluster): Cluster => {
        let updatedCluster = { ...cluster };
        if (cluster.uuid === clusterId || !clusterId) { // Also update if no specific clusterId is given
          updatedCluster.clusterParameters = {
            ...cluster.clusterParameters,
            ...params,
          };
        }
        updatedCluster.clusters = cluster.clusters.map(updateClusterRecursively);
        return updatedCluster;
      };
      
      if (level) {
        // If a specific cluster ID is provided, update it. If not, update all clusters in the level.
        if (clusterId) {
            level.clusters = level.clusters.map(updateClusterRecursively);
        } else if (level.clusters.length > 0) {
            level.clusters.forEach(c => {
                 c.clusterParameters = { ...c.clusterParameters, ...params };
                 c.clusters.forEach(sc => updateClusterRecursively(sc));
            });
        }
      }
      
      return {
        configuration: {
          ...state.configuration,
          extension: { ...state.configuration.extension, levels: newLevels },
        },
      };
    });
    setTimeout(() => get().regenerateWithCircularClusters(), 100);
  },

  updateCenterpiece: (params) => {
    set((state) => {
      if (!state.configuration || !state.configuration.extension.centerpiece) return {};
      return {
        configuration: {
          ...state.configuration,
          extension: {
            ...state.configuration.extension,
            centerpiece: {
              ...state.configuration.extension.centerpiece,
              ...params,
            },
          },
        },
      };
    });
  },

  toggleCenterpiece: () => {
    set((state) => {
      if (!state.configuration) return {};
      return {
        configuration: {
          ...state.configuration,
          extension: {
            ...state.configuration.extension,
            centerpiece: {
              ...state.configuration.extension.centerpiece!,
              enabled: !state.configuration.extension.centerpiece?.enabled,
            },
          },
        },
      };
    });
  },

  freezeWorld: () => set((state) => {
    if (!state.configuration) return {};
    return {
      configuration: { ...state.configuration, frozen: true },
    };
  }),

  unfreezeWorld: () => set((state) => {
    if (!state.configuration) return {};
    return {
      configuration: { ...state.configuration, frozen: false },
    };
  }),

  generateNewWorld: () => {
    const { configuration, worldMode, clusterSeparation } = get();
    const activeLayers = configuration?.extension.levels.map(l => l.levelParameters.enabled);
    const newWorld = createDefaultWorld(activeLayers, worldMode);
    set({ configuration: newWorld, selectedLevel: 0, selectedCluster: null, selectedObject: null });
    
    if (worldMode === 'abstract') {
      get().regenerateWithCircularClusters();
    } else if (worldMode === 'builder') {
      const builderClusters = houseGenerator.generateScene();
      
      // Arrange the generated building clusters in a circular pattern
      const numClusters = builderClusters.length;
      const angleStep = (2 * Math.PI) / numClusters;
      const radius = clusterSeparation * 2.5; // Use more separation for buildings

      builderClusters.forEach((cluster, i) => {
        // Overwrite position if it wasn't set by the grid generator
        if (cluster.position[0] === 0 && cluster.position[2] === 0) {
            const angle = i * angleStep + randomInRange(-0.1, 0.1);
            const x = radius * Math.cos(angle) * randomInRange(0.8, 1.2);
            const z = radius * Math.sin(angle) * randomInRange(0.8, 1.2);
            cluster.position[0] = x;
            cluster.position[2] = z;
        }
      });

      const newLevels = newWorld.extension.levels.map((level, i) => {
        if (i === 0 && level.levelParameters.enabled) { // Place on first active layer
          return { ...level, clusters: builderClusters };
        }
        return { ...level, clusters: [] };
      });

      set(state => ({
        configuration: {
          ...newWorld,
          extension: {
            ...newWorld.extension,
            levels: newLevels,
          },
          timestamp: new Date().toISOString(),
        }
      }));
    }
  },

  regenerateWithCircularClusters: () => set((state) => {
    if (!state.configuration || state.configuration.frozen || state.worldMode !== 'abstract') return {};
    
    const { clusterSeparation } = state;
    const newLevels = state.configuration.extension.levels.map((level, levelIndex) => {
      if (!level.levelParameters.enabled) {
        return { ...level, clusters: [] };
      }

      // Use existing cluster parameters if available, otherwise use defaults
      const clusterParams = level.clusters[0]?.clusterParameters || {
        minProximityBetweenInkexObjects: 2,
        maxProximityBetweenInkexObjects: 5,
        minProximityBetweenClusters: 8,
        maxProximityBetweenClusters: 15,
        rotationMode: 'object',
        minObjectsPerCluster: 5,
        maxObjectsPerCluster: 10,
        minObjectsPerSubCluster: 2,
        maxObjectsPerSubCluster: 5,
      };
      
      const levelParams = level.levelParameters;
      const numClusters = 3; // Example: generate 3 top-level clusters per level

      const newClusters = clusterGenerator.generateClustersForLevel(
        clusterParams,
        levelParams,
        numClusters,
        clusterSeparation
      );

      return { ...level, clusters: newClusters };
    });

    return {
      configuration: {
        ...state.configuration,
        extension: {
          ...state.configuration.extension,
          levels: newLevels,
        },
        timestamp: new Date().toISOString(),
      },
    };
  }),
}));
