import { v4 as uuidv4 } from 'uuid';
import { Cluster, InkexObject, Shape } from './world-types';
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;
const randomIntInRange = (min: number, max: number) => Math.floor(randomInRange(min, max + 1));

const createSingleBlockAsObject = (
  position: [number, number, number],
  scale: [number, number, number],
  color?: [number, number, number, number]
): Shape => {
  return {
    uuid: uuidv4(),
    type: 'shape',
    shapeType: 'box',
    position,
    rotation: [0, 0, 0],
    scale,
    colorRGBA: color || [0.8, 0.8, 0.9, 1.0],
  };
};

const buildHouse = (
  baseWidth: number,
  baseDepth: number,
  numFloors: number
): { objects: InkexObject[], dimensions: { width: number, depth: number, height: number } } => {
  const wallThickness = 1;
  const floorHeight = 4;
  const totalHeight = numFloors * floorHeight;

  let allGeometries: THREE.BoxGeometry[] = [];

  for (let y = 0; y < totalHeight; y++) {
    const layerGeometries: THREE.BoxGeometry[] = [];
    const isRoofLayer = y >= totalHeight - 2;
    const isFloorLayer = y % floorHeight === 0;

    for (let x = 0; x < baseWidth; x++) {
      for (let z = 0; z < baseDepth; z++) {
        const isWall = x === 0 || x === baseWidth - 1 || z === 0 || z === baseDepth - 1;
        
        let shouldPlaceBlock = false;
        
        if (isRoofLayer) {
            const roofWidth = baseWidth - (y - (totalHeight - 2));
            const roofDepth = baseDepth - (y - (totalHeight - 2));
            if (x >= (baseWidth - roofWidth) / 2 && x < (baseWidth + roofWidth) / 2 &&
                z >= (baseDepth - roofDepth) / 2 && z < (baseDepth + roofDepth) / 2) {
                shouldPlaceBlock = true;
            }
        } else if (isFloorLayer) {
          shouldPlaceBlock = true; // Solid floor
        } else if (isWall) {
          shouldPlaceBlock = true;
        }

        if (shouldPlaceBlock) {
          const blockGeo = new THREE.BoxGeometry(1, 1, 1);
          blockGeo.translate(
            x - baseWidth / 2 + 0.5,
            y + 0.5,
            z - baseDepth / 2 + 0.5
          );
          layerGeometries.push(blockGeo);
        }
      }
    }
    if(layerGeometries.length > 0) {
        allGeometries.push(...layerGeometries);
    }
  }

  if (allGeometries.length === 0) {
    return { objects: [], dimensions: { width: baseWidth, depth: baseDepth, height: totalHeight } };
  }

  const mergedGeometry = BufferGeometryUtils.mergeGeometries(allGeometries);
  mergedGeometry.computeBoundingSphere(); // Important for rendering

  const houseMesh = new THREE.Mesh(mergedGeometry);
  
  const finalObject: InkexObject = {
      uuid: uuidv4(),
      type: 'shape',
      shapeType: 'box', // conceptually it is a box, but the geometry is complex
      position: [0, 0, 0], // The geometry is already centered
      rotation: [0, 0, 0],
      scale: [1, 1, 1],
      // @ts-ignore
      geometry: mergedGeometry, // Pass the merged geometry
      colorRGBA: [0.9, 0.9, 1.0, 1.0]
  };


  return { 
    objects: [finalObject], 
    dimensions: { width: baseWidth, depth: baseDepth, height: totalHeight } 
  };
};

const buildTree = (
  trunkHeight: number,
  canopyRadius: number
): { objects: InkexObject[], dimensions: { width: number, depth: number, height: number } } => {
    const objects: InkexObject[] = [];
    objects.push(createSingleBlockAsObject([0, trunkHeight / 2, 0], [1, trunkHeight, 1]));
    objects.push(createSingleBlockAsObject([0, trunkHeight + canopyRadius, 0], [canopyRadius*2, canopyRadius*2, canopyRadius*2]));
    return { objects, dimensions: { width: canopyRadius * 2, depth: canopyRadius * 2, height: trunkHeight + canopyRadius * 2 } };
};

const buildCar = (
  baseWidth: number,
  baseDepth: number,
  baseHeight: number
): { objects: InkexObject[], dimensions: { width: number, depth: number, height: number } } => {
    const objects: InkexObject[] = [];
     objects.push(createSingleBlockAsObject([0, baseHeight / 2, 0], [baseWidth, baseHeight, baseDepth]));
    return { objects, dimensions: { width: baseWidth, depth: baseDepth, height: baseHeight } };
};

type PlacedObject = {
  x: number;
  z: number;
  width: number;
  depth: number;
};

const checkCollision = (a: PlacedObject, b: PlacedObject): boolean => {
    const buffer = 2; 
    return (
        a.x < b.x + b.width + buffer &&
        a.x + a.width + buffer > b.x &&
        a.z < b.z + b.depth + buffer &&
        a.z + a.depth + buffer > b.z
    );
};

const generateScene = (onObjectPlaced?: (placed: number, total: number) => void): { clusters: Cluster[], carClusters: Cluster[] } => {
  const clusters: Cluster[] = [];
  const carClusters: Cluster[] = [];
  const MAX_GRID_AREA = 100;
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
      const d = (rotation[1] % Math.PI !== 0 ? dimensions.width : dimensions.height) * scale;
      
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

        return; 
      }
    }
  };

  const objectsToPlace = [
      ...Array(numHouses).fill(() => placeObject(() => {
          const width = randomIntInRange(8, 14);
          const depth = randomIntInRange(10, 16);
          const height = randomIntInRange(2, 4);
          return buildHouse(width, depth, height);
      }, 'house')),
      ...Array(numCars).fill(() => placeObject(() => buildCar(4, 8, 2), 'car')),
      ...Array(numTrees).fill(() => {
        const isGiant = Math.random() < 0.15;
        placeObject(() => {
            const trunkHeight = randomIntInRange(4, 10);
            const canopyRadius = randomIntInRange(3, 6);
            return buildTree(trunkHeight, canopyRadius);
        }, 'tree', isGiant);
      }),
  ];

  objectsToPlace.sort(() => Math.random() - 0.5).forEach(placeFn => placeFn());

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

        const newX = (originalX - centerX) * scaleFactor + centerX * scaleFactor;
        const newZ = (originalZ - centerZ) * scaleFactor + centerZ * scaleFactor;

        cluster.position[0] = newX;
        cluster.position[2] = newZ;
        
        cluster.scale = [cluster.scale[0] * scaleFactor, cluster.scale[1] * scaleFactor, cluster.scale[2] * scaleFactor];
    }
  }
  
  return { clusters, carClusters };
};

export const houseGenerator = {
  generateScene,
};
