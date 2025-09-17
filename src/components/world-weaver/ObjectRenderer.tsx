
import React, { useRef, useMemo, useEffect, Suspense } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { InkexObject, Shape, LLMBasedImage, GLBModel, ShapeType, SurfaceType } from '../../lib/world-types';
import { useWorldState } from '@/stores/useWorldState';
import { GLBRenderer } from './GLBRenderer';

interface ObjectRendererProps {
  object: InkexObject;
  onClick?: (event: any) => void;
  levelIndex: number;
}

const ShapeRenderer: React.FC<{ shape: Shape & { geometry?: THREE.BufferGeometry }; onClick?: (event: any) => void; levelIndex: number }> = ({ shape, onClick, levelIndex }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const { configuration, selectedObject, worldMode, isWireframe } = useWorldState();
  const level = configuration?.extension.levels[levelIndex];
  
  const isSelected = selectedObject === shape.uuid;

  useFrame((state) => {
    if (meshRef.current && worldMode === 'abstract') {
      const surfaceType = level?.levelParameters.surfaceType || 'liquidPlastic';
      if(surfaceType !== 'wireframe') {
        meshRef.current.rotation.y += 0.01;
        meshRef.current.rotation.x += 0.005;
      }
    }
  });

  const geometry = useMemo(() => {
    if (shape.geometry) {
      return shape.geometry;
    }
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
      case 'square':
        return new THREE.PlaneGeometry(1.5, 1.5);
      case 'circle':
        return new THREE.CircleGeometry(1, 32);
      case 'triangle': {
        const triShape = new THREE.Shape();
        triShape.moveTo(-1, -1);
        triShape.lineTo(1, -1);
        triShape.lineTo(0, 1);
        triShape.closePath();
        return new THREE.ShapeGeometry(triShape);
      }
      default:
        return new THREE.SphereGeometry(1, 32, 32);
    }
  }, [shape.shapeType, shape.geometry]);

  const color = useMemo(() => new THREE.Color(`rgb(${Math.floor(shape.colorRGBA[0] * 255)}, ${Math.floor(shape.colorRGBA[1] * 255)}, ${Math.floor(shape.colorRGBA[2] * 255)})`), [shape.colorRGBA]);
  
  const surfaceType = level?.levelParameters.surfaceType || 'liquidPlastic';

  const material = useMemo(() => {
    const commonProps = {
      color: color,
      side: THREE.DoubleSide,
    };
    if (worldMode === 'builder') {
      return new THREE.MeshStandardMaterial(commonProps);
    }
    return new THREE.MeshPhysicalMaterial(commonProps);
  }, [color, worldMode]);

  useEffect(() => {
    if (meshRef.current) {
      const mat = meshRef.current.material as THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial;
      
      mat.wireframe = isWireframe || surfaceType === 'wireframe';
      
      if (worldMode === 'abstract' && mat instanceof THREE.MeshPhysicalMaterial) {
        if (surfaceType === 'mirror') {
          mat.metalness = 1.0;
          mat.roughness = 0.05;
          mat.clearcoat = 1.0;
          mat.clearcoatRoughness = 0.1;
          mat.transmission = 0.0;
          mat.reflectivity = 0.9;
        } else if (surfaceType === 'liquidPlastic') {
          mat.metalness = 0.0;
          mat.roughness = 0.1;
          mat.clearcoat = 1.0;
          mat.clearcoatRoughness = 0.1;
          mat.transmission = 0.5;
          mat.thickness = 0.5;
          mat.ior = 1.4;
          mat.reflectivity = 0.8;
        } else { 
          mat.metalness = 0.0;
          mat.roughness = 0.5;
          mat.transmission = 0.0;
        }
      } else if (worldMode === 'builder') {
        // For builder mode, ensure standard material properties
        const standardMat = mat as THREE.MeshStandardMaterial;
        standardMat.metalness = 0.0;
        standardMat.roughness = 0.8;
      }
      
      mat.emissive = isSelected ? new THREE.Color(0xffffff) : new THREE.Color(0x000000);
      mat.emissiveIntensity = isSelected ? 0.5 : 0;
      
      mat.needsUpdate = true;
    }
  }, [surfaceType, isSelected, material, worldMode, isWireframe]);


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
  const { selectedObject, worldMode } = useWorldState();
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
    if (meshRef.current && meshRef.current.material) {
        const mat = meshRef.current.material as THREE.MeshStandardMaterial;
        mat.emissive = isSelected ? new THREE.Color(0xffffff) : new THREE.Color(0x000000);
        mat.emissiveIntensity = isSelected ? 0.5 : 0;
        mat.needsUpdate = true;
    }
  }, [isSelected]);


  useFrame((state) => {
    if (meshRef.current && worldMode === 'abstract') {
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
        <meshStandardMaterial
          map={texture}
          transparent
          opacity={0.9}
        />
      ) : (
        <meshStandardMaterial color="#6366f1" transparent opacity={0.7} />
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
    case 'glb':
      return (
        <Suspense fallback={null}>
            <GLBRenderer centerpiece={object as GLBModel} onClick={onClick} />
        </Suspense>
      );
    default:
      return null;
  }
};

const LLMImage_Renderer: React.FC<{ llmImage: LLMBasedImage; onClick?: (event: any) => void; }> = ({ llmImage, onClick }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const [texture, setTexture] = React.useState<THREE.Texture | null>(null);
  const { selectedObject, worldMode, isWireframe } = useWorldState();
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
    if (meshRef.current && meshRef.current.material) {
        const mat = meshRef.current.material as THREE.MeshStandardMaterial;
        mat.wireframe = isWireframe;
        mat.emissive = isSelected ? new THREE.Color(0xffffff) : new THREE.Color(0x000000);
        mat.emissiveIntensity = isSelected ? 0.5 : 0;
        mat.needsUpdate = true;
    }
  }, [isSelected, isWireframe]);


  useFrame((state) => {
    if (meshRef.current && worldMode === 'abstract') {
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
        <meshStandardMaterial
          map={texture}
          transparent
          opacity={0.9}
        />
      ) : (
        <meshStandardMaterial color="#6366f1" transparent opacity={0.7} />
      )}
    </mesh>
  );
};
