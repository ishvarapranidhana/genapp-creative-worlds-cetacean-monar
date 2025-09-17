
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
  height: number
): { objects: InkexObject[] } => {
  const objects: InkexObject[] = [];

  const wallColor: [number, number, number, number] = [0.85, 0.78, 0.7, 1.0];
  const roofColor: [number, number, number, number] = [0.4, 0.25, 0.2, 1.0];

  // Build walls with non-uniform blocks
  for (let y = 0; y < height; y++) {
    for (let x = -width / 2; x <= width / 2; x++) {
      for (let z = -depth / 2; z <= depth / 2; z++) {
        if (x === -width / 2 || x === width / 2 || z === -depth / 2 || z === depth / 2) {
          const isDoorArea = z === depth / 2 && y >= 0 && y <= 2 && x >= -1 && x <= 1;
          if (isDoorArea) continue;
          const isWindowAreaLeft = x === -width / 2 && y >= 2 && y <= 3 && z >= -2 && z <= 2;
          if (isWindowAreaLeft) continue;
          const isWindowAreaRight = x === width / 2 && y >= 2 && y <= 3 && z >= -2 && z <= 2;
          if (isWindowAreaRight) continue;

          const blockScale: [number, number, number] = [randomInRange(0.8, 1.2), randomInRange(0.8, 1.2), randomInRange(0.8, 1.2)];
          objects.push(createBlock([x, y, z], wallColor, blockScale));
        }
      }
    }
  }

  // Build V-shaped roof
  const roofHeight = Math.ceil(width / 2);
  for (let y = 0; y < roofHeight; y++) {
    for (let z = -depth / 2; z <= depth / 2; z++) {
      const leftX = -width / 2 + y;
      const rightX = width / 2 - y;
      const blockScale: [number, number, number] = [randomInRange(0.8, 1.2), randomInRange(0.8, 1.2), randomInRange(0.8, 1.2)];
      objects.push(createBlock([leftX, height + y, z], roofColor, blockScale));
      if (leftX !== rightX) {
        objects.push(createBlock([rightX, height + y, z], roofColor, blockScale));
      }
    }
  }

  return { objects };
};

const buildTree = (
  trunkHeight: number,
  canopyRadius: number
): { objects: InkexObject[] } => {
  const objects: InkexObject[] = [];

  const trunkColor: [number, number, number, number] = [0.4, 0.25, 0.15, 1.0];
  const leavesColor: [number, number, number, number] = [0.2, 0.6, 0.2, 1.0];

  // Build trunk
  for (let y = 0; y < trunkHeight; y++) {
    objects.push(createBlock([0, y, 0], trunkColor));
  }

  // Build canopy (a sphere-like shape)
  for (let y = -canopyRadius; y <= canopyRadius; y++) {
    for (let x = -canopyRadius; x <= canopyRadius; x++) {
      for (let z = -canopyRadius; z <= canopyRadius; z++) {
        if (x * x + y * y + z * z <= canopyRadius * canopyRadius) {
          objects.push(createBlock([x, y + trunkHeight + canopyRadius, z], leavesColor));
        }
      }
    }
  }
  return { objects };
};

const buildCar = (
  baseWidth: number,
  baseDepth: number,
  baseHeight: number
): { objects: InkexObject[] } => {
    const objects: InkexObject[] = [];
    const scale: [number, number, number] = [0.5, 0.5, 0.5];
    const s = scale[0]; // Cube size

    const bodyColor: [number, number, number, number] = [randomInRange(0.5, 0.9), randomInRange(0.1, 0.4), randomInRange(0.1, 0.4), 1.0];
    const wheelColor: [number, number, number, number] = [0.1, 0.1, 0.1, 1.0];
    const glassColor: [number, number, number, number] = [0.6, 0.8, 1.0, 0.7];
    const lightColor: [number, number, number, number] = [1.0, 1.0, 0.6, 1.0];
    const brakeLightColor: [number, number, number, number] = [1.0, 0.2, 0.2, 1.0];

    // All dimensions are in terms of small cubes
    const width = baseWidth * 2;
    const depth = baseDepth * 2;
    const height = baseHeight * 2;

    // Body base
    for (let y = 0; y < height; y++) {
        for (let x = -width / 2; x <= width / 2; x++) {
            for (let z = -depth / 2; z <= depth / 2; z++) {
                objects.push(createBlock([x * s, y * s, z * s], bodyColor, scale));
            }
        }
    }

    // Cabin
    const cabinWidth = width - 2;
    const cabinDepth = depth - 4;
    const cabinHeight = height;
    for (let y = height; y < height + cabinHeight; y++) {
        for (let x = -cabinWidth / 2; x <= cabinWidth / 2; x++) {
            for (let z = -cabinDepth/2 + 2; z <= cabinDepth / 2 + 2; z++) {
                const isWindshield = z === cabinDepth/2 + 2 && y >= height && y < height + cabinHeight -1;
                const isRearWindow = z === -cabinDepth/2 + 2 && y >= height && y < height + cabinHeight -1;
                const isSideWindow = (x === -cabinWidth/2 || x === cabinWidth/2) && y >= height && y < height + cabinHeight - 1;

                if (isWindshield || isRearWindow || isSideWindow) {
                    objects.push(createBlock([x * s, y * s, z * s], glassColor, scale));
                } else {
                    objects.push(createBlock([x * s, y * s, z * s], bodyColor, scale));
                }
            }
        }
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
                     const finalPos: [number,number,number] = [
                         (Math.sign(pos[0]) * (Math.abs(pos[0]/s) + wz)) * s,
                         (pos[1]/s + wy) * s,
                         (pos[2]/s + wx) * s,
                     ];
                     objects.push(createBlock(finalPos, wheelColor, scale));
                 }
            }
        }
    }

    // Headlights
    objects.push(createBlock([(width/2-1)*s, s, (depth/2 + 1)*s], lightColor, scale));
    objects.push(createBlock([(-width/2+1)*s, s, (depth/2 + 1)*s], lightColor, scale));

    // Brake lights
    objects.push(createBlock([(width/2-1)*s, s, (-depth/2 - 1)*s], brakeLightColor, scale));
    objects.push(createBlock([(-width/2+1)*s, s, (-depth/2 - 1)*s], brakeLightColor, scale));


    return { objects };
};

// Generates a city scene using a grid layout.
const generateScene = (): Cluster[] => {
  const clusters: Cluster[] = [];
  const gridSize = 10;
  const lotSize = 30;

  const numTrees = randomIntInRange(30, 42);
  const numHouses = randomIntInRange(9, 24);
  const numCars = randomIntInRange(12, 24);

  const availableHouseLots: {x: number, z: number}[] = [];
  for (let i = 0; i < gridSize; i++) {
    for (let j = 0; j < gridSize; j++) {
      if (Math.random() > 0.4) { // 60% chance of being a house lot
        availableHouseLots.push({x: i, z: j});
      }
    }
  }

  // Generate Houses on the grid
  for (let i = 0; i < numHouses; i++) {
    if (availableHouseLots.length === 0) break;
    
    const lotIndex = randomIntInRange(0, availableHouseLots.length - 1);
    const lot = availableHouseLots.splice(lotIndex, 1)[0];

    const width = randomIntInRange(8, 14);
    const depth = randomIntInRange(10, 16);
    const height = randomIntInRange(5, 8);
    const houseData = buildHouse(width, depth, height);

    const houseCluster: Cluster = {
      uuid: uuidv4(),
      position: [
        (lot.x - gridSize / 2) * lotSize + randomInRange(-5, 5), 
        0, 
        (lot.z - gridSize / 2) * lotSize + randomInRange(-5, 5)
      ],
      rotation: [0, randomInRange(0, Math.PI * 2), 0],
      scale: [1, 1, 1],
      clusterParameters: {} as any,
      objects: houseData.objects,
      clusters: [],
    };
    clusters.push(houseCluster);

    // Place a car near the house
    if (i < numCars) {
      const carData = buildCar(4, 8, 2);
      const carCluster: Cluster = {
        uuid: uuidv4(),
        position: [
          houseCluster.position[0] + randomInRange(-15, 15),
          0.5, 
          houseCluster.position[2] + randomInRange(-15, 15)
        ],
        rotation: [0, randomInRange(0, Math.PI * 2), 0],
        scale: [1, 1, 1],
        clusterParameters: {} as any,
        objects: carData.objects,
        clusters: [],
      };
      clusters.push(carCluster);
    }
  }
  
  // Generate Trees along the grid lanes
  for (let i = 0; i < numTrees; i++) {
    const trunkHeight = randomIntInRange(4, 10);
    const canopyRadius = randomIntInRange(3, 6);
    const treeData = buildTree(trunkHeight, canopyRadius);
    
    const x = (randomIntInRange(0, gridSize) - gridSize / 2) * lotSize - (lotSize/2);
    const z = (randomIntInRange(0, gridSize) - gridSize / 2) * lotSize + randomInRange(-gridSize*lotSize/2, gridSize*lotSize/2);

    const treeCluster: Cluster = {
      uuid: uuidv4(),
      position: Math.random() > 0.5 ? [x, 0, z] : [z, 0, x], // Place along X or Z grid lines
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      clusterParameters: {} as any,
      objects: treeData.objects,
      clusters: [],
    };
    clusters.push(treeCluster);
  }

  return clusters;
};

export const houseGenerator = {
  generateScene,
};
