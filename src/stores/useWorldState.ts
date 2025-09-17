
import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import { WorldConfiguration, Level, Cluster, InkexObject, GeneralParameters, ShapeType, SurfaceType, RotationMode, Centerpiece, WorldMode } from '../lib/world-types';
import { clusterGenerator } from '../lib/cluster-generator';
import { houseGenerator, HouseLayout, TreeLayout } from '../lib/house-generator';
import * as THREE from 'three';
import { CarData } from '@/components/world-weaver/Car';


interface TravellingCameraState {
    travellingCameraActive: boolean;
    targetCarId: string | null;
    cameraPosition: [number, number, number] | null;
    carDirection: THREE.Vector3 | null;
}

interface CarControlState {
    forward: boolean;
    backward: boolean;
    left: boolean;
    right: boolean;
}

interface ManualCarControlState {
    isManualCarControl: boolean;
    manualControlCarId: string | null;
    carControlState: CarControlState;
    controlledCarState: {
        position: THREE.Vector3;
        quaternion: THREE.Quaternion;
    } | null;
}

interface WorldState extends TravellingCameraState, ManualCarControlState {
  configuration: WorldConfiguration | null;
  houseLayouts: HouseLayout[];
  treeLayouts: TreeLayout[];
  isConfigPanelOpen: boolean;
  selectedLevel: number;
  selectedCluster: string | null;
  selectedObject: string | null;
  isGenerating: boolean;
  isLoaded: boolean;
  generationProgress: string | null;
  clusterSeparation: number;
  animationSpeed: number;
  worldMode: WorldMode;
  isWireframe: boolean;
  usePlasticTrees: boolean;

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
  toggleWireframe: () => void;
  togglePlasticTrees: () => void;
  
  updateGeneralParameters: (params: Partial<GeneralParameters>) => void;
  updateLevelParameters: (levelIndex: number, params: Partial<Level['levelParameters']>) => void;
  updateClusterParameters: (levelIndex: number, clusterId: string, params: Partial<Cluster['clusterParameters']>) => void;
  updateCenterpiece: (params: Partial<Centerpiece>) => void;
  toggleCenterpiece: () => void;
  regenerateWithCircularClusters: () => void;

  toggleTravellingCamera: () => void;
  setTravellingCameraState: (state: Partial<Omit<TravellingCameraState, 'targetCarId'>>) => void;

  startManualCarControl: (carId: string) => void;
  stopManualCarControl: () => void;
  setCarControl: (key: keyof CarControlState, value: boolean) => void;
  setCarState: (carId: string, position: THREE.Vector3, quaternion: THREE.Quaternion) => void;
  
  freezeWorld: () => void;
  unfreezeWorld: () => void;
  generateNewWorld: () => void;
}

const shapeTypes: ShapeType[] = ['sphere', 'box', 'cylinder', 'icosahedron', 'torus', 'triangle', 'circle', 'square'];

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
  houseLayouts: [],
  treeLayouts: [],
  isConfigPanelOpen: true,
  selectedLevel: 0,
  selectedCluster: null,
  selectedObject: null,
  isGenerating: false,
  isLoaded: false,
  generationProgress: null,
  clusterSeparation: 20,
  animationSpeed: 1,
  worldMode: 'abstract',
  isWireframe: false,
  usePlasticTrees: false,
  // Travelling Camera State
  travellingCameraActive: false,
  targetCarId: null,
  cameraPosition: null,
  carDirection: null,
  // Manual Car Control State
  isManualCarControl: false,
  manualControlCarId: null,
  carControlState: { forward: false, backward: false, left: false, right: false },
  controlledCarState: null,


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

    set({ worldMode: mode, travellingCameraActive: false, isManualCarControl: false, isLoaded: false }); // Disable special cameras and force reload
    get().generateNewWorld();
  },
  toggleWireframe: () => set((state) => ({ isWireframe: !state.isWireframe })),
  togglePlasticTrees: () => set((state) => ({ usePlasticTrees: !state.usePlasticTrees })),
  
  toggleTravellingCamera: () => {
    set(state => {
      // When activating for the first time or after a world change, reset position
      const shouldResetPosition = !state.travellingCameraActive;
      if (shouldResetPosition) {
        return {
          travellingCameraActive: true,
          isManualCarControl: false, // Ensure manual is off
          cameraPosition: null,
          carDirection: null,
        }
      }
      return {
        travellingCameraActive: !state.travellingCameraActive,
      }
    });
  },
  
  setTravellingCameraState: (newState) => set(state => ({...newState})),

  startManualCarControl: (carId) => set({
    isManualCarControl: true,
    manualControlCarId: carId,
    travellingCameraActive: false // Ensure travelling is off
  }),

  stopManualCarControl: () => set({
    isManualCarControl: false,
    manualControlCarId: null,
    carControlState: { forward: false, backward: false, left: false, right: false }, // Reset controls
  }),

  setCarControl: (key, value) => set(state => ({
    carControlState: {
      ...state.carControlState,
      [key]: value,
    }
  })),

  setCarState: (carId, position, quaternion) => {
    if (get().manualControlCarId === carId) {
      set({ controlledCarState: { position, quaternion } });
    }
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
      
      return { configuration: newConfig };
    });
    if (get().worldMode === 'abstract') {
      get().regenerateWithCircularClusters();
    }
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
       
      return { configuration: newConfig };
    });
    if (get().worldMode === 'abstract') {
      get().regenerateWithCircularClusters();
    }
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

  regenerateWithCircularClusters: () => {
    set(state => {
      if (!state.configuration || state.worldMode !== 'abstract') return {};
      
      const newLevels = state.configuration.extension.levels.map((level, index) => {
        if (level.levelParameters.enabled) {
          const clusterParams = level.clusters[0]?.clusterParameters || {
            minProximityBetweenInkexObjects: 2, maxProximityBetweenInkexObjects: 5,
            minProximityBetweenClusters: 8, maxProximityBetweenClusters: 15,
            rotationMode: 'object' as RotationMode, minObjectsPerCluster: 5, maxObjectsPerCluster: 10,
            minObjectsPerSubCluster: 2, maxObjectsPerSubCluster: 5,
          };
          const newClusters = clusterGenerator.generateClustersForLevel(
            clusterParams,
            level.levelParameters,
            3, 
            state.clusterSeparation
          );
          return { ...level, clusters: newClusters };
        }
        return level;
      });

      return {
        configuration: {
          ...state.configuration,
          extension: {
            ...state.configuration.extension,
            levels: newLevels,
          },
        },
      };
    });
  },

  generateNewWorld: () => {
    const { isGenerating, isLoaded, worldMode, clusterSeparation } = get();
    if (isGenerating || isLoaded) return;
    
    set({ isGenerating: true, isLoaded: false, generationProgress: null });

    const newConfig = createDefaultWorld(worldMode);

    if (worldMode === 'abstract') {
      newConfig.extension.levels.forEach((level, index) => {
        if (level.levelParameters.enabled) {
          const clusterParams = {
            minProximityBetweenInkexObjects: 2, maxProximityBetweenInkexObjects: 5,
            minProximityBetweenClusters: 8, maxProximityBetweenClusters: 15,
            rotationMode: 'object' as RotationMode, minObjectsPerCluster: 5, maxObjectsPerCluster: 10,
            minObjectsPerSubCluster: 2, maxObjectsPerSubCluster: 5,
          };
          const numClusters = 3;
          const newClusters = clusterGenerator.generateClustersForLevel(clusterParams, level.levelParameters, numClusters, clusterSeparation);
          newConfig.extension.levels[index].clusters = newClusters;
        }
      });
      set({
          configuration: newConfig,
          houseLayouts: [],
          treeLayouts: [],
          isGenerating: false,
          selectedLevel: 0,
          selectedCluster: null,
          selectedObject: null,
          generationProgress: null,
          isLoaded: true,
      });
    } else { // Builder mode
      const onObjectPlaced = (placed: number, total: number) => {
        set({ generationProgress: `(${placed}/${total})` });
      };
      const houseLayouts = houseGenerator.generateSceneLayout(onObjectPlaced);
      const treeLayouts = houseGenerator.generateTreeLayouts(houseLayouts);
      newConfig.extension.levels[0].clusters = []; // Clusters not used in builder mode
      newConfig.extension.levels.forEach((l, i) => l.levelParameters.enabled = (i === 0));

      set({
          configuration: newConfig,
          houseLayouts: houseLayouts,
          treeLayouts: treeLayouts,
          isGenerating: false,
          selectedLevel: 0,
          selectedCluster: null,
          selectedObject: null,
          generationProgress: null,
          cameraPosition: null, // Reset saved position
          carDirection: null,
          travellingCameraActive: false,
          isManualCarControl: false,
          isLoaded: true,
      });
    }
  },
}));
