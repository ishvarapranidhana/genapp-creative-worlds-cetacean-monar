
import { v4 as uuidv4 } from 'uuid';
import { Cluster, InkexObject, Shape } from './world-types';
import * as THREE from 'three';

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

// NOTE: This is a temporary stable version to fix a server startup loop.
// The complex mesh generation will be re-implemented.
const buildHouse = (
  width: number,
  depth: number,
  height: number
): { objects: InkexObject[], dimensions: { width: number, depth: number, height: number } } => {
  const objects: InkexObject[] = [];
  objects.push(createBlock([0, height/2, 0], [width, height, depth]));
  return { objects, dimensions: { width, depth, height } };
};

const buildTree = (
  trunkHeight: number,
  canopyRadius: number
): { objects: InkexObject[], dimensions: { width: number, depth: number, height: number } } => {
    const objects: InkexObject[] = [];
    objects.push(createBlock([0, trunkHeight / 2, 0], [1, trunkHeight, 1]));
    objects.push(createBlock([0, trunkHeight + canopyRadius, 0], [canopyRadius*2, canopyRadius*2, canopyRadius*2]));
    return { objects, dimensions: { width: canopyRadius * 2, depth: canopyRadius * 2, height: trunkHeight + canopyRadius * 2 } };
};

const buildCar = (
  baseWidth: number,
  baseDepth: number,
  baseHeight: number
): { objects: InkexObject[], dimensions: { width: number, depth: number, height: number } } => {
    const objects: InkexObject[] = [];
     objects.push(createBlock([0, baseHeight / 2, 0], [baseWidth, baseHeight, baseDepth]));
    return { objects, dimensions: { width: baseWidth, depth: baseDepth, height: baseHeight } };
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

  const numTrees = randomIntInRange(240, 400);
  const numHouses = randomIntInRange(80, 160);
  const numCars = randomIntInRange(100, 160);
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
