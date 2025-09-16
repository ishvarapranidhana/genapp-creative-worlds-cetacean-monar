
import React, { useRef, useEffect } from 'react';
import { useGLTF, MeshTransmissionMaterial } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GLBModel } from '@/lib/world-types';
import { useWorldState } from '@/stores/useWorldState';

interface GLBRendererProps {
  glbModel: GLBModel;
  onClick?: (event: any) => void;
}

export const GLBRenderer: React.FC<GLBRendererProps> = ({ glbModel, onClick }) => {
  const groupRef = useRef<THREE.Group>(null);
  const { nodes } = useGLTF(glbModel.url);
  const { selectedObject } = useWorldState();
  const isSelected = selectedObject === glbModel.uuid;

  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.rotation.y += 0.01;
    }
  });
  
  // This effect will apply the selection highlight to all meshes in the loaded GLB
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
  }, [isSelected, nodes]);


  return (
    <group
      ref={groupRef}
      {...glbModel}
      dispose={null}
      onClick={onClick}
    >
      {Object.values(nodes).map((node: any) => {
        if (node.isMesh) {
          return (
            <mesh key={node.uuid} geometry={node.geometry}>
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
          );
        }
        return null;
      })}
    </group>
  );
};

useGLTF.preload('https://www.inspiractional.space/wp-content/uploads/2025/09/flower-transformed.glb');
