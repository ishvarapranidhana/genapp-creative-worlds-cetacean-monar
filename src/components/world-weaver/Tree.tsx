
import React from 'react';
import * as THREE from 'three';

interface TreeProps {
  position: [number, number, number];
}

const trunkGeometry = new THREE.BoxGeometry(0.5, 3, 0.5);
const foliageGeometry = new THREE.BoxGeometry(2, 4, 2);
const trunkMaterial = new THREE.MeshStandardMaterial({ color: '#6B4226', roughness: 0.8, metalness: 0.1 });
const foliageMaterial = new THREE.MeshStandardMaterial({ color: '#22C55E', roughness: 0.8, metalness: 0.1 });

export const Tree: React.FC<TreeProps> = ({ position }) => {
  return (
    <group position={position}>
      <mesh geometry={trunkGeometry} material={trunkMaterial} position={[0, 1.5, 0]} castShadow />
      <mesh geometry={foliageGeometry} material={foliageMaterial} position={[0, 5, 0]} castShadow />
    </group>
  );
};
