import { v4 as uuidv4 } from 'uuid';
import { Cluster, InkexObject, Shape } from './world-types';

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

export const houseGenerator = {
  generateSceneLayout,
};
