
import React, { useRef, useState, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { HouseLayout } from '@/lib/house-generator';

interface HouseProps {
  layout: HouseLayout;
}

const floorHeight = 4;

export const House: React.FC<HouseProps> = ({ layout }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const [geometries, setGeometries] = useState<THREE.BoxGeometry[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  const totalBlocks = useMemo(() => {
    let count = 0;
    const { baseWidth, baseDepth, numFloors } = layout;
    const totalHeight = numFloors * floorHeight;
    for (let y = 0; y < totalHeight; y++) {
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
            shouldPlaceBlock = true;
          } else if (isWall) {
            shouldPlaceBlock = true;
          }
          if (shouldPlaceBlock) {
            count++;
          }
        }
      }
    }
    return count;
  }, [layout]);
  
  const constructionPlan = useMemo(() => {
    const plan = [];
    const { baseWidth, baseDepth, numFloors } = layout;
    const totalHeight = numFloors * floorHeight;
     for (let y = 0; y < totalHeight; y++) {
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
            shouldPlaceBlock = true;
          } else if (isWall) {
            shouldPlaceBlock = true;
          }
          if (shouldPlaceBlock) {
              plan.push({x, y, z});
          }
        }
      }
    }
    return plan;
  }, [layout]);


  useFrame(() => {
    if (!meshRef.current || currentIndex >= constructionPlan.length) {
      return;
    }

    const { x, y, z } = constructionPlan[currentIndex];
    const { baseWidth, baseDepth } = layout;

    const newBlockGeo = new THREE.BoxGeometry(1, 1, 1);
    newBlockGeo.translate(
      x - baseWidth / 2 + 0.5,
      y + 0.5,
      z - baseDepth / 2 + 0.5
    );

    const newGeometries = [...geometries, newBlockGeo];
    setGeometries(newGeometries);

    if (newGeometries.length > 0) {
      const mergedGeometry = BufferGeometryUtils.mergeGeometries(newGeometries);
      if (mergedGeometry) {
        meshRef.current.geometry.dispose(); // Dispose old geometry
        meshRef.current.geometry = mergedGeometry;
        meshRef.current.geometry.computeBoundingSphere();
      }
    }
    
    setCurrentIndex(currentIndex + 1);
  });

  return (
    <group position={layout.position} rotation={layout.rotation} scale={layout.scale}>
        <mesh ref={meshRef} castShadow receiveShadow>
            {/* Start with an empty geometry that will be populated */}
            <bufferGeometry />
            <meshStandardMaterial color="#cccccc" roughness={0.5} metalness={0.1} />
        </mesh>
    </group>
  );
};
