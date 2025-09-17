import { v4 as uuidv4 } from 'uuid';
import { Cluster, InkexObject, Shape } from './world-types';

const createBlock = (
  position: [number, number, number],
  color?: [number, number, number, number]
): Shape => {
  return {
    uuid: uuidv4(),
    type: 'shape',
    shapeType: 'box',
    position,
    rotation: [0, 0, 0], // No rotation for builder mode objects
    scale: [1, 1, 1],
    colorRGBA: color || [0.8, 0.8, 0.9, 1.0],
  };
};

const buildHouse = (
  width: number,
  depth: number,
  height: number,
  maxBlocks: number
): { objects: InkexObject[]; blockCount: number } => {
  const objects: InkexObject[] = [];
  let blockCount = 0;

  const wallColor: [number, number, number, number] = [0.85, 0.78, 0.7, 1.0];
  const roofColor: [number, number, number, number] = [0.4, 0.25, 0.2, 1.0];

  const canPlaceBlock = () => blockCount < maxBlocks;

  // Build walls
  for (let y = 0; y < height; y++) {
    for (let x = -width / 2; x <= width / 2; x++) {
      for (let z = -depth / 2; z <= depth / 2; z++) {
        if (x === -width / 2 || x === width / 2 || z === -depth / 2 || z === depth / 2) {
          if (!canPlaceBlock()) break;
          const isDoorArea = z === depth / 2 && y >= 0 && y <= 2 && x >= -1 && x <= 1;
          if (isDoorArea) continue;
          const isWindowAreaLeft = x === -width / 2 && y >= 2 && y <= 3 && z >= -2 && z <= 2;
          if (isWindowAreaLeft) continue;
          const isWindowAreaRight = x === width / 2 && y >= 2 && y <= 3 && z >= -2 && z <= 2;
          if (isWindowAreaRight) continue;

          objects.push(createBlock([x, y, z], wallColor));
          blockCount++;
        }
      }
      if (!canPlaceBlock()) break;
    }
    if (!canPlaceBlock()) break;
  }

  // Build V-shaped roof
  const roofHeight = Math.ceil(width / 2);
  for (let y = 0; y < roofHeight; y++) {
    for (let z = -depth / 2; z <= depth / 2; z++) {
      if (!canPlaceBlock()) break;
      const leftX = -width / 2 + y;
      const rightX = width / 2 - y;
      objects.push(createBlock([leftX, height + y, z], roofColor));
      blockCount++;
      if (leftX !== rightX) {
        objects.push(createBlock([rightX, height + y, z], roofColor));
        blockCount++;
      }
    }
    if (!canPlaceBlock()) break;
  }

  return { objects, blockCount };
};

const buildTree = (
  trunkHeight: number,
  canopyRadius: number,
  maxBlocks: number
): { objects: InkexObject[]; blockCount: number } => {
  const objects: InkexObject[] = [];
  let blockCount = 0;

  const trunkColor: [number, number, number, number] = [0.4, 0.25, 0.15, 1.0];
  const leavesColor: [number, number, number, number] = [0.2, 0.6, 0.2, 1.0];

  const canPlaceBlock = () => blockCount < maxBlocks;

  // Build trunk
  for (let y = 0; y < trunkHeight; y++) {
    if (!canPlaceBlock()) break;
    objects.push(createBlock([0, y, 0], trunkColor));
    blockCount++;
  }

  // Build canopy (a sphere-like shape)
  for (let y = -canopyRadius; y <= canopyRadius; y++) {
    for (let x = -canopyRadius; x <= canopyRadius; x++) {
      for (let z = -canopyRadius; z <= canopyRadius; z++) {
        if (x * x + y * y + z * z <= canopyRadius * canopyRadius) {
          if (!canPlaceBlock()) break;
          objects.push(createBlock([x, y + trunkHeight + canopyRadius, z], leavesColor));
          blockCount++;
        }
      }
      if (!canPlaceBlock()) break;
    }
    if (!canPlaceBlock()) break;
  }
  return { objects, blockCount };
};

const buildCar = (
  width: number,
  depth: number,
  height: number,
  maxBlocks: number
): { objects: InkexObject[]; blockCount: number } => {
    const objects: InkexObject[] = [];
    let blockCount = 0;

    const bodyColor: [number, number, number, number] = [0.8, 0.1, 0.1, 1.0];
    const wheelColor: [number, number, number, number] = [0.1, 0.1, 0.1, 1.0];

    const canPlaceBlock = () => blockCount < maxBlocks;

    // Body
    for (let y = 0; y < height; y++) {
        for (let x = -width/2; x <= width/2; x++) {
            for (let z = -depth/2; z <= depth/2; z++) {
                if (!canPlaceBlock()) break;
                objects.push(createBlock([x, y, z], bodyColor));
                blockCount++;
            }
            if (!canPlaceBlock()) break;
        }
        if (!canPlaceBlock()) break;
    }

    // Wheels
    const wheelPositions = [
        [-width/2, -1, -depth/2],
        [width/2, -1, -depth/2],
        [-width/2, -1, depth/2],
        [width/2, -1, depth/2],
    ];

    for(const pos of wheelPositions) {
        if (!canPlaceBlock()) break;
        objects.push(createBlock(pos as [number, number, number], wheelColor));
        blockCount++;
    }

    return { objects, blockCount };
};

// Generates a scene with a house, tree, and car.
const generateScene = (maxBlocks: number): Cluster[] => {
  const clusters: Cluster[] = [];
  let remainingBlocks = maxBlocks;

  // Generate House
  const houseData = buildHouse(10, 12, 6, Math.floor(remainingBlocks * 0.7));
  const houseCluster: Cluster = {
    uuid: uuidv4(),
    position: [0, houseData.objects.reduce((min, o) => Math.min(min, o.position[1]), 0) * -1, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    clusterParameters: { rotationMode: 'object' } as any,
    objects: houseData.objects,
    clusters: [],
  };
  clusters.push(houseCluster);
  remainingBlocks -= houseData.blockCount;

  // Generate Tree
  const treeData = buildTree(5, 4, Math.floor(remainingBlocks * 0.8));
  const treeCluster: Cluster = {
    uuid: uuidv4(),
    position: [20, treeData.objects.reduce((min, o) => Math.min(min, o.position[1]), 0) * -1, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    clusterParameters: { rotationMode: 'object' } as any,
    objects: treeData.objects,
    clusters: [],
  };
  clusters.push(treeCluster);
  remainingBlocks -= treeData.blockCount;
  
  // Generate Car
  const carData = buildCar(3, 5, 2, remainingBlocks);
   const carCluster: Cluster = {
    uuid: uuidv4(),
    position: [-20, carData.objects.reduce((min, o) => Math.min(min, o.position[1]), 0) * -1 +1, 5],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    clusterParameters: { rotationMode: 'object' } as any,
    objects: carData.objects,
    clusters: [],
  };
  clusters.push(carCluster);


  return clusters;
};

export const houseGenerator = {
  generateScene,
};
