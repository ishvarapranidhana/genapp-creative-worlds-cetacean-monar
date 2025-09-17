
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
  const placementGridSize = 20; // Reduced from 40
  const lotSize = 25; // Reduced from 35

  const numHouses = randomIntInRange(80, 160);
  let placedCount = 0;

  const placedObjects: PlacedObject[] = [];
  const maxPlacementAttempts = 20;

  for (let i = 0; i < numHouses; i++) {
    let attempts = 0;
    while (attempts < maxPlacementAttempts) {
      attempts++;
      
      const baseWidth = randomIntInRange(4, 8) * 2; // Ensure even numbers for easier wall construction
      const baseDepth = randomIntInRange(5, 10) * 2;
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
    const wallThickness = 1; // Use a block size as the wall thickness
    const buildingGeometries: THREE.BufferGeometry[] = [];

    // --- Generate Walls (Hollow with Windows) ---
    for (let y = 0; y < numFloors * floorHeight; y += wallThickness) {
        for (let x = -baseWidth / 2; x < baseWidth / 2; x += wallThickness) {
            // Front and Back walls
            // Skip a block to create a window? (and not on ground floor)
            if (y > wallThickness && Math.random() > 0.6) continue;
            
            const frontWallBlock = new THREE.BoxGeometry(wallThickness, wallThickness, wallThickness);
            frontWallBlock.translate(x + wallThickness / 2, y + wallThickness / 2, baseDepth / 2 - wallThickness / 2);
            buildingGeometries.push(frontWallBlock);

            const backWallBlock = new THREE.BoxGeometry(wallThickness, wallThickness, wallThickness);
            backWallBlock.translate(x + wallThickness / 2, y + wallThickness / 2, -baseDepth / 2 + wallThickness / 2);
            buildingGeometries.push(backWallBlock);
        }

        for (let z = -baseDepth / 2 + wallThickness; z < baseDepth / 2 - wallThickness; z += wallThickness) {
             // Side walls
             if (y > wallThickness && Math.random() > 0.7) continue;

            const leftWallBlock = new THREE.BoxGeometry(wallThickness, wallThickness, wallThickness);
            leftWallBlock.translate(baseWidth / 2 - wallThickness / 2, y + wallThickness / 2, z + wallThickness / 2);
            buildingGeometries.push(leftWallBlock);

            const rightWallBlock = new THREE.BoxGeometry(wallThickness, wallThickness, wallThickness);
            rightWallBlock.translate(-baseWidth / 2 + wallThickness / 2, y + wallThickness / 2, z + wallThickness / 2);
            buildingGeometries.push(rightWallBlock);
        }
    }

    // --- Generate Roof ---
    const totalHeight = numFloors * floorHeight;
    const roofHeight = Math.min(baseWidth, baseDepth) * 0.4;
    const roofOverhang = 0.5;

    const roofShape = new THREE.Shape();
    roofShape.moveTo(-baseWidth / 2 - roofOverhang, totalHeight);
    roofShape.lineTo(0, totalHeight + roofHeight);
    roofShape.lineTo(baseWidth / 2 + roofOverhang, totalHeight);
    roofShape.closePath();

    const extrudeSettings = {
        steps: 1,
        depth: baseDepth + (roofOverhang * 2),
        bevelEnabled: false,
    };
    
    const roofExtrudeGeom = new THREE.ExtrudeGeometry(roofShape, extrudeSettings);
    roofExtrudeGeom.translate(0, 0, -baseDepth / 2 - roofOverhang);


    const buildingGeometry = BufferGeometryUtils.mergeGeometries(buildingGeometries);
    const roofGeometry = new THREE.BufferGeometry().copy(roofExtrudeGeom);
    roofExtrudeGeom.dispose();


    return {
      buildingGeometry,
      roofGeometry
    }
};

export const houseGenerator = {
  generateSceneLayout,
  generateHouseGeometries,
};
