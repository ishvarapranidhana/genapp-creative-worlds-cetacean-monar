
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
  const { selectedObject } = useWorldState();
  const isSelected = selectedObject === 'centerpiece-glb';

  const modelNode = scene.children[0];

  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.rotation.y += 0.01;
    }
  });
  
  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          const material = child.material as THREE.MeshPhysicalMaterial;
          material.emissive = isSelected ? new THREE.Color(0x00ffff) : new THREE.Color(0x000000);
          material.emissiveIntensity = isSelected ? 0.75 : 0;
          material.needsUpdate = true;
        }
      });
    }
  }, [isSelected, modelNode]);


  return (
    <group
      ref={groupRef}
      position={centerpiece.position}
      scale={centerpiece.scale}
      dispose={null}
      onClick={onClick}
    >
      {modelNode && (
        <mesh geometry={(modelNode as THREE.Mesh).geometry}>
          <MeshTransmissionMaterial
            backside
            backsideThickness={1}
            samples={16}
            thickness={0.2}
            anisotropicBlur={0.1}
            iridescence={1}
            iridescenceIOR={1}
            iridescenceThicknessRange={[0, 1400]}
            clearcoat={1}
            envMapIntensity={0.5}
          />
        </mesh>
      )}
    </group>
  );
};

useGLTF.preload('https://www.inspiractional.space/wp-content/uploads/2025/09/flower-transformed.glb');
