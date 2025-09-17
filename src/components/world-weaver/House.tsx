
import React from 'react';
import * as THREE from 'three';

interface HouseProps {
  buildingGeometry: THREE.BufferGeometry;
  roofGeometry: THREE.BufferGeometry;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
}

const roofColors = ['#b91c1c', '#1e3a8a', '#166534', '#4a044e', '#374151'];

export const House: React.FC<HouseProps> = ({ buildingGeometry, roofGeometry, position, rotation, scale }) => {
  const roofMaterial = React.useMemo(() => new THREE.MeshStandardMaterial({
    color: roofColors[Math.floor(Math.random() * roofColors.length)],
    roughness: 0.5,
    metalness: 0.1,
  }), []);

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={buildingGeometry} castShadow receiveShadow>
        <meshStandardMaterial color="#d1d5db" roughness={0.6} metalness={0.1} />
      </mesh>
      <mesh geometry={roofGeometry} material={roofMaterial} castShadow receiveShadow />
    </group>
  );
};
