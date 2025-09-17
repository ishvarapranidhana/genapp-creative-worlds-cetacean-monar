import { v4 as uuidv4 } from 'uuid';
import { Cluster, InkexObject, Shape, Level, ShapeType } from './world-types';

const createBlock = (
  position: [number, number, number],
  color?: [number, number, number, number]
): Shape => {
  return {
    uuid: uuidv4(),
    type: 'shape',
    shapeType: 'box',
    position,
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    colorRGBA: color || [0.8, 0.8, 0.9, 1.0], // Default off-white brick color
  };
};

// Generates a simple house structure and returns it as a single cluster
const generateHouse = (
  maxBlocks: number,
  width: number = 10,
  depth: number = 12,
  height: number = 6
): Cluster[] => {
  const objects: InkexObject[] = [];
  let blockCount = 0;

  const wallColor: [number, number, number, number] = [0.85, 0.78, 0.7, 1.0];

  // Helper to check if a block can be placed
  const canPlaceBlock = () => blockCount < maxBlocks;

  // Build walls block by block
  for (let y = 0; y < height; y++) {
    for (let x = -width / 2; x <= width / 2; x++) {
      for (let z = -depth / 2; z <= depth / 2; z++) {
        // Check if we are on the perimeter to build a wall
        if (x === -width / 2 || x === width / 2 || z === -depth / 2 || z === depth / 2) {
          if (!canPlaceBlock()) break;

          // --- Create hollow spaces for windows and doors ---

          // Door on the front wall
          const isDoorArea =
            z === depth / 2 && y >= 0 && y <= 2 && x >= -1 && x <= 1;
          if (isDoorArea) continue; // Skip placing blocks to create a door

          // Window on the left wall
          const isWindowAreaLeft =
            x === -width / 2 && y >= 2 && y <= 3 && z >= -2 && z <= 2;
          if (isWindowAreaLeft) continue;

          // Window on the right wall
          const isWindowAreaRight =
            x === width / 2 && y >= 2 && y <= 3 && z >= -2 && z <= 2;
          if (isWindowAreaRight) continue;

          // Place the block for the wall
          objects.push(createBlock([x, y, z], wallColor));
          blockCount++;
        }
      }
      if (!canPlaceBlock()) break;
    }
    if (!canPlaceBlock()) break;
  }

  // Create a single cluster to hold all the blocks
  const houseCluster: Cluster = {
    uuid: uuidv4(),
    position: [0, height / 2, 0], // Center the house
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    clusterParameters: { // Using default params as they are not driving generation here
      minProximityBetweenInkexObjects: 1,
      maxProximityBetweenInkexObjects: 1,
      minProximityBetweenClusters: 0,
      maxProximityBetweenClusters: 0,
      rotationMode: 'object',
      minObjectsPerCluster: objects.length,
      maxObjectsPerCluster: objects.length,
      minObjectsPerSubCluster: 0,
      maxObjectsPerSubCluster: 0,
    },
    objects,
    clusters: [], // No sub-clusters for the house
  };

  return [houseCluster];
};

export const houseGenerator = {
  generateHouse,
};
