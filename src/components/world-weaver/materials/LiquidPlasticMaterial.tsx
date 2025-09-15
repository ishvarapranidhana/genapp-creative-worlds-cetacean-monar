import * as THREE from 'three';
import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';

export interface LiquidPlasticMaterialProps {
  color?: string;
  opacity?: number;
  roughness?: number;
  metalness?: number;
  clearcoat?: number;
  clearcoatRoughness?: number;
  animated?: boolean;
}

export const useLiquidPlasticMaterial = ({
  color = '#4f46e5',
  opacity = 0.9,
  roughness = 0.1,
  metalness = 0.0,
  clearcoat = 1.0,
  clearcoatRoughness = 0.1,
  animated = true
}: LiquidPlasticMaterialProps = {}) => {
  const materialRef = useRef<THREE.MeshPhysicalMaterial>(null);

  const material = useMemo(() => {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(color),
      transparent: opacity < 1,
      opacity,
      roughness,
      metalness,
      clearcoat,
      clearcoatRoughness,
      transmission: 0.1,
      thickness: 0.5,
      ior: 1.4,
      reflectivity: 0.8,
      side: THREE.DoubleSide,
    });
  }, [color, opacity, roughness, metalness, clearcoat, clearcoatRoughness]);

  useFrame((state) => {
    if (animated && materialRef.current) {
      // Subtle animation for liquid plastic effect
      materialRef.current.clearcoatRoughness = 
        clearcoatRoughness + Math.sin(state.clock.elapsedTime * 2) * 0.05;
      materialRef.current.roughness = 
        roughness + Math.sin(state.clock.elapsedTime * 1.5) * 0.02;
    }
  });

  return { material, materialRef };
};

export const LiquidPlasticMaterial: React.FC<LiquidPlasticMaterialProps> = (props) => {
  const { material, materialRef } = useLiquidPlasticMaterial(props);
  
  return <primitive object={material} ref={materialRef} attach="material" />;
};
