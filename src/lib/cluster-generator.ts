
import { v4 as uuidv4 } from 'uuid';
import { Cluster, InkexObject, Shape, Level, ShapeType, GLBModel } from './world-types';

// Helper function to get random number in a range
const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

// Function to create a single random object
const createRandomObject = (
  params: any,
  levelParams: Level['levelParameters'],
  coherentRotation?: [number, number, number]
): InkexObject => {
  const size = randomInRange(levelParams.minObjectScale, levelParams.maxObjectScale);
  const verticalScatter = levelParams.verticalScatter || 0;
  
  const individualRotation: [number, number, number] = [
    randomInRange(0, Math.PI * 2),
    randomInRange(0, Math.PI * 2),
    randomInRange(0, Math.PI * 2),
  ];

  const useCoherentRotation = params.rotationMode === 'layer' || params.rotationMode === 'subcluster';
  const position: [number, number, number] = [
    randomInRange(-params.maxProximityBetweenInkexObjects, params.maxProximityBetweenInkexObjects),
    randomInRange(0, verticalScatter) + randomInRange(0, params.maxProximityBetweenInkexObjects / 2),
    randomInRange(-params.maxProximityBetweenInkexObjects, params.maxProximityBetweenInkexObjects),
  ];
  const rotation = useCoherentRotation ? coherentRotation! : individualRotation;
  const scale: [number, number, number] = [size, size, size];

  if (levelParams.shapeType === 'glb' && levelParams.glbUrl) {
    const glbObject: GLBModel = {
      uuid: uuidv4(),
      type: 'glb',
      url: levelParams.glbUrl,
      position,
      rotation,
      scale,
    };
    return glbObject;
  }
  
  const shapeObject: Shape = {
    uuid: uuidv4(),
    type: 'shape',
    shapeType: levelParams.shapeType,
    position,
    rotation,
    scale,
    colorRGBA: [Math.random(), Math.random(), Math.random(), 1.0],
  };
  return shapeObject;
};


// Function to generate a single cluster
const generateCluster = (
  params: any,
  levelParams: Level['levelParameters'],
  depth: number = 0,
  coherentRotation?: [number, number, number]
): Cluster => {

  // If the mode is 'subcluster', we generate a new rotation for this cluster and its children.
  // Otherwise, we pass down the rotation from the parent (which could be the layer's rotation).
  const subClusterCoherentRotation = params.rotationMode === 'subcluster'
    ? [randomInRange(0, Math.PI * 2), randomInRange(0, Math.PI * 2), randomInRange(0, Math.PI * 2)]
    : coherentRotation;

  const numObjects = Math.floor(randomInRange(params.minObjectsPerCluster, params.maxObjectsPerCluster));
  const objects: InkexObject[] = Array.from({ length: numObjects }, () =>
    createRandomObject(params, levelParams, subClusterCoherentRotation)
  );

  let subClusters: Cluster[] = [];
  if (depth < 2) {
    // Limit recursion depth
    const numSubClusters = Math.floor(randomInRange(params.minObjectsPerSubCluster, params.maxObjectsPerSubCluster));
    subClusters = Array.from({ length: numSubClusters }, () => {
      // Pass the new sub-cluster rotation down if in that mode
      const subCluster = generateCluster(params, levelParams, depth + 1, subClusterCoherentRotation);
      const radius = randomInRange(params.minProximityBetweenClusters, params.maxProximityBetweenClusters);
      const angle = randomInRange(0, 2 * Math.PI);
      const yPos = randomInRange(0, levelParams.verticalScatter / 2);
      subCluster.position = [radius * Math.cos(angle), yPos, radius * Math.sin(angle)];
      return subCluster;
    });
  }

  return {
    uuid: uuidv4(),
    position: [0, 0, 0], // Position will be set by the level generator
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    clusterParameters: params,
    objects,
    clusters: subClusters,
  };
};

// Main function to generate clusters for a level in a circular layout
const generateClustersForLevel = (
  params: any,
  levelParams: Level['levelParameters'],
  numClusters: number,
  clusterSeparation: number
): Cluster[] => {
  const angleStep = (2 * Math.PI) / numClusters;
  const radius = clusterSeparation;
  
  // Create a single random rotation to be used by the entire layer if mode is 'layer'
  const layerCoherentRotation: [number, number, number] = [
    randomInRange(0, Math.PI * 2),
    randomInRange(0, Math.PI * 2),
    randomInRange(0, Math.PI * 2),
  ];

  return Array.from({ length: numClusters }, (_, i) => {
    const angle = i * angleStep;
    const x = radius * Math.cos(angle);
    const z = radius * Math.sin(angle);
    
    // Pass the layer's coherent rotation down. The cluster generator will decide whether to use it.
    const cluster = generateCluster(params, levelParams, 0, layerCoherentRotation);
    const yPos = randomInRange(1, levelParams.verticalScatter);
    cluster.position = [x, yPos, z];
    return cluster;
  });
};


export const clusterGenerator = {
  generateClustersForLevel,
};
