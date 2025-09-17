
import { v4 as uuidv4 } from 'uuid';
import { Cluster, InkexObject, Shape } from './world-types';

// Helper function to get random number in a range
const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;
const randomIntInRange = (min: number, max: number) => Math.floor(randomInRange(min, max + 1));

const createBlock = (
  position: [number, number, number],
  scale: [number, number, number],
  color?: [number, number, number, number]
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
): { objects: InkexObject[], dimensions: { width: number, depth: number, height: number } } => {
  const objects: InkexObject[] = [];

  const wallColor: [number, number, number, number] = [0.85, 0.78, 0.7, 1.0];
  const roofColor: [number, number, number, number] = Math.random() > 0.5 
    ? [0.7, 0.2, 0.2, 1.0] // Red-ish
    : [0.2, 0.3, 0.7, 1.0]; // Blue-ish

  // Build walls with non-uniform blocks
  let wallHeight = 0;
  for (let y = 0; y < height; y++) {
    const blockHeight = 1.0;
    let currentY = y * blockHeight;
    for (let x = -width / 2; x <= width / 2; x++) {
      for (let z = -depth / 2; z <= depth / 2; z++) {
        // Only create blocks for the outer walls
        if (x === -width / 2 || x === width / 2 || z === -depth / 2 || z === depth / 2) {
          const isDoorArea = z === depth / 2 && y >= 0 && y <= 2 && x >= -1 && x <= 1;
          if (isDoorArea) continue;
          const isWindowAreaLeft = x === -width / 2 && y >= 2 && y <= 3 && z >= -2 && z <= 2;
          if (isWindowAreaLeft) continue;
          const isWindowAreaRight = x === width / 2 && y >= 2 && y <= 3 && z >= -2 && z <= 2;
          if (isWindowAreaRight) continue;

          const blockScale: [number, number, number] = [1.0, blockHeight, 1.0];
          objects.push(createBlock([x, currentY + blockHeight / 2, z], blockScale, wallColor));
        }
      }
    }
    wallHeight = (y + 1) * blockHeight;
  }

  // Build V-shaped roof
  let roofY = wallHeight;
  const roofSlopeHeight = Math.ceil(width / 2);
  for (let y = 0; y < roofSlopeHeight; y++) {
    const blockHeight = 1.0;
    for (let z = -depth / 2; z <= depth / 2; z++) {
      const leftX = -width / 2 + y;
      const rightX = width / 2 - y;
      const blockScale: [number, number, number] = [1.0, blockHeight, 1.0];
      
      const posLeft: [number, number, number] = [leftX, roofY + blockHeight / 2, z];
      objects.push(createBlock(posLeft, blockScale, roofColor));
      
      if (leftX !== rightX) {
        const posRight: [number, number, number] = [rightX, roofY + blockHeight / 2, z];
        objects.push(createBlock(posRight, blockScale, roofColor));
      }
    }
    roofY += blockHeight;
  }

  const dimensions = { width, depth, height: roofY };
  return { objects, dimensions };
};

const buildTree = (
  trunkHeight: number,
  canopyRadius: number
): { objects: InkexObject[], dimensions: { width: number, depth: number, height: number } } => {
  const objects: InkexObject[] = [];

  const trunkColor: [number, number, number, number] = [0.4, 0.25, 0.15, 1.0];
  const leavesColor: [number, number, number, number] = [0.2, 0.6, 0.2, 1.0];
  const scale: [number, number, number] = [1, 1, 1];

  // Build trunk
  let currentY = 0;
  for (let y = 0; y < trunkHeight; y++) {
    const blockHeight = scale[1];
    objects.push(createBlock([0, currentY + blockHeight / 2, 0], scale, trunkColor));
    currentY += blockHeight;
  }

  // Build canopy (a sphere-like shape), only the outer shell
  const canopyBaseY = currentY;
  for (let y = 0; y <= canopyRadius * 2; y++) {
    for (let x = -canopyRadius; x <= canopyRadius; x++) {
      for (let z = -canopyRadius; z <= canopyRadius; z++) {
        const relativeX = x;
        const relativeY = y - canopyRadius;
        const relativeZ = z;
        const dist = Math.sqrt(relativeX*relativeX + relativeY*relativeY + relativeZ*relativeZ);
        
        if (dist >= canopyRadius - 1 && dist <= canopyRadius) {
          const blockHeight = scale[1];
          const finalY = canopyBaseY + relativeY + blockHeight / 2;
          if (finalY >= canopyBaseY) { // Ensure canopy blocks are above the trunk top
            objects.push(createBlock([x, finalY, z], scale, leavesColor));
          }
        }
      }
    }
  }
  const dimensions = { width: canopyRadius * 2, depth: canopyRadius * 2, height: trunkHeight + canopyRadius * 2 };
  return { objects, dimensions };
};

const buildCar = (
  baseWidth: number,
  baseDepth: number,
  baseHeight: number
): { objects: InkexObject[], dimensions: { width: number, depth: number, height: number } } => {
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

    let currentY = 0;

    // Body base - only the outer shell
    for (let y = 0; y < height; y++) {
        const blockHeight = scale[1];
        for (let x = -width / 2; x <= width / 2; x++) {
            for (let z = -depth / 2; z <= depth / 2; z++) {
                if(y === 0 || y === height -1 || x === -width/2 || x === width/2 || z === -depth/2 || z === depth/2) {
                    objects.push(createBlock([x * s, currentY + blockHeight / 2, z * s], scale, bodyColor));
                }
            }
        }
        currentY += blockHeight;
    }

    // Cabin
    const cabinWidth = width - 2;
    const cabinDepth = depth - 4;
    const cabinHeight = height;
    let cabinY = currentY;
    for (let y = 0; y < cabinHeight; y++) {
        const blockHeight = scale[1];
        for (let x = -cabinWidth / 2; x <= cabinWidth / 2; x++) {
            for (let z = -cabinDepth/2 + 2; z <= cabinDepth / 2 + 2; z++) {
                const isWindshield = z === cabinDepth/2 + 2 && y >= 0 && y < cabinHeight -1;
                const isRearWindow = z === -cabinDepth/2 + 2 && y >= 0 && y < cabinHeight -1;
                const isSideWindow = (x === -cabinWidth/2 || x === cabinWidth/2) && y >= 0 && y < cabinHeight - 1;
                
                // Only create the shell of the cabin
                if(y === 0 || y === cabinHeight - 1 || x === -cabinWidth/2 || x === cabinWidth/2 || z === -cabinDepth/2 + 2 || z === cabinDepth/2 + 2) {
                    if (isWindshield || isRearWindow || isSideWindow) {
                        objects.push(createBlock([x * s, cabinY + blockHeight / 2, z * s], scale, glassColor));
                    } else {
                        objects.push(createBlock([x * s, cabinY + blockHeight / 2, z * s], scale, bodyColor));
                    }
                }
            }
        }
        cabinY += blockHeight;
    }

    // Wheels (make them larger, 2x2x1 small cubes)
    const wheelDepth = 1;
    const wheelRadius = 1;
    const wheelY = 0.5 * scale[1];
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
                         (pos[1] / scale[1] + wy) * scale[1],
                         (pos[2]/s + wx) * s,
                     ];
                     objects.push(createBlock(finalPos, scale, wheelColor));
                 }
            }
        }
    }

    const headlightY = 0.5 * scale[1];

    // Headlights
    objects.push(createBlock([(width/2-1)*s, headlightY, (depth/2 + 1)*s], scale, lightColor));
    objects.push(createBlock([(-width/2+1)*s, headlightY, (depth/2 + 1)*s], scale, lightColor));

    // Brake lights
    objects.push(createBlock([(width/2-1)*s, headlightY, (-depth/2 - 1)*s], scale, brakeLightColor));
    objects.push(createBlock([(-width/2+1)*s, headlightY, (-depth/2 - 1)*s], scale, brakeLightColor));
    
    const dimensions = { width: (width + 2 * wheelDepth) * s, depth: depth * s, height: cabinY };
    return { objects, dimensions };
};

type PlacedObject = {
  x: number;
  z: number;
  width: number;
  depth: number;
};

// AABB collision check
const checkCollision = (a: PlacedObject, b: PlacedObject): boolean => {
    const buffer = 2; // Keep a small buffer between objects
    return (
        a.x < b.x + b.width + buffer &&
        a.x + a.width + buffer > b.x &&
        a.z < b.z + b.depth + buffer &&
        a.z + a.depth + buffer > b.z
    );
};

// Generates a city scene using a grid layout.
const generateScene = (onObjectPlaced?: (placed: number, total: number) => void): { clusters: Cluster[], carClusters: Cluster[] } => {
  const clusters: Cluster[] = [];
  const carClusters: Cluster[] = [];
  const MAX_GRID_AREA = 100; // The max area we want the city to occupy
  const placementGridSize = 40; 
  const lotSize = 35; 

  const numTrees = randomIntInRange(120, 200);
  const numHouses = randomIntInRange(40, 80);
  const numCars = randomIntInRange(50, 80);
  const totalObjects = numTrees + numHouses + numCars;
  let placedCount = 0;

  const placedObjects: PlacedObject[] = [];
  const maxPlacementAttempts = 20;
  
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;

  const placeObject = (
    builder: () => { objects: InkexObject[], dimensions: { width: number, depth: number, height: number } },
    type: 'house' | 'car' | 'tree',
    isGiant: boolean = false
  ) => {
    let attempts = 0;
    while (attempts < maxPlacementAttempts) {
      attempts++;
      const { objects, dimensions } = builder();
      const rotation = (type === 'house' || type === 'car') ? [0, [0, Math.PI/2, Math.PI, 3*Math.PI/2][randomIntInRange(0,3)], 0] : [0,0,0];
      
      const scale = isGiant ? 3 : 1;

      const w = (rotation[1] % Math.PI !== 0 ? dimensions.depth : dimensions.width) * scale;
      const d = (rotation[1] % Math.PI !== 0 ? dimensions.width : dimensions.depth) * scale;
      
      const isCentral = Math.random() < 0.4;
      const currentPlacementGridSize = isCentral ? placementGridSize * 0.5 : placementGridSize;

      const positionX = (randomIntInRange(0, currentPlacementGridSize - 1) - currentPlacementGridSize / 2) * lotSize + randomInRange(-lotSize/4, lotSize/4);
      const positionZ = (randomIntInRange(0, currentPlacementGridSize - 1) - currentPlacementGridSize / 2) * lotSize + randomInRange(-lotSize/4, lotSize/4);

      const newObject: PlacedObject = {
        x: positionX - w / 2,
        z: positionZ - d / 2,
        width: w,
        depth: d,
      };

      let hasCollision = false;
      for (const placed of placedObjects) {
        if (checkCollision(newObject, placed)) {
          hasCollision = true;
          break;
        }
      }

      if (!hasCollision) {
        placedObjects.push(newObject);
        const cluster: Cluster = {
          uuid: uuidv4(),
          position: [positionX, 0, positionZ],
          rotation: rotation as [number, number, number],
          scale: [scale, scale, scale],
          clusterParameters: {} as any,
          objects,
          clusters: [],
        };
        clusters.push(cluster);
        if (type === 'car') {
            carClusters.push(cluster);
        }
        placedCount++;
        onObjectPlaced?.(placedCount, totalObjects);
        
        minX = Math.min(minX, newObject.x);
        maxX = Math.max(maxX, newObject.x + newObject.width);
        minZ = Math.min(minZ, newObject.z);
        maxZ = Math.max(maxZ, newObject.z + newObject.depth);

        return; // Success, exit loop
      }
    }
    // Failed to place after max attempts
  };

  const objectsToPlace = [
      ...Array(numHouses).fill(() => placeObject(() => {
          const width = randomIntInRange(8, 14);
          const depth = randomIntInRange(10, 16);
          const height = randomIntInRange(5, 8);
          return buildHouse(width, depth, height);
      }, 'house')),
      ...Array(numCars).fill(() => placeObject(() => buildCar(4, 8, 2), 'car')),
      ...Array(numTrees).fill(() => {
        const isGiant = Math.random() < 0.15; // 15% chance to be a giant tree
        placeObject(() => {
            const trunkHeight = randomIntInRange(4, 10);
            const canopyRadius = randomIntInRange(3, 6);
            return buildTree(trunkHeight, canopyRadius);
        }, 'tree', isGiant);
      }),
  ];

  // Shuffle and place
  objectsToPlace.sort(() => Math.random() - 0.5).forEach(placeFn => placeFn());

  // --- Auto-scaling logic ---
  const cityWidth = maxX - minX;
  const cityDepth = maxZ - minZ;

  const scaleFactorX = cityWidth > MAX_GRID_AREA ? MAX_GRID_AREA / cityWidth : 1;
  const scaleFactorZ = cityDepth > MAX_GRID_AREA ? MAX_GRID_AREA / cityDepth : 1;
  const scaleFactor = Math.min(scaleFactorX, scaleFactorZ, 1);

  if (scaleFactor < 1) {
    const centerX = (minX + maxX) / 2;
    const centerZ = (minZ + maxZ) / 2;

    for (const cluster of clusters) {
        const originalX = cluster.position[0];
        const originalZ = cluster.position[2];

        // Translate to origin, scale, then translate back
        const newX = (originalX - centerX) * scaleFactor + centerX * scaleFactor;
        const newZ = (originalZ - centerZ) * scaleFactor + centerZ * scaleFactor;

        cluster.position[0] = newX;
        cluster.position[2] = newZ;
        
        // Also scale the cluster itself down
        cluster.scale = [cluster.scale[0] * scaleFactor, cluster.scale[1] * scaleFactor, cluster.scale[2] * scaleFactor];
    }
  }
  
  return { clusters, carClusters };
};


export const houseGenerator = {
  generateScene,
};
