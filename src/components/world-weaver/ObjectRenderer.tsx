
import React, { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { InkexObject, Shape, LLMBasedImage, ShapeType } from '../../lib/world-types';
import { LiquidPlasticMaterial } from './materials/LiquidPlasticMaterial';

interface ObjectRendererProps {
  object: InkexObject;
  onClick?: () => void;
}

const ShapeRenderer: React.FC<{ shape: Shape; onClick?: () => void }> = ({ shape, onClick }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  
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

  const color = `rgb(${Math.floor(shape.colorRGBA[0] * 255)}, ${Math.floor(shape.colorRGBA[1] * 255)}, ${Math.floor(shape.colorRGBA[2] * 255)})`;

  return (
    <mesh
      ref={meshRef}
      position={shape.position}
      rotation={shape.rotation}
      scale={shape.scale}
      geometry={geometry}
      onClick={onClick}
    >
      <LiquidPlasticMaterial 
        color={color} 
        opacity={shape.colorRGBA[3]}
        animated={true}
      />
    </mesh>
  );
};

const LLMImageRenderer: React.FC<{ llmImage: LLMBasedImage; onClick?: () => void }> = ({ llmImage, onClick }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const [texture, setTexture] = React.useState<THREE.Texture | null>(null);

  React.useEffect(() => {
    if (llmImage.generatedImageUrl) {
      const loader = new THREE.TextureLoader();
      loader.load(llmImage.generatedImageUrl, (loadedTexture) => {
        setTexture(loadedTexture);
      });
    }
  }, [llmImage.generatedImageUrl]);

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

export const ObjectRenderer: React.FC<ObjectRendererProps> = ({ object, onClick }) => {
  switch (object.type) {
    case 'shape':
      return <ShapeRenderer shape={object as Shape} onClick={onClick} />;
    case 'llmBasedImage':
      return <LLMImageRenderer llmImage={object as LLMBasedImage} onClick={onClick} />;
    default:
      return null;
  }
};

    