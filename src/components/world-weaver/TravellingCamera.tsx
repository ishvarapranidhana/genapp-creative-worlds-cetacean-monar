
"use client";

import { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useWorldState } from '../../stores/useWorldState';

export const TravellingCamera: React.FC = () => {
    const { camera } = useThree();
    const {
        clusterSeparation,
        setTravellingCameraState,
        cameraPosition,
        carDirection,
        houseLayouts,
    } = useWorldState();
    
    const internalCarPosition = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.4, 0));
    const internalCarDirection = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 1));
    const lookAtTarget = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.4, 1));
    const speed = 7.5; 
    const lastDecisionPoint = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0));

    const worldBounds = useRef({ minX: -150, maxX: 150, minZ: -150, maxZ: 150 });

    useEffect(() => {
        if (houseLayouts.length > 0) {
            let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
            for (const layout of houseLayouts) {
                const x = layout.position[0];
                const z = layout.position[2];
                if (x < minX) minX = x;
                if (x > maxX) maxX = x;
                if (z < minZ) minZ = z;
                if (z > maxZ) maxZ = z;
            }
            worldBounds.current = { minX: minX - 10, maxX: maxX + 10, minZ: minZ - 10, maxZ: maxZ + 10 };
        }
    }, [houseLayouts]);
    
    // Initialize or restore state
    useEffect(() => {
        if (cameraPosition && carDirection) {
            // Restore from saved state
            internalCarPosition.current.fromArray(cameraPosition);
            internalCarDirection.current.copy(carDirection);
        } else {
            // Initialize to grid center
            internalCarPosition.current.set(0, 1.4, 0);
            internalCarDirection.current.set(0, 0, 1);
        }
        lastDecisionPoint.current.copy(internalCarPosition.current);
        lastDecisionPoint.current.y = 0; // only consider XZ plane
        lastDecisionPoint.current.x = Math.round(lastDecisionPoint.current.x / clusterSeparation) * clusterSeparation;
        lastDecisionPoint.current.z = Math.round(lastDecisionPoint.current.z / clusterSeparation) * clusterSeparation;
        lookAtTarget.current.copy(internalCarPosition.current).add(internalCarDirection.current.clone().multiplyScalar(15.0));

    }, [cameraPosition, carDirection, clusterSeparation]);

    useFrame((state, delta) => {
        // Move the "car"
        const moveDelta = internalCarDirection.current.clone().multiplyScalar(speed * delta);
        const nextPosition = internalCarPosition.current.clone().add(moveDelta);
        
        // Boundary check
        if (
            nextPosition.x < worldBounds.current.minX ||
            nextPosition.x > worldBounds.current.maxX ||
            nextPosition.z < worldBounds.current.minZ ||
            nextPosition.z > worldBounds.current.maxZ
        ) {
            // Out of bounds, force a 180 turn
            internalCarDirection.current.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
            lastDecisionPoint.current.copy(internalCarPosition.current); // Reset decision point
        } else {
            internalCarPosition.current.copy(nextPosition);
        }


        // Check if we have travelled far enough to make a new decision
        const distFromLastDecision = internalCarPosition.current.distanceTo(lastDecisionPoint.current);

        if (distFromLastDecision > clusterSeparation) {
            // Snap to grid point to correct drift
            const currentGridX = Math.round(internalCarPosition.current.x / clusterSeparation) * clusterSeparation;
            const currentGridZ = Math.round(internalCarPosition.current.z / clusterSeparation) * clusterSeparation;
            internalCarPosition.current.x = currentGridX;
            internalCarPosition.current.z = currentGridZ;

            lastDecisionPoint.current.set(currentGridX, 1.4, currentGridZ);

            // Make a decision: turn left, right, or go straight
            const choice = Math.random();
            let turnAngle = 0;
            if (choice < 0.33) { // Turn Left
                turnAngle = Math.PI / 2;
            } else if (choice < 0.66) { // Turn Right
                turnAngle = -Math.PI / 2;
            }
            // Else, go straight (turnAngle = 0)
            
            internalCarDirection.current.applyAxisAngle(new THREE.Vector3(0, 1, 0), turnAngle);
        }

        // Update camera
        const lookAheadDistance = 15.0;

        // Camera position is the car's position
        const camPos = internalCarPosition.current;

        const lookAtPos = camPos.clone().add(internalCarDirection.current.clone().multiplyScalar(lookAheadDistance));
        lookAtTarget.current.lerp(lookAtPos, 0.05); // Smoothed look-at

        camera.position.copy(camPos);
        camera.lookAt(lookAtTarget.current);
    });

    // Save state on dismount
    useEffect(() => {
        return () => {
            setTravellingCameraState({
                cameraPosition: internalCarPosition.current.toArray(),
                carDirection: internalCarDirection.current,
            });
        };
    }, [setTravellingCameraState]);

    return null;
};
