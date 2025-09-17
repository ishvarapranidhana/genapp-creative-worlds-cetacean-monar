
import React, { useRef, useEffect, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Centerpiece } from '@/lib/world-types';
import { useWorldState } from '@/stores/useWorldState';
import { useWireframeMaterial } from '@/hooks/useWireframeMaterial';

interface GLBRendererProps {
  centerpiece: Centerpiece;
  onClick?: (event: any) => void;
}

const MaterialController: React.FC<{ material: THREE.Material; isSelected: boolean }> = ({ material, isSelected }) => {
  const controlledMaterial = useWireframeMaterial(material, isSelected);
  return <primitive object={controlledMaterial} attach="material" />;
};

export const GLBRenderer: React.FC<GLBRendererProps> = ({ centerpiece, onClick }) => {
  const groupRef = useRef<THREE.Group>(null);
  const { scene } = useGLTF(centerpiece.url);
  const { selectedObject, worldMode } = useWorldState();
  const isSelected = selectedObject === 'centerpiece-glb';

  useFrame(() => {
    if (groupRef.current && worldMode === 'abstract') {
      groupRef.current.rotation.y += 0.01;
    }
  });

  const controlledScene = useMemo(() => {
    const clonedScene = scene.clone();
    clonedScene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        // We will replace the material with our controlled one.
        // The actual material swapping is handled by the MaterialController component.
        // Here we just prepare the mesh.
        child.material = child.material.clone(); // Ensure it's a unique instance
      }
    });
    return clonedScene;
  }, [scene]);

  return (
    <group
      ref={groupRef}
      position={centerpiece.position}
      scale={centerpiece.scale}
      dispose={null}
      onClick={onClick}
    >
      <primitive object={controlledScene}>
        {controlledScene.children.map((child) =>
          child instanceof THREE.Mesh && child.material ? (
            <MaterialController
              key={child.uuid}
              material={child.material as THREE.MeshStandardMaterial}
              isSelected={isSelected}
            />
          ) : null
        )}
      </primitive>
    </group>
  );
};

useGLTF.preload('https://market-assets.fra1.cdn.digitaloceanspaces.com/market-assets/models/suzanne-high-poly/model.gltf');
