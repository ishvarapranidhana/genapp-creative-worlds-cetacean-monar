
import React, { useMemo } from 'react';
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useWireframeMaterial } from '@/hooks/useWireframeMaterial';
import { useWorldState } from '@/stores/useWorldState';

interface TreeProps {
  uuid: string;
  position: [number, number, number];
  scale: number;
}

const trunkGeometry = new THREE.BoxGeometry(0.5, 3, 0.5);
const baseTrunkMaterial = new THREE.MeshStandardMaterial({ color: '#6B4226', roughness: 0.8, metalness: 0.1 });
const baseFoliageMaterial = new THREE.MeshStandardMaterial({ color: '#22C55E', roughness: 0.8, metalness: 0.1 });

const liquidPlasticFoliageMaterial = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#22C55E'),
    metalness: 0.0,
    roughness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.1,
    transmission: 0.5,
    thickness: 0.5,
    ior: 1.4,
    reflectivity: 0.8,
});

// Function to generate a sphere from cubes
const createVoxelSphere = (radius: number, size: number): THREE.BufferGeometry => {
    const geometries: THREE.BufferGeometry[] = [];
    const voxelSize = 0.5;
    const sphereRadiusSq = (radius * size) * (radius * size);

    for (let x = -radius; x <= radius; x++) {
        for (let y = -radius; y <= radius; y++) {
            for (let z = -radius; z <= radius; z++) {
                const pos = new THREE.Vector3(x, y, z);
                if (pos.lengthSq() < sphereRadiusSq) {
                    // Add some randomness to make it look more natural
                    if(Math.random() > 0.15) {
                        const voxel = new THREE.BoxGeometry(voxelSize * size, voxelSize * size, voxelSize * size);
                        voxel.translate(x * voxelSize * size, y * voxelSize * size, z * voxelSize * size);
                        geometries.push(voxel);
                    }
                }
            }
        }
    }
    if (geometries.length === 0) return new THREE.BufferGeometry();
    const merged = BufferGeometryUtils.mergeGeometries(geometries);
    geometries.forEach(g => g.dispose());
    return merged;
};


const foliageGeometry = createVoxelSphere(3, 0.94);

export const Tree: React.FC<TreeProps> = ({ uuid, position, scale }) => {
  const { selectedObject, usePlasticTrees } = useWorldState();
  const isSelected = selectedObject === uuid;

  const trunkMaterial = useWireframeMaterial(baseTrunkMaterial, isSelected);

  const foliageBaseMat = useMemo(() => 
    usePlasticTrees ? liquidPlasticFoliageMaterial : baseFoliageMaterial,
    [usePlasticTrees]
  );
  const foliageMaterial = useWireframeMaterial(foliageBaseMat, isSelected);

  return (
    <group position={position} scale={[scale, scale, scale]} onClick={(e) => { e.stopPropagation(); useWorldState.getState().setSelectedObject(uuid); }}>
      <mesh geometry={trunkGeometry} material={trunkMaterial} position={[0, 1.5, 0]} castShadow />
      <mesh geometry={foliageGeometry} material={foliageMaterial} position={[0, 4.5, 0]} castShadow />
    </group>
  );
};
