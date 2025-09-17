
import { v4 as uuidv4 } from 'uuid';
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;
const randomIntInRange = (min: number, max: number) => Math.floor(randomInRange(min, max + 1));

export interface HouseLayout {
  uuid: string;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
  baseWidth: number;
  baseDepth: number;
  numFloors: number;
}

type PlacedObject = {
  x: number;
  z: number;
  width: number;
  depth: number;
};

const checkCollision = (a: PlacedObject, b: PlacedObject): boolean => {
    const buffer = 4; // Increased buffer for better spacing
    return (
        a.x < b.x + b.width + buffer &&
        a.x + a.width + buffer > b.x &&
        a.z < b.z + b.depth + buffer &&
        a.z + a.depth + buffer > b.z
    );
};

const generateSceneLayout = (onObjectPlaced?: (placed: number, total: number) => void): HouseLayout[] => {
  const layouts: HouseLayout[] = [];
  const placementGridSize = 40; 
  const lotSize = 35; 

  const numHouses = randomIntInRange(80, 160);
  let placedCount = 0;

  const placedObjects: PlacedObject[] = [];
  const maxPlacementAttempts = 20;

  for (let i = 0; i < numHouses; i++) {
    let attempts = 0;
    while (attempts < maxPlacementAttempts) {
      attempts++;
      
      const baseWidth = randomIntInRange(8, 14);
      const baseDepth = randomIntInRange(10, 16);
      const numFloors = randomIntInRange(2, 4);
      const rotationY = [0, Math.PI/2, Math.PI, 3*Math.PI/2][randomIntInRange(0,3)];
      
      const w = (rotationY % Math.PI !== 0 ? baseDepth : baseWidth);
      const d = (rotationY % Math.PI !== 0 ? baseWidth : baseDepth);
      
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
        layouts.push({
            uuid: uuidv4(),
            position: [positionX, 0, positionZ],
            rotation: [0, rotationY, 0],
            scale: [1, 1, 1],
            baseWidth,
            baseDepth,
            numFloors,
        });
        placedCount++;
        onObjectPlaced?.(placedCount, numHouses);
        break; // Exit while loop and go to next house
      }
    }
  }
  
  return layouts;
};


const generateHouseGeometries = (layout: HouseLayout) => {
    const { baseWidth, baseDepth, numFloors } = layout;
    const floorHeight = 3;
    const totalHeight = numFloors * floorHeight;

    const buildingGeometries: THREE.BoxGeometry[] = [];
    const roofGeometries: THREE.BoxGeometry[] = [];

    // Build floors and walls
    for (let floor = 0; floor < numFloors; floor++) {
        const yOffset = floor * floorHeight;
        
        // Floor
        for (let x = 0; x < baseWidth; x++) {
            for (let z = 0; z < baseDepth; z++) {
                const block = new THREE.BoxGeometry(1, 1, 1);
                block.translate(
                    x - baseWidth / 2 + 0.5,
                    yOffset + 0.5,
                    z - baseDepth / 2 + 0.5
                );
                buildingGeometries.push(block);
            }
        }

        // Walls
        for (let y = 1; y < floorHeight; y++) {
            for (let x = 0; x < baseWidth; x++) {
                for (let z = 0; z < baseDepth; z++) {
                    if (x === 0 || x === baseWidth - 1 || z === 0 || z === baseDepth - 1) {
                         const block = new THREE.BoxGeometry(1, 1, 1);
                         block.translate(
                            x - baseWidth / 2 + 0.5,
                            yOffset + y + 0.5,
                            z - baseDepth / 2 + 0.5
                         );
                         buildingGeometries.push(block);
                    }
                }
            }
        }
    }

    // Build roof
    const roofLayers = Math.min(Math.floor(baseWidth / 2), Math.floor(baseDepth / 2));
    for (let y = 0; y < roofLayers; y++) {
        const roofWidth = baseWidth - y * 2;
        const roofDepth = baseDepth - y * 2;
        if (roofWidth <= 0 || roofDepth <= 0) break;

        for (let x = 0; x < roofWidth; x++) {
            for (let z = 0; z < roofDepth; z++) {
                const block = new THREE.BoxGeometry(1, 1, 1);
                block.translate(
                    x - roofWidth / 2 + 0.5 + y,
                    totalHeight + y + 0.5,
                    z - roofDepth / 2 + 0.5 + y
                );
                roofGeometries.push(block);
            }
        }
    }
    
    let mergedBuildingGeom = new THREE.BufferGeometry();
    if(buildingGeometries.length > 0) {
      mergedBuildingGeom = BufferGeometryUtils.mergeGeometries(buildingGeometries);
    }
    
    let mergedRoofGeom = new THREE.BufferGeometry();
    if(roofGeometries.length > 0) {
      mergedRoofGeom = BufferGeometryUtils.mergeGeometries(roofGeometries);
    }
    
    return {
      buildingGeometry: mergedBuildingGeom,
      roofGeometry: mergedRoofGeom
    }
};

export const houseGenerator = {
  generateSceneLayout,
  generateHouseGeometries,
};
