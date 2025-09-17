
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

export interface TreeLayout {
  uuid: string;
  position: [number, number, number];
  scale: number;
}

export interface CarLayout {
  uuid: string;
  position: [number, number, number];
  rotation: [number, number, number];
}

type PlacedObject = {
  x: number;
  z: number;
  width: number;
  depth: number;
};

const checkCollision = (a: PlacedObject, b: PlacedObject): boolean => {
    const buffer = 4; 
    return (
        a.x < b.x + b.width + buffer &&
        a.x + a.width + buffer > b.x &&
        a.z < b.z + b.depth + buffer &&
        a.z + a.depth + buffer > b.z
    );
};

const generateSceneLayout = (onObjectPlaced?: (placed: number, total: number) => void): HouseLayout[] => {
  const layouts: HouseLayout[] = [];
  const placementGridSize = 12; 
  const lotSize = 25;

  const numHouses = randomIntInRange(78, 156);
  let placedCount = 0;

  const placedObjects: PlacedObject[] = [];
  const maxPlacementAttempts = 20;

  for (let i = 0; i < numHouses; i++) {
    let attempts = 0;
    while (attempts < maxPlacementAttempts) {
      attempts++;
      
      const baseWidth = randomIntInRange(4, 8) * 2; 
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
            scale: [0.21, 0.21, 0.21],
            baseWidth,
            baseDepth,
            numFloors,
        });
        placedCount++;
        onObjectPlaced?.(placedCount, numHouses);
        break; 
      }
    }
  }

  
  if (layouts.length === 0) return [];

  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const layout of layouts) {
      minX = Math.min(minX, layout.position[0]);
      maxX = Math.max(maxX, layout.position[0]);
      minZ = Math.min(minZ, layout.position[2]);
      maxZ = Math.max(maxZ, layout.position[2]);
  }

  const centerX = (minX + maxX) / 2;
  const centerZ = (minZ + maxZ) / 2;
  const actualWidth = maxX - minX;
  const actualDepth = maxZ - minZ;

  const targetSize = placementGridSize * lotSize * 0.5;
  
  const scaleFactor = Math.min(targetSize / actualWidth, targetSize / actualDepth);

  const scaledLayouts = layouts.map(layout => {
    const centeredX = layout.position[0] - centerX;
    const centeredZ = layout.position[2] - centerZ;
    
    const scaledX = centeredX * scaleFactor;
    const scaledZ = centeredZ * scaleFactor;

    return {
      ...layout,
      position: [scaledX, layout.position[1], scaledZ] as [number, number, number],
    };
  });
  
  return scaledLayouts;
};

const generateHouseGeometries = (layout: HouseLayout) => {
    const { baseWidth, baseDepth, numFloors } = layout;
    const floorHeight = 3;
    const wallThickness = 1; 
    const buildingGeometries: THREE.BufferGeometry[] = [];

    for (let y = 0; y < numFloors * floorHeight; y += wallThickness) {
        
        if (y > 0 && y % floorHeight === 0) {
            const floorGeom = new THREE.BoxGeometry(baseWidth - wallThickness, wallThickness, baseDepth - wallThickness);
            floorGeom.translate(0, y - wallThickness/2, 0);
            buildingGeometries.push(floorGeom);
        }

        for (let x = -baseWidth / 2; x < baseWidth / 2; x += wallThickness) {
            
            const isWindow = y > 0 && y < (numFloors * floorHeight - wallThickness) && Math.random() > 0.4;
            if (isWindow) continue;
            
            const frontWallBlock = new THREE.BoxGeometry(wallThickness, wallThickness, wallThickness);
            frontWallBlock.translate(x + wallThickness / 2, y + wallThickness / 2, baseDepth / 2 - wallThickness / 2);
            buildingGeometries.push(frontWallBlock);

            const backWallBlock = new THREE.BoxGeometry(wallThickness, wallThickness, wallThickness);
            backWallBlock.translate(x + wallThickness / 2, y + wallThickness / 2, -baseDepth / 2 + wallThickness / 2);
            buildingGeometries.push(backWallBlock);
        }

        for (let z = -baseDepth / 2 + wallThickness; z < baseDepth / 2 - wallThickness; z += wallThickness) {
            
            const isWindow = y > 0 && y < (numFloors * floorHeight - wallThickness) && Math.random() > 0.5;
            if (isWindow) continue;

            const leftWallBlock = new THREE.BoxGeometry(wallThickness, wallThickness, wallThickness);
            leftWallBlock.translate(baseWidth / 2 - wallThickness / 2, y + wallThickness / 2, z + wallThickness / 2);
            buildingGeometries.push(leftWallBlock);

            const rightWallBlock = new THREE.BoxGeometry(wallThickness, wallThickness, wallThickness);
            rightWallBlock.translate(-baseWidth / 2 + wallThickness / 2, y + wallThickness / 2, z + wallThickness / 2);
            buildingGeometries.push(rightWallBlock);
        }
    }

    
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


    const buildingGeometry = buildingGeometries.length > 0 ? BufferGeometryUtils.mergeGeometries(buildingGeometries) : new THREE.BufferGeometry();
    const roofGeometry = new THREE.BufferGeometry().copy(roofExtrudeGeom);
    roofExtrudeGeom.dispose();
    buildingGeometries.forEach(g => g.dispose());


    return {
      buildingGeometry,
      roofGeometry
    }
};

const generateTreeLayouts = (houseLayouts: HouseLayout[]): TreeLayout[] => {
    const treeLayouts: TreeLayout[] = [];
    if (houseLayouts.length === 0) return [];
    const numTrees = houseLayouts.length * randomIntInRange(1, 3);
    const placedHouses: PlacedObject[] = houseLayouts.map(h => ({
        x: h.position[0],
        z: h.position[2],
        width: h.baseWidth * h.scale[0],
        depth: h.baseDepth * h.scale[2],
    }));

    for (let i = 0; i < numTrees; i++) {
        const house = houseLayouts[Math.floor(Math.random() * houseLayouts.length)];
        const offsetX = randomInRange(-20, 20);
        const offsetZ = randomInRange(-20, 20);
        const treePos: PlacedObject = { x: house.position[0] + offsetX, z: house.position[2] + offsetZ, width: 2, depth: 2 };
        
        let hasCollision = placedHouses.some(h => checkCollision(treePos, h));
        if (!hasCollision) {
            treeLayouts.push({
                uuid: uuidv4(),
                position: [treePos.x, 0, treePos.z],
                scale: Math.random() < 0.1 ? 3.0 : 1.0,
            });
        }
    }
    return treeLayouts;
};

const generateCarLayouts = (houseLayouts: HouseLayout[]): CarLayout[] => {
    const carLayouts: CarLayout[] = [];
    if (houseLayouts.length === 0) return [];
    const numCars = Math.floor(houseLayouts.length * randomInRange(0.5, 1.5));
    
    for (let i = 0; i < numCars; i++) {
        const house = houseLayouts[Math.floor(Math.random() * houseLayouts.length)];
        
        // Decide which side of the house to park on
        const sideIsX = Math.random() > 0.5; // Park along X-axis relative to house or Z-axis
        const sideSign = Math.random() > 0.5 ? 1 : -1;

        let carRotation = house.rotation[1];
        let positionOffset: THREE.Vector3;

        const houseWidth = house.baseWidth * house.scale[0];
        const houseDepth = house.baseDepth * house.scale[2];
        const carLength = 4; 

        if (sideIsX) {
            // Park parallel to the house's depth (along Z-axis of house)
            const offsetX = (houseWidth / 2 + 3) * sideSign;
            const offsetZ = randomInRange(-houseDepth / 2, houseDepth / 2);
            positionOffset = new THREE.Vector3(offsetX, 0.5, offsetZ);
            carRotation += sideSign > 0 ? 0 : Math.PI;
        } else {
            // Park parallel to the house's width (along X-axis of house)
            const offsetX = randomInRange(-houseWidth / 2, houseWidth / 2);
            const offsetZ = (houseDepth / 2 + carLength/2 + 1) * sideSign;
            positionOffset = new THREE.Vector3(offsetX, 0.5, offsetZ);
            carRotation += sideSign > 0 ? Math.PI / 2 : -Math.PI / 2;
        }

        // Apply the house's rotation to the offset vector
        positionOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), house.rotation[1]);
        
        // Final car position
        const carPosition = new THREE.Vector3(...house.position).add(positionOffset);

        carLayouts.push({
            uuid: uuidv4(),
            position: carPosition.toArray(),
            rotation: [0, carRotation, 0],
        });
    }
    return carLayouts;
};

export const houseGenerator = {
  generateSceneLayout,
  generateHouseGeometries,
  generateTreeLayouts,
  generateCarLayouts,
};
