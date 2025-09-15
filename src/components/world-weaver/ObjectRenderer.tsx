
import React, { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { InkexObject, Shape, LLMBasedImage, ShapeType, SurfaceType } from '../../lib/world-types';
import { LiquidPlasticMaterial } from './materials/LiquidPlasticMaterial';
import { useWorldState } from '@/stores/useWorldState';

interface ObjectRendererProps {
  object: InkexObject;
  onClick?: (event: any) => void;
  levelIndex: number;
}

const ShapeRenderer: React.FC<{ shape: Shape; onClick?: (event: any) => void; levelIndex: number }> = ({ shape, onClick, levelIndex }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const { configuration, selectedObject } = useWorldState();
  const level = configuration?.extension.levels[levelIndex];
  
  const isSelected = selectedObject === shape.uuid;

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.01;
      meshRef.current.rotation.x += 0.005;
    }
  });

  const geometry = useMemo(() => {
    switch (shape.shapeType) {
      case 'box':
        return new THREE.BoxGeometry(1.5, 1.5, 1.5);
      case 'sphere':
        return new THREE.SphereGeometry(1, 32, 32);
      case 'cylinder':
        return new THREE.CylinderGeometry(0.8, 0.8, 2, 32);
      case 'icosahedron':
        return new THREE.IcosahedronGeometry(1.2, 0);
      case 'torus':
        return new THREE.TorusGeometry(0.8, 0.3, 16, 100);
      default:
        return new THREE.SphereGeometry(1, 32, 32); // Default to sphere
    }
  }, [shape.shapeType]);

  const color = new THREE.Color(`rgb(${Math.floor(shape.colorRGBA[0] * 255)}, ${Math.floor(shape.colorRGBA[1] * 255)}, ${Math.floor(shape.colorRGBA[2] * 255)})`);
  
  const surfaceType = level?.levelParameters.surfaceType || 'liquidPlastic';

  const material = useMemo(() => {
    switch (surfaceType) {
      case 'mirror':
        return new THREE.MeshPhysicalMaterial({
          color: color,
          metalness: 1.0,
          roughness: 0.05,
          clearcoat: 1.0,
          clearcoatRoughness: 0.1,
          reflectivity: 0.9,
        });
      case 'wireframe':
        return new THREE.MeshBasicMaterial({ color: color, wireframe: true });
      case 'liquidPlastic':
      default:
        // We can't use the component directly because we need to modify its properties
        return new THREE.MeshPhysicalMaterial({
            color: color,
            transparent: shape.colorRGBA[3] < 1,
            opacity: shape.colorRGBA[3],
            roughness: 0.1,
            metalness: 0.0,
            clearcoat: 1.0,
            clearcoatRoughness: 0.1,
            transmission: 0.1,
            thickness: 0.5,
            ior: 1.4,
            reflectivity: 0.8,
            side: THREE.DoubleSide,
        });
    }
  }, [surfaceType, color, shape.colorRGBA]);

  useEffect(() => {
    if (meshRef.current) {
        const mat = meshRef.current.material as THREE.MeshStandardMaterial;
        mat.emissive = isSelected ? new THREE.Color(0xffffff) : new THREE.Color(0x000000);
        mat.emissiveIntensity = isSelected ? 0.5 : 0;
    }
  }, [isSelected]);


  return (
    <mesh
      ref={meshRef}
      position={shape.position}
      rotation={shape.rotation}
      scale={shape.scale}
      geometry={geometry}
      onClick={onClick}
      material={material}
    >
    </mesh>
  );
};

const LLMImageRenderer: React.FC<{ llmImage: LLMBasedImage; onClick?: (event: any) => void }> = ({ llmImage, onClick }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const [texture, setTexture] = React.useState<THREE.Texture | null>(null);
  const { selectedObject } = useWorldState();
  const isSelected = selectedObject === llmImage.uuid;

  React.useEffect(() => {
    if (llmImage.generatedImageUrl) {
      const loader = new THREE.TextureLoader();
      loader.load(llmImage.generatedImageUrl, (loadedTexture) => {
        setTexture(loadedTexture);
      });
    }
  }, [llmImage.generatedImageUrl]);
  
  useEffect(() => {
    if (meshRef.current) {
        const mat = meshRef.current.material as THREE.MeshStandardMaterial;
        mat.emissive = isSelected ? new THREE.Color(0xffffff) : new THREE.Color(0x000000);
        mat.emissiveIntensity = isSelected ? 0.5 : 0;
    }
  }, [isSelected]);


  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.01;
    }
  });

  return (
    <mesh
      ref={meshRef}
      position={llmImage.position}
      rotation={llmImage.rotation}
      scale={llmImage.scale}
      onClick={onClick}
    >
      <circleGeometry args={[1.5, 32]} />
      {texture ? (
        <meshPhysicalMaterial
          map={texture}
          transparent
          opacity={0.9}
          clearcoat={1.0}
          clearcoatRoughness={0.1}
          transmission={0.1}
          thickness={0.5}
          ior={1.4}
        />
      ) : (
        <LiquidPlasticMaterial 
          color="#6366f1" 
          opacity={0.7}
          animated={true}
        />
      )}
    </mesh>
  );
};

export const ObjectRenderer: React.FC<ObjectRendererProps> = ({ object, onClick, levelIndex }) => {
  switch (object.type) {
    case 'shape':
      return <ShapeRenderer shape={object as Shape} onClick={onClick} levelIndex={levelIndex} />;
    case 'llmBasedImage':
      return <LLMImageRenderer llmImage={object as LLMBasedImage} onClick={onClick} />;
    default:
      return null;
  }
};
