
import React from 'react';
import * as THREE from 'three';

interface HouseProps {
  buildingGeometry: THREE.BufferGeometry;
  roofGeometry: THREE.BufferGeometry;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
}

export const House: React.FC<HouseProps> = ({ buildingGeometry, roofGeometry, position, rotation, scale }) => {
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={buildingGeometry} castShadow receiveShadow>
        <meshStandardMaterial color="#d1d5db" roughness={0.6} metalness={0.1} />
      </mesh>
      <mesh geometry={roofGeometry} castShadow receiveShadow>
        <meshStandardMaterial color="#b91c1c" roughness={0.5} metalness={0.1} />
      </mesh>
    </group>
  );
};
