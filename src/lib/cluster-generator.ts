import { v4 as uuidv4 } from 'uuid';
import { Cluster, InkexObject, Shape } from './world-types';

// Helper function to get random number in a range
const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

// Function to create a single random object
const createRandomObject = (): Shape => {
  return {
    uuid: uuidv4(),
    type: 'shape',
    shapeType: ['circle', 'square', 'triangle'][Math.floor(Math.random() * 3)] as 'circle' | 'square' | 'triangle',
    position: [randomInRange(-2, 2), randomInRange(-2, 2), randomInRange(-2, 2)],
    rotation: [0, 0, 0],
    scale: [0.5, 0.5, 0.5],
    colorRGBA: [Math.random(), Math.random(), Math.random(), 1.0],
  };
};

// Function to generate a single cluster
const generateCluster = (params: any, depth: number = 0): Cluster => {
  const numObjects = Math.floor(randomInRange(params.minObjectsPerCluster, params.maxObjectsPerCluster));
  const objects: InkexObject[] = Array.from({ length: numObjects }, createRandomObject);

  let subClusters: Cluster[] = [];
  if (depth < 2) { // Limit recursion depth
    const numSubClusters = Math.floor(randomInRange(0, 3));
    subClusters = Array.from({ length: numSubClusters }, () => generateCluster(params, depth + 1));
  }

  return {
    uuid: uuidv4(),
    position: [randomInRange(-10, 10), randomInRange(-5, 5), randomInRange(-10, 10)],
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
  numClusters: number,
  levelIndex: number,
  clusterSeparation: number
): Cluster[] => {
  const angleStep = (2 * Math.PI) / numClusters;
  const radius = clusterSeparation;

  return Array.from({ length: numClusters }, (_, i) => {
    const angle = i * angleStep;
    const x = radius * Math.cos(angle);
    const z = radius * Math.sin(angle);
    
    const cluster = generateCluster(params);
    cluster.position = [x, 0, z];
    return cluster;
  });
};

export const clusterGenerator = {
  generateClustersForLevel,
};
