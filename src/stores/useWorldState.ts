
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
  generationProgress: string | null;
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
  setGenerationProgress: (progress: string | null) => void;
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
  generateNewWorld: (initialLoad?: boolean) => void;
}

const shapeTypes: ShapeType[] = ['sphere', 'box', 'cylinder', 'icosahedron', 'torus', 'triangle', 'circle', 'square'];
const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;


// Initial default world configuration
const createDefaultWorld = (worldMode: WorldMode = 'abstract'): WorldConfiguration => {
  const levels: Level[] = Array.from({ length: 5 }, (_, i) => ({
    uuid: uuidv4(),
    levelParameters: {
      enabled: i === 0, // Only first level is active by default
      llmPrompt: `A vibrant and colorful abstract shape, style of Wassily Kandinsky, level ${i + 1}`,
      apiRequestKeywords: `abstract,art,level${i+1}`,
      apiKey: '',
      verticalScatter: 4.0,
      shapeType: worldMode === 'builder' ? 'box' : shapeTypes[Math.floor(Math.random() * shapeTypes.length)],
      surfaceType: 'liquidPlastic',
      minObjectScale: 0.5,
      maxObjectScale: 1.5,
    },
    clusters: [], // Start with no clusters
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
  generationProgress: null,
  clusterSeparation: 20,
  animationSpeed: 1,
  worldMode: 'abstract',

  setConfiguration: (config) => set({ configuration: config }),
  toggleConfigPanel: () => set((state) => ({ isConfigPanelOpen: !state.isConfigPanelOpen })),
  setSelectedLevel: (level) => set({ selectedLevel: level, selectedCluster: null }),
  setSelectedCluster: (clusterId) => set({ selectedCluster: clusterId, selectedObject: null }),
  setSelectedObject: (objectId) => set({ selectedObject: objectId }),
  setIsGenerating: (isGenerating) => set({ isGenerating }),
  setGenerationProgress: (progress) => set({ generationProgress: progress }),
  setClusterSeparation: (separation) => set({ clusterSeparation: separation }),
  setAnimationSpeed: (speed) => set({ animationSpeed: speed }),
  setWorldMode: (mode) => {
    if (get().worldMode === mode) return;

    set({ worldMode: mode });
    get().generateNewWorld();
  },

  updateGeneralParameters: (params) => {
    set((state) => {
      if (!state.configuration) return {};
      const newConfig = {
        ...state.configuration,
        extension: {
          ...state.configuration.extension,
          generalParameters: {
            ...state.configuration.extension.generalParameters,
            ...params,
          },
        },
      };
      return { configuration: newConfig };
    });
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
      const newConfig = {
        ...state.configuration,
        extension: { ...state.configuration.extension, levels: newLevels },
      };
      
      // Regenerate the world after updating params
      get().generateNewWorld();

      return { configuration: newConfig };
    });
  },

  updateClusterParameters: (levelIndex, clusterId, params) => {
    set((state) => {
      if (!state.configuration) return {};
      const newLevels = [...state.configuration.extension.levels];
      const level = newLevels[levelIndex];

      const updateClusterRecursively = (cluster: Cluster): Cluster => {
        let updatedCluster = { ...cluster };
        if (cluster.uuid === clusterId || !clusterId) { 
          updatedCluster.clusterParameters = {
            ...cluster.clusterParameters,
            ...params,
          };
        }
        updatedCluster.clusters = cluster.clusters.map(updateClusterRecursively);
        return updatedCluster;
      };
      
      if (level) {
        level.clusters = level.clusters.map(updateClusterRecursively);
      }
      
      const newConfig = {
        ...state.configuration,
        extension: { ...state.configuration.extension, levels: newLevels },
      };
       
      get().generateNewWorld();
      
      return { configuration: newConfig };
    });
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

  generateNewWorld: (initialLoad = false) => {
    const currentConfig = get().configuration;
    if (initialLoad && currentConfig) {
      return; 
    }

    set({ isGenerating: true, generationProgress: null });

    setTimeout(() => {
      const { worldMode, clusterSeparation } = get();
      const newWorld = createDefaultWorld(worldMode);

      if (worldMode === 'abstract') {
        const newLevels = newWorld.extension.levels.map((level) => {
          if (!level.levelParameters.enabled) {
            return level;
          }
          const clusterParams = {
            minProximityBetweenInkexObjects: 2, maxProximityBetweenInkexObjects: 5,
            minProximityBetweenClusters: 8, maxProximityBetweenClusters: 15,
            rotationMode: 'object' as RotationMode, minObjectsPerCluster: 5, maxObjectsPerCluster: 10,
            minObjectsPerSubCluster: 2, maxObjectsPerSubCluster: 5,
          };
          const numClusters = 3;
          const newClusters = clusterGenerator.generateClustersForLevel(clusterParams, level.levelParameters, numClusters, clusterSeparation);
          return { ...level, clusters: newClusters };
        });
        newWorld.extension.levels = newLevels;
      } else { // Builder mode
        const onObjectPlaced = (placed: number, total: number) => {
          set({ generationProgress: `(${placed}/${total})` });
        };
        const builderClusters = houseGenerator.generateScene(onObjectPlaced);
        newWorld.extension.levels[0].clusters = builderClusters;
        newWorld.extension.levels[0].levelParameters.enabled = true;
      }

      newWorld.timestamp = new Date().toISOString();
      set({
        configuration: newWorld,
        isGenerating: false,
        selectedLevel: 0,
        selectedCluster: null,
        selectedObject: null,
        generationProgress: null,
      });
    }, 50);
  },
}));
