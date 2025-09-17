
import React, { useRef, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import TWEEN from '@tweenjs/tween.js';
import { useWorldState } from '@/stores/useWorldState';

const bodyGeometry = new THREE.BoxGeometry(2, 1, 4);
const cabinGeometry = new THREE.BoxGeometry(1.8, 0.8, 2.5);
const wheelGeometry = new THREE.CylinderGeometry(0.4, 0.4, 0.2, 16);
const carColors = ['#DC2626', '#2563EB', '#FBBF24', '#EC4899', '#F9FAFB'];
const wheelMaterial = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.5 });
const cabinMaterial = new THREE.MeshStandardMaterial({ color: '#64748B', roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.8 });

interface CarProps {
  initialPosition: [number, number, number];
}

export const Car: React.FC<CarProps> = ({ initialPosition }) => {
  const groupRef = useRef<THREE.Group>(null);
  const { clusterSeparation } = useWorldState();

  const carMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: carColors[Math.floor(Math.random() * carColors.length)],
    roughness: 0.3,
    metalness: 0.4
  }), []);

  const speed = useMemo(() => Math.random() * 5 + 5, []); // Random speed for each car
  const direction = useRef(new THREE.Vector3(0, 0, 1));
  const isTurning = useRef(false);

  // Set initial state
  if (groupRef.current) {
    groupRef.current.position.set(...initialPosition);
  }

  useFrame((state, delta) => {
    TWEEN.update(state.clock.elapsedTime * 1000);
    
    if (!groupRef.current || isTurning.current) return;

    // Move the car
    const moveDelta = direction.current.clone().multiplyScalar(speed * delta);
    groupRef.current.position.add(moveDelta);

    // Check for grid intersection
    const gridCell = clusterSeparation;
    const isAtIntersectionX = Math.abs(groupRef.current.position.x % gridCell) < 0.5;
    const isAtIntersectionZ = Math.abs(groupRef.current.position.z % gridCell) < 0.5;

    if (isAtIntersectionX && isAtIntersectionZ) {
      // Snap to grid
      groupRef.current.position.x = Math.round(groupRef.current.position.x / gridCell) * gridCell;
      groupRef.current.position.z = Math.round(groupRef.current.position.z / gridCell) * gridCell;

      const choice = Math.random();
      let turnAngle = 0;

      if (choice < 0.33) { // Turn Left
        turnAngle = Math.PI / 2;
      } else if (choice < 0.66) { // Turn Right
        turnAngle = -Math.PI / 2;
      }
      
      if (turnAngle !== 0) {
        isTurning.current = true;
        
        const startRotation = groupRef.current.rotation.clone();
        const endRotation = new THREE.Euler(startRotation.x, startRotation.y + turnAngle, startRotation.z);

        new TWEEN.Tween({ y: startRotation.y })
          .to({ y: endRotation.y }, 700)
          .easing(TWEEN.Easing.Quadratic.Out)
          .onUpdate(({ y }) => {
            if (groupRef.current) {
              groupRef.current.rotation.y = y;
            }
          })
          .onComplete(() => {
            if (groupRef.current) {
              groupRef.current.rotation.y = endRotation.y;
              direction.current.applyAxisAngle(new THREE.Vector3(0, 1, 0), turnAngle);
              isTurning.current = false;
            }
          })
          .start(state.clock.elapsedTime * 1000);
      }
    }
  });


  return (
    <group ref={groupRef} position={initialPosition} rotation={[0, Math.PI, 0]}>
      {/* Body */}
      <mesh geometry={bodyGeometry} material={carMaterial} castShadow />
      
      {/* Cabin */}
      <mesh geometry={cabinGeometry} material={cabinMaterial} position={[0, 0.9, -0.2]} castShadow />

      {/* Wheels */}
      <mesh geometry={wheelGeometry} material={wheelMaterial} position={[-1.1, -0.3, 1.2]} rotation={[0, 0, Math.PI / 2]} />
      <mesh geometry={wheelGeometry} material={wheelMaterial} position={[1.1, -0.3, 1.2]} rotation={[0, 0, Math.PI / 2]} />
      <mesh geometry={wheelGeometry} material={wheelMaterial} position={[-1.1, -0.3, -1.2]} rotation={[0, 0, Math.PI / 2]} />
      <mesh geometry={wheelGeometry} material={wheelMaterial} position={[1.1, -0.3, -1.2]} rotation={[0, 0, Math.PI / 2]} />
    </group>
  );
};
