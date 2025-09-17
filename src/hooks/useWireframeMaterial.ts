"use client";

import { useWorldState } from '@/stores/useWorldState';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

export function useWireframeMaterial(
  baseMaterial: THREE.Material,
  isSelected: boolean = false
) {
  const { isWireframe } = useWorldState();

  const material = useMemo(() => {
    // Clone the material to avoid modifying the original
    return baseMaterial.clone();
  }, [baseMaterial]);

  useEffect(() => {
    if (material instanceof THREE.MeshStandardMaterial || material instanceof THREE.MeshPhysicalMaterial) {
      material.wireframe = isWireframe;
      material.emissive = isSelected ? new THREE.Color(0x00ffff) : new THREE.Color(0x000000);
      material.emissiveIntensity = isSelected ? 0.75 : 0;
      material.needsUpdate = true;
    }
  }, [isWireframe, isSelected, material]);

  return material;
}
