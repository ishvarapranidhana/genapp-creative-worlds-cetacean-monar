
import React, { useRef, useEffect } from 'react';
import { useGLTF, MeshTransmissionMaterial } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Centerpiece } from '@/lib/world-types';
import { useWorldState } from '@/stores/useWorldState';

interface GLBRendererProps {
  centerpiece: Centerpiece;
  onClick?: (event: any) => void;
}

export const GLBRenderer: React.FC<GLBRendererProps> = ({ centerpiece, onClick }) => {
  const groupRef = useRef<THREE.Group>(null);
  const { scene } = useGLTF(centerpiece.url);
  const { selectedObject, worldMode, isWireframe } = useWorldState();
  const isSelected = selectedObject === 'centerpiece-glb';

  const modelNode = scene.children[0];

  useFrame(() => {
    if (groupRef.current && worldMode === 'abstract') {
      groupRef.current.rotation.y += 0.01;
    }
  });
  
  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          const material = child.material as THREE.MeshStandardMaterial;
          if (material) {
            material.wireframe = isWireframe;
            material.emissive = isSelected ? new THREE.Color(0x00ffff) : new THREE.Color(0x000000);
            material.emissiveIntensity = isSelected ? 0.75 : 0;
            material.needsUpdate = true;
          }
        }
      });
    }
  }, [isSelected, modelNode, isWireframe, scene]);


  return (
    <group
      ref={groupRef}
      position={centerpiece.position}
      scale={centerpiece.scale}
      dispose={null}
      onClick={onClick}
    >
      {modelNode && (
        <primitive object={scene} />
      )}
    </group>
  );
};

useGLTF.preload('https://market-assets.fra1.cdn.digitaloceanspaces.com/market-assets/models/suzanne-high-poly/model.gltf');
