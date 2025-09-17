
import React from 'react';
import * as THREE from 'three';
import { useWireframeMaterial } from '@/hooks/useWireframeMaterial';
import { useWorldState } from '@/stores/useWorldState';
import { getBrickTexture } from '@/lib/texture-store';
import { useLoader } from '@react-three/fiber';

interface HouseProps {
  uuid: string;
  buildingGeometry: THREE.BufferGeometry;
  roofGeometry: THREE.BufferGeometry;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
}

const roofColors = ['#b91c1c', '#1e3a8a', '#166534', '#4a044e', '#374151'];

export const House: React.FC<HouseProps> = ({ uuid, buildingGeometry, roofGeometry, position, rotation, scale }) => {
  const { selectedObject } = useWorldState();
  const isSelected = selectedObject === uuid;

  const [texture, setTexture] = React.useState<THREE.Texture | null>(null);

  React.useEffect(() => {
    const brickTextureUrl = getBrickTexture();
    if (brickTextureUrl) {
      new THREE.TextureLoader().load(brickTextureUrl, (loadedTexture) => {
        loadedTexture.wrapS = THREE.RepeatWrapping;
        loadedTexture.wrapT = THREE.RepeatWrapping;
        loadedTexture.repeat.set(4, 4);
        setTexture(loadedTexture);
      });
    }
  }, []);

  const baseBuildingMaterial = React.useMemo(() => new THREE.MeshStandardMaterial({ 
    map: texture,
    roughness: 0.8, 
    metalness: 0.1 
  }), [texture]);

  const baseRoofMaterial = React.useMemo(() => new THREE.MeshStandardMaterial({
    color: roofColors[Math.floor(Math.random() * roofColors.length)],
    roughness: 0.5,
    metalness: 0.1,
  }), []);

  const buildingMaterial = useWireframeMaterial(baseBuildingMaterial, isSelected);
  const roofMaterial = useWireframeMaterial(baseRoofMaterial, isSelected);

  return (
    <group position={position} rotation={rotation} scale={scale} onClick={(e) => { e.stopPropagation(); useWorldState.getState().setSelectedObject(uuid); }}>
      <mesh geometry={buildingGeometry} material={buildingMaterial} castShadow receiveShadow />
      <mesh geometry={roofGeometry} material={roofMaterial} castShadow receiveShadow />
    </group>
  );
};
