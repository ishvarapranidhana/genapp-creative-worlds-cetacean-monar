
import React from 'react';
import { useLoader } from '@react-three/fiber';
import * as THREE from 'three';

export const MountainCylinder: React.FC = () => {
  const texture = useLoader(THREE.TextureLoader, 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?q=80&w=2070&auto=format&fit=crop');

  // This ensures the texture repeats horizontally
  texture.wrapS = THREE.RepeatWrapping;
  texture.repeat.x = -4; // Negative value to flip the texture horizontally if needed, adjust as necessary

  return (
    <mesh position={[0, 15, 0]}>
      <cylinderGeometry args={[150, 150, 100, 64, 1, true]} />
      <meshBasicMaterial
        map={texture}
        side={THREE.BackSide}
        toneMapped={false} // Ensure background is not affected by scene lighting
      />
    </mesh>
  );
};
