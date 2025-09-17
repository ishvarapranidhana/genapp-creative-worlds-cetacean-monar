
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
    } = useWorldState();
    
    const internalCarPosition = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.4, 0));
    const internalCarDirection = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 1));
    const lookAtTarget = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.4, 1));
    const speed = 7.5; 
    const lastDecisionPoint = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 0));
    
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
        internalCarPosition.current.add(moveDelta);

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
