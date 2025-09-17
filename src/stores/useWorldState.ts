
import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import { WorldConfiguration, Level, Cluster, InkexObject, GeneralParameters, ShapeType, SurfaceType, RotationMode, Centerpiece, WorldMode, Shape } from '../lib/world-types';
import { clusterGenerator } from '../lib/cluster-generator';
import { houseGenerator, HouseLayout, TreeLayout } from '../lib/house-generator';
import * as THREE from 'three';
import { continueConversation } from '@/ai/flows/chat';
import { ToolRequestPart } from 'genkit/generate';
import { logError } from '@/lib/server-logger';

interface LogEntry {
    timestamp: string;
    message: string;
    context?: any;
}

interface TravellingCameraState {
    travellingCameraActive: boolean;
    targetCarId: string | null;
    cameraPosition: [number, number, number] | null;
    carDirection: THREE.Vector3 | null;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

interface ChatState {
  isChatOpen: boolean;
  chatMessages: ChatMessage[];
  chatInput: string;
isChatProcessing: boolean;
  toggleChat: () => void;
  setChatInput: (input: string) => void;
  addChatMessage: (message: ChatMessage) => void;
  sendChatMessage: () => Promise<void>;
}

interface WorldState extends TravellingCameraState, ChatState {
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
  isFisheye: boolean;
  uiErrors: LogEntry[];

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
  toggleFisheye: () => void;
  
  updateGeneralParameters: (params: Partial<GeneralParameters>) => void;
  updateLevelParameters: (levelIndex: number, params: Partial<Level['levelParameters']>) => void;
  updateClusterParameters: (levelIndex: number, clusterId: string, params: Partial<Cluster['clusterParameters']>) => void;
  updateCenterpiece: (params: Partial<Centerpiece>) => void;
  toggleCenterpiece: () => void;
  regenerateWithCircularClusters: () => void;

  toggleTravellingCamera: () => void;
  setTravellingCameraState: (state: Partial<Omit<TravellingCameraState, 'targetCarId'>>) => void;
  
  freezeWorld: () => void;
  unfreezeWorld: () => void;
  generateNewWorld: () => void;
  applyWorldModifications: (modifications: any) => void;
  logUiError: (message: string, context?: any) => void;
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
    configuration: null,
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
    isFisheye: false,
    uiErrors: [],
    // Travelling Camera State
    travellingCameraActive: false,
    targetCarId: null,
    cameraPosition: null,
    carDirection: null,
    // Chat State
    isChatOpen: false,
    chatMessages: [
      { id: uuidv4(), role: 'model', text: 'Hello! How can I help you build your world today?' }
    ],
    chatInput: '',
    isChatProcessing: false,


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

      set({ worldMode: mode, travellingCameraActive: false, isLoaded: false }); // Disable special cameras and force reload
      get().generateNewWorld();
    },
    toggleWireframe: () => set((state) => ({ isWireframe: !state.isWireframe })),
    togglePlasticTrees: () => set((state) => ({ usePlasticTrees: !state.usePlasticTrees })),
    toggleFisheye: () => set((state) => ({ isFisheye: !state.isFisheye })),
    
    toggleTravellingCamera: () => {
      set(state => {
        // When activating for the first time or after a world change, reset position
        const shouldResetPosition = !state.travellingCameraActive;
        if (shouldResetPosition) {
          return {
            travellingCameraActive: true,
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
            const numClusters = 3;
            const newClusters = clusterGenerator.generateClustersForLevel(
              clusterParams,
              level.levelParameters,
              numClusters, 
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
      const { isGenerating, worldMode, clusterSeparation } = get();
      if (isGenerating) return;

      set({ isGenerating: true, generationProgress: "Initializing..." });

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
            cameraPosition: null, // Reset saved position
            carDirection: null,
            travellingCameraActive: false,
            isLoaded: true,
        });
      }
    },

    applyWorldModifications: (modifications) => {
        set((state) => {
            if (!state.configuration) return {};
            const newConfig = JSON.parse(JSON.stringify(state.configuration));

            const newColor = new THREE.Color(modifications.color);
            const newColorRgba: [number, number, number, number] = [newColor.r, newColor.g, newColor.b, 1.0];

            const modifyObject = (obj: InkexObject) => {
                if (obj.type === 'shape') {
                    const shape = obj as Shape;
                    if (modifications.objectType === 'all' || shape.shapeType === modifications.objectType) {
                        shape.colorRGBA = newColorRgba;
                    }
                }
            };
            
            const traverseClusters = (cluster: Cluster) => {
                cluster.objects.forEach(modifyObject);
                cluster.clusters.forEach(traverseClusters);
            };

            newConfig.extension.levels.forEach((level: Level) => {
                level.clusters.forEach(traverseClusters);
            });

            return { configuration: newConfig };
        });
    },

    logUiError: (message, context) => {
        const newLog: LogEntry = {
          timestamp: new Date().toISOString(),
          message,
          context,
        };
        set(state => ({
          uiErrors: [newLog, ...state.uiErrors].slice(0, 50)
        }));
    },

    // Chat Actions
    toggleChat: () => set(state => ({ isChatOpen: !state.isChatOpen })),
    setChatInput: (input) => set({ chatInput: input }),
    addChatMessage: (message) => set(state => ({ chatMessages: [...state.chatMessages, message] })),
    sendChatMessage: async () => {
      const { chatInput, addChatMessage, applyWorldModifications, configuration } = get();
      if (!chatInput.trim() || !configuration) return;
    
      set({ isChatProcessing: true });
    
      const userMessage: ChatMessage = { id: uuidv4(), role: 'user', text: chatInput };
      addChatMessage(userMessage);
      set({ chatInput: '' });
      
      const worldConfig = JSON.stringify(configuration, null, 2);
      const history = get().chatMessages.map(m => ({ role: m.role as 'user' | 'model', content: [{ text: m.text }] }));
      
      const fullHistory = [
        ...history,
        {
            role: 'user' as const,
            content: [{ text: `Current World Configuration:\n\`\`\`json\n${worldConfig}\n\`\`\`` }]
        }
      ];

    
      try {
        const responseString = await continueConversation(fullHistory);
        
        const response = JSON.parse(responseString);
        
        if (!response) {
            throw new Error("The AI model returned an empty response.");
        }
        
        const content = response.candidates[0].message.content;
        
        let modelResponseText = '';
        
        for (const part of content.parts) {
            if (part.text) {
                modelResponseText += part.text;
            }
            if (part.toolRequest) {
                if (part.toolRequest.name === 'updateWorld') {
                    applyWorldModifications(part.toolRequest.input);
                }
            }
        }
    
        if (modelResponseText.trim()) {
            const modelMessage: ChatMessage = {
                id: uuidv4(),
                role: 'model',
                text: modelResponseText.trim(),
            };
            addChatMessage(modelMessage);
        }
    
      } catch (error: any) {
        const errorContext = {
            history,
            worldConfig,
            error: error.message || error,
        };
        await logError('Error in chat flow', errorContext);
        console.error('Error in chat flow. The following context was sent to the AI:', errorContext);
        addChatMessage({
          id: uuidv4(),
          role: 'model',
          text: `Sorry, I encountered an error. This has been logged for review.`,
        });
      } finally {
        set({ isChatProcessing: false });
      }
    },
  }));
