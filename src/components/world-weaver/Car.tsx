
import React from 'react';
import * as THREE from 'three';

interface CarProps {
  position: [number, number, number];
  rotation: [number, number, number];
}

const bodyGeometry = new THREE.BoxGeometry(2, 1, 4);
const cabinGeometry = new THREE.BoxGeometry(1.8, 0.8, 2.5);
const wheelGeometry = new THREE.CylinderGeometry(0.4, 0.4, 0.2, 16);
const carColors = ['#DC2626', '#2563EB', '#FBBF24', '#EC4899', '#F9FAFB'];
const wheelMaterial = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.5 });
const cabinMaterial = new THREE.MeshStandardMaterial({ color: '#64748B', roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.8 });


export const Car: React.FC<CarProps> = ({ position, rotation }) => {
  const carMaterial = React.useMemo(() => new THREE.MeshStandardMaterial({
    color: carColors[Math.floor(Math.random() * carColors.length)],
    roughness: 0.3,
    metalness: 0.4
  }), []);

  return (
    <group position={position} rotation={rotation}>
      {/* Body */}
      <mesh geometry={bodyGeometry} material={carMaterial} castShadow />
      
      {/* Cabin */}
      <mesh geometry={cabinGeometry} material={cabinMaterial} position={[0, 0.9, -0.2]} castShadow />

      {/* Wheels - Rotated 90 degrees on Z-axis for correct orientation */}
      <mesh geometry={wheelGeometry} material={wheelMaterial} position={[-1.1, -0.3, 1.2]} rotation={[0, 0, Math.PI / 2]} />
      <mesh geometry={wheelGeometry} material={wheelMaterial} position={[1.1, -0.3, 1.2]} rotation={[0, 0, Math.PI / 2]} />
      <mesh geometry={wheelGeometry} material={wheelMaterial} position={[-1.1, -0.3, -1.2]} rotation={[0, 0, Math.PI / 2]} />
      <mesh geometry={wheelGeometry} material={wheelMaterial} position={[1.1, -0.3, -1.2]} rotation={[0, 0, Math.PI / 2]} />
    </group>
  );
};
