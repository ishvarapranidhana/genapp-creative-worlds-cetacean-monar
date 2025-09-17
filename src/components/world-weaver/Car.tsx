
import React, { useRef, useMemo, useEffect } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import TWEEN from '@tweenjs/tween.js';
import { useWorldState } from '@/stores/useWorldState';
import { useWireframeMaterial } from '@/hooks/useWireframeMaterial';

const bodyGeometry = new THREE.BoxGeometry(0.7 * 0.7, 0.35 * 0.7, 1.4 * 0.7);
const cabinGeometry = new THREE.BoxGeometry(0.63 * 0.7, 0.28 * 0.7, 0.875 * 0.7);
const wheelGeometry = new THREE.CylinderGeometry(0.14 * 0.7, 0.14 * 0.7, 0.07 * 0.7, 16);

const baseWheelMaterial = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.5 });
const baseCabinMaterial = new THREE.MeshStandardMaterial({ color: '#64748B', roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.8 });

export interface CarData {
  id: string;
  initialPosition: [number, number, number];
  color: THREE.Color;
}

export interface CarState {
  position: THREE.Vector3;
}

interface CarProps {
  carData: CarData;
}

const worldBoundary = 150;

export const Car: React.FC<CarProps> = ({ carData }) => {
  const { id, initialPosition, color } = carData;
  const groupRef = useRef<THREE.Group>(null);
  const { clusterSeparation, houseLayouts, treeLayouts, selectedObject, setSelectedObject } = useWorldState();
  const isSelected = selectedObject === id;

  const baseCarMaterial = useMemo(() => new THREE.MeshStandardMaterial({
    color: color,
    roughness: 0.3,
    metalness: 0.4
  }), [color]);

  const carMaterial = useWireframeMaterial(baseCarMaterial, isSelected);
  const wheelMaterial = useWireframeMaterial(baseWheelMaterial, isSelected);
  const cabinMaterial = useWireframeMaterial(baseCabinMaterial, isSelected);

  const speed = useMemo(() => Math.random() * 5 + 5, []);
  const direction = useRef(new THREE.Vector3(0, 0, 1));
  const isTurning = useRef(false);
  const lastTurnPosition = useRef<THREE.Vector3>(new THREE.Vector3());


  useEffect(() => {
    if (groupRef.current) {
        groupRef.current.position.set(...initialPosition);
        lastTurnPosition.current.set(...initialPosition);
        // Random initial direction
        const initialAngle = Math.floor(Math.random() * 4) * (Math.PI / 2);
        direction.current.applyAxisAngle(new THREE.Vector3(0, 1, 0), initialAngle);
        groupRef.current.rotation.y = initialAngle;
    }
  }, [initialPosition]);
  
  const checkCollisions = (nextPosition: THREE.Vector3): boolean => {
    if (!groupRef.current) return false;

    const carBBox = new THREE.Box3().setFromObject(groupRef.current);
    const carSize = new THREE.Vector3();
    carBBox.getSize(carSize);
    
    let nextCarBBox = new THREE.Box3().setFromCenterAndSize(nextPosition, carSize);
    
    const carLength = carSize.z > carSize.x ? carSize.z : carSize.x;
    const extension = direction.current.clone().multiplyScalar(carLength * 0.3);
    nextCarBBox.expandByVector(extension.multiplyScalar(0.5));
    const centerWithOffset = nextPosition.clone().add(extension.clone().multiplyScalar(0.5));
    nextCarBBox = new THREE.Box3().setFromCenterAndSize(centerWithOffset, carSize);


    for (const house of houseLayouts) {
        const houseSize = new THREE.Vector3(house.baseWidth * house.scale[0], 5, house.baseDepth * house.scale[2]);
        const houseBBox = new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(...house.position), houseSize);
        if (nextCarBBox.intersectsBox(houseBBox)) {
            return true;
        }
    }

    for (const tree of treeLayouts) {
        const treeSize = new THREE.Vector3(2 * tree.scale, 6 * tree.scale, 2 * tree.scale);
        const treeBBox = new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(...tree.position), treeSize);
        if (nextCarBBox.intersectsBox(treeBBox)) {
            return true;
        }
    }

    return false;
  };


  useFrame((state, delta) => {
    TWEEN.update(state.clock.elapsedTime * 1000);
    
    if (!groupRef.current) return;
    
    // AI control logic
    if (isTurning.current) return;

    const moveDelta = direction.current.clone().multiplyScalar(speed * delta);
    const nextPosition = groupRef.current.position.clone().add(moveDelta);
    
    if (Math.abs(nextPosition.x) > worldBoundary || Math.abs(nextPosition.z) > worldBoundary) {
        isTurning.current = true;
        const turnAngle = Math.PI; // 180-degree turn
        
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
              lastTurnPosition.current.copy(groupRef.current.position);
              isTurning.current = false;
            }
          })
          .start(state.clock.elapsedTime * 1000);
        return;
    }

    if (checkCollisions(nextPosition)) {
        isTurning.current = true;
        const turnAngle = Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2;
        
        const startRotation = groupRef.current.rotation.clone();
        const endRotation = new THREE.Euler(startRotation.x, startRotation.y + turnAngle, startRotation.z);

        new TWEEN.Tween({ y: startRotation.y })
          .to({ y: endRotation.y }, 500)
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
              lastTurnPosition.current.copy(groupRef.current.position);
              isTurning.current = false;
            }
          })
          .start(state.clock.elapsedTime * 1000);

        return;
    }

    groupRef.current.position.copy(nextPosition);


    const gridCell = clusterSeparation;
    const distSinceLastTurn = groupRef.current.position.distanceTo(lastTurnPosition.current);

    if (distSinceLastTurn > gridCell / 2) {
        const isAtIntersectionX = Math.abs(groupRef.current.position.x % gridCell) < 0.5;
        const isAtIntersectionZ = Math.abs(groupRef.current.position.z % gridCell) < 0.5;

        if (isAtIntersectionX && isAtIntersectionZ) {
          const snappedX = Math.round(groupRef.current.position.x / gridCell) * gridCell;
          const snappedZ = Math.round(groupRef.current.position.z / gridCell) * gridCell;
          groupRef.current.position.x = snappedX;
          groupRef.current.position.z = snappedZ;

          const choice = Math.random();
          let turnAngle = 0;

          if (choice < 0.33) {
            turnAngle = Math.PI / 2;
          } else if (choice < 0.66) {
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
                  lastTurnPosition.current.copy(groupRef.current.position);
                  isTurning.current = false;
                }
              })
              .start(state.clock.elapsedTime * 1000);
          }
        }
    }
  });


  return (
    <group ref={groupRef} position={initialPosition} rotation={[0, Math.PI, 0]} onClick={(e) => { e.stopPropagation(); setSelectedObject(id); }}>
      <mesh geometry={bodyGeometry} material={carMaterial} castShadow />
      
      <mesh geometry={cabinGeometry} material={cabinMaterial} position={[0, 0.315 * 0.7, -0.07 * 0.7]} castShadow />

      <mesh geometry={wheelGeometry} material={wheelMaterial} position={[-0.385 * 0.7, -0.105 * 0.7, 0.49 * 0.7]} rotation={[0, 0, Math.PI / 2]} />
      <mesh geometry={wheelGeometry} material={wheelMaterial} position={[0.385 * 0.7, -0.105 * 0.7, 0.49 * 0.7]} rotation={[0, 0, Math.PI / 2]} />
      <mesh geometry={wheelGeometry} material={wheelMaterial} position={[-0.385 * 0.7, -0.105 * 0.7, -0.49 * 0.7]} rotation={[0, 0, Math.PI / 2]} />
      <mesh geometry={wheelGeometry} material={wheelMaterial} position={[0.385 * 0.7, -0.105 * 0.7, -0.49 * 0.7]} rotation={[0, 0, Math.PI / 2]} />
    </group>
  );
};
