
import { v4 as uuidv4 } from 'uuid';
import { Cluster, InkexObject, Shape } from './world-types';

// Helper function to get random number in a range
const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;
const randomIntInRange = (min: number, max: number) => Math.floor(randomInRange(min, max + 1));

const createBlock = (
  position: [number, number, number],
  color?: [number, number, number, number],
  scale: [number, number, number] = [1, 1, 1]
): Shape => {
  return {
    uuid: uuidv4(),
    type: 'shape',
    shapeType: 'box',
    position,
    rotation: [0, 0, 0], // No rotation for builder mode objects
    scale,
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
        if (!canPlaceBlock()) break;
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
  baseWidth: number,
  baseDepth: number,
  baseHeight: number,
  maxBlocks: number
): { objects: InkexObject[]; blockCount: number } => {
    const objects: InkexObject[] = [];
    let blockCount = 0;
    const scale: [number, number, number] = [0.5, 0.5, 0.5];
    const s = scale[0]; // Cube size

    const bodyColor: [number, number, number, number] = [0.8, 0.1, 0.1, 1.0];
    const wheelColor: [number, number, number, number] = [0.1, 0.1, 0.1, 1.0];
    const glassColor: [number, number, number, number] = [0.6, 0.8, 1.0, 0.7];
    const lightColor: [number, number, number, number] = [1.0, 1.0, 0.6, 1.0];
    const brakeLightColor: [number, number, number, number] = [1.0, 0.2, 0.2, 1.0];

    const canPlaceBlock = () => blockCount < maxBlocks;
    
    // All dimensions are in terms of small cubes
    const width = baseWidth * 2;
    const depth = baseDepth * 2;
    const height = baseHeight * 2;

    // Body base
    for (let y = 0; y < height; y++) {
        for (let x = -width / 2; x <= width / 2; x++) {
            for (let z = -depth / 2; z <= depth / 2; z++) {
                if (!canPlaceBlock()) break;
                objects.push(createBlock([x * s, y * s, z * s], bodyColor, scale));
                blockCount++;
            }
            if (!canPlaceBlock()) break;
        }
        if (!canPlaceBlock()) break;
    }

    // Cabin
    const cabinWidth = width - 2;
    const cabinDepth = depth - 4;
    const cabinHeight = height;
    for (let y = height; y < height + cabinHeight; y++) {
        for (let x = -cabinWidth / 2; x <= cabinWidth / 2; x++) {
            for (let z = -cabinDepth/2 + 2; z <= cabinDepth / 2 + 2; z++) {
                if (!canPlaceBlock()) break;

                const isWindshield = z === cabinDepth/2 + 2 && y >= height && y < height + cabinHeight -1;
                const isRearWindow = z === -cabinDepth/2 + 2 && y >= height && y < height + cabinHeight -1;
                const isSideWindow = (x === -cabinWidth/2 || x === cabinWidth/2) && y >= height && y < height + cabinHeight - 1;

                if (isWindshield || isRearWindow || isSideWindow) {
                    objects.push(createBlock([x * s, y * s, z * s], glassColor, scale));
                } else {
                    objects.push(createBlock([x * s, y * s, z * s], bodyColor, scale));
                }
                blockCount++;
            }
             if (!canPlaceBlock()) break;
        }
         if (!canPlaceBlock()) break;
    }


    // Wheels (make them larger, 2x2x1 small cubes)
    const wheelDepth = 1;
    const wheelRadius = 1;
    const wheelY = -s;
    const wheelXOffset = width / 2 + wheelDepth;
    const wheelZOffset = depth/2 - 2;

    const wheelPositions = [
        [wheelXOffset, wheelY, wheelZOffset],
        [wheelXOffset, wheelY, -wheelZOffset],
        [-wheelXOffset, wheelY, wheelZOffset],
        [-wheelXOffset, wheelY, -wheelZOffset],
    ];

    for(const pos of wheelPositions) {
        for(let wx = -wheelRadius; wx <= wheelRadius; wx++) {
            for(let wy = -wheelRadius; wy <= wheelRadius; wy++) {
                if(wx*wx + wy*wy > wheelRadius * wheelRadius) continue;
                 for(let wz = -wheelDepth/2; wz <= wheelDepth/2; wz++) {
                     if (!canPlaceBlock()) break;
                     const finalPos: [number,number,number] = [
                         (Math.sign(pos[0]) * (Math.abs(pos[0]/s) + wz)) * s,
                         (pos[1]/s + wy) * s,
                         (pos[2]/s + wx) * s,
                     ];
                     objects.push(createBlock(finalPos, wheelColor, scale));
                     blockCount++;
                 }
            }
        }
    }

    // Headlights
    if(canPlaceBlock()){
        objects.push(createBlock([(width/2-1)*s, s, (depth/2 + 1)*s], lightColor, scale));
        blockCount++;
    }
    if(canPlaceBlock()){
        objects.push(createBlock([(-width/2+1)*s, s, (depth/2 + 1)*s], lightColor, scale));
        blockCount++;
    }

    // Brake lights
    if(canPlaceBlock()){
        objects.push(createBlock([(width/2-1)*s, s, (-depth/2 - 1)*s], brakeLightColor, scale));
        blockCount++;
    }
    if(canPlaceBlock()){
        objects.push(createBlock([(-width/2+1)*s, s, (-depth/2 - 1)*s], brakeLightColor, scale));
        blockCount++;
    }


    return { objects, blockCount };
};

// Generates a cloud of houses, trees, and cars.
const generateScene = (): Cluster[] => {
  const clusters: Cluster[] = [];

  const numTrees = randomIntInRange(10, 14);
  const numHouses = randomIntInRange(3, 8);
  const numCars = randomIntInRange(4, 8);

  // Generate Houses
  for (let i = 0; i < numHouses; i++) {
    const width = randomIntInRange(8, 14);
    const depth = randomIntInRange(10, 16);
    const height = randomIntInRange(5, 8);
    const houseData = buildHouse(width, depth, height, 1000);
    const houseCluster: Cluster = {
      uuid: uuidv4(),
      position: [0, 0, 0], // Position will be set by useWorldState
      rotation: [0, randomInRange(0, Math.PI * 2), 0],
      scale: [1, 1, 1],
      clusterParameters: {} as any,
      objects: houseData.objects,
      clusters: [],
    };
    clusters.push(houseCluster);
  }

  // Generate Trees
  for (let i = 0; i < numTrees; i++) {
    const trunkHeight = randomIntInRange(4, 10);
    const canopyRadius = randomIntInRange(3, 6);
    const treeData = buildTree(trunkHeight, canopyRadius, 500);
    const treeCluster: Cluster = {
      uuid: uuidv4(),
      position: [0, 0, 0], // Position will be set by useWorldState
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      clusterParameters: {} as any,
      objects: treeData.objects,
      clusters: [],
    };
    clusters.push(treeCluster);
  }
  
  // Generate Cars
  for (let i = 0; i < numCars; i++) {
    const carData = buildCar(4, 8, 2, 400);
    const carCluster: Cluster = {
      uuid: uuidv4(),
      position: [0, 0.5, 0], // Position will be set by useWorldState
      rotation: [0, randomInRange(0, Math.PI * 2), 0],
      scale: [1, 1, 1],
      clusterParameters: {} as any,
      objects: carData.objects,
      clusters: [],
    };
    clusters.push(carCluster);
  }

  return clusters;
};

export const houseGenerator = {
  generateScene,
};
