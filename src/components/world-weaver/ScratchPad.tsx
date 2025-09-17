
import React, { useMemo, useRef, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';

interface ScratchPadProps {
  carPositions: THREE.Vector3[];
}

const worldSize = 300; 
const textureSize = 2048; 

export const ScratchPad: React.FC<ScratchPadProps> = ({ carPositions }) => {
  const textureRef = useRef<THREE.CanvasTexture>();
  const canvasRef = useRef<HTMLCanvasElement>();
  const contextRef = useRef<CanvasRenderingContext2D>();

  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.width = textureSize;
    canvas.height = textureSize;
    const context = canvas.getContext('2d');
    if (context) {
      // Initialize with solid black
      context.fillStyle = 'black';
      context.fillRect(0, 0, textureSize, textureSize);
      
      canvasRef.current = canvas;
      contextRef.current = context;
      textureRef.current = new THREE.CanvasTexture(canvas);
    }
  }, []);

  useFrame(() => {
    const context = contextRef.current;
    const texture = textureRef.current;
    if (!context || !texture) return;

    let needsUpdate = false;

    // "Erase" by drawing a transparent circle
    context.globalCompositeOperation = 'destination-out';
    context.fillStyle = 'rgba(255,255,255,1)';
    
    carPositions.forEach(pos => {
      // Convert world position to canvas coordinates
      const x = ((pos.x + worldSize / 2) / worldSize) * textureSize;
      const y = ((pos.z + worldSize / 2) / worldSize) * textureSize;
      
      context.beginPath();
      context.arc(x, y, 2, 0, Math.PI * 2, false); // Small radius for fine lines
      context.fill();
      needsUpdate = true;
    });

    if (needsUpdate) {
      texture.needsUpdate = true;
    }
  });

  return (
    <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[worldSize, worldSize]} />
      <meshBasicMaterial
        map={textureRef.current}
        transparent
      />
    </mesh>
  );
};
