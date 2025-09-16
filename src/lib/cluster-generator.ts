
import { v4 as uuidv4 } from 'uuid';
import { Cluster, InkexObject, Shape, Level, ShapeType } from './world-types';

// Helper function to get random number in a range
const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

// Function to create a single random object
const createRandomObject = (
  params: any,
  levelParams: Level['levelParameters'],
  coherentRotation?: [number, number, number]
): Shape => {
  const size = randomInRange(levelParams.minObjectScale, levelParams.maxObjectScale);
  const verticalScatter = levelParams.verticalScatter || 0;
  
  const individualRotation: [number, number, number] = [
    randomInRange(0, Math.PI),
    randomInRange(0, Math.PI),
    randomInRange(0, Math.PI),
  ];

  return {
    uuid: uuidv4(),
    type: 'shape',
    shapeType: levelParams.shapeType,
    position: [
      randomInRange(-params.maxProximityBetweenInkexObjects, params.maxProximityBetweenInkexObjects),
      randomInRange(0, verticalScatter) + randomInRange(0, params.maxProximityBetweenInkexObjects / 2),
      randomInRange(-params.maxProximityBetweenInkexObjects, params.maxProximityBetweenInkexObjects),
    ],
    rotation: params.isRotationHomogeneous ? coherentRotation! : individualRotation,
    scale: [size, size, size],
    colorRGBA: [Math.random(), Math.random(), Math.random(), 1.0],
  };
};


// Function to generate a single cluster
const generateCluster = (
  params: any,
  levelParams: Level['levelParameters'],
  depth: number = 0,
  coherentRotation?: [number, number, number]
): Cluster => {
  const numObjects = Math.floor(randomInRange(params.minObjectsPerCluster, params.maxObjectsPerCluster));
  const objects: InkexObject[] = Array.from({ length: numObjects }, () =>
    createRandomObject(params, levelParams, coherentRotation)
  );

  let subClusters: Cluster[] = [];
  if (depth < 2) {
    // Limit recursion depth
    const numSubClusters = Math.floor(randomInRange(params.minObjectsPerSubCluster, params.maxObjectsPerSubCluster));
    subClusters = Array.from({ length: numSubClusters }, () => {
      const subCluster = generateCluster(params, levelParams, depth + 1, coherentRotation);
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
  
  // Create a single random rotation to be used by all objects in this level if homogeneity is on
  const coherentRotation: [number, number, number] = [
    randomInRange(0, Math.PI * 2),
    randomInRange(0, Math.PI * 2),
    randomInRange(0, Math.PI * 2),
  ];

  return Array.from({ length: numClusters }, (_, i) => {
    const angle = i * angleStep;
    const x = radius * Math.cos(angle);
    const z = radius * Math.sin(angle);
    
    const cluster = generateCluster(params, levelParams, 0, coherentRotation);
    const yPos = randomInRange(1, levelParams.verticalScatter);
    cluster.position = [x, yPos, z];
    return cluster;
  });
};


export const clusterGenerator = {
  generateClustersForLevel,
};
