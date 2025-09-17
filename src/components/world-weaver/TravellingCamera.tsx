
"use client";

import { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useWorldState } from '../../stores/useWorldState';

export const TravellingCamera: React.FC = () => {
    const { camera } = useThree();
    const {
        configuration,
        targetCarId,
        clusterSeparation,
        setTravellingCameraState,
        cameraPosition,
        carDirection,
    } = useWorldState();
    
    const internalCarPosition = useRef<THREE.Vector3>(new THREE.Vector3());
    const internalCarDirection = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 1));
    const speed = 10.0;
    const lastDecisionPoint = useRef<THREE.Vector3>(new THREE.Vector3());
    
    // Initialize or restore state
    useEffect(() => {
        const targetCarCluster = configuration?.extension.levels[0].clusters.find(c => c.uuid === targetCarId);
        if (targetCarCluster) {
            const carPos = new THREE.Vector3().fromArray(targetCarCluster.position);
            
            if (cameraPosition && carDirection) {
                // Restore from saved state
                internalCarPosition.current.fromArray(cameraPosition);
                internalCarDirection.current.copy(carDirection);
            } else {
                // Initialize to car's starting position
                internalCarPosition.current.copy(carPos);
                internalCarDirection.current.set(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), targetCarCluster.rotation[1]);
            }
            lastDecisionPoint.current.copy(internalCarPosition.current);
            lastDecisionPoint.current.x = Math.round(lastDecisionPoint.current.x / clusterSeparation) * clusterSeparation;
            lastDecisionPoint.current.z = Math.round(lastDecisionPoint.current.z / clusterSeparation) * clusterSeparation;

        }
    }, [targetCarId, configuration, cameraPosition, carDirection, clusterSeparation]);

    useFrame((state, delta) => {
        // Move the "car"
        const moveDelta = internalCarDirection.current.clone().multiplyScalar(speed * delta);
        internalCarPosition.current.add(moveDelta);

        // Check if we are at an intersection (a new grid point)
        const currentGridX = Math.round(internalCarPosition.current.x / clusterSeparation) * clusterSeparation;
        const currentGridZ = Math.round(internalCarPosition.current.z / clusterSeparation) * clusterSeparation;
        
        if (Math.abs(currentGridX - lastDecisionPoint.current.x) > 0.1 || Math.abs(currentGridZ - lastDecisionPoint.current.z) > 0.1) {
            // Snap to grid point to correct drift
            internalCarPosition.current.x = currentGridX;
            internalCarPosition.current.z = currentGridZ;
            lastDecisionPoint.current.set(currentGridX, 0, currentGridZ);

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
        const cameraHeight = 4.0;
        const lookAheadDistance = 15.0;

        const camPos = internalCarPosition.current.clone();
        camPos.y = cameraHeight;

        const lookAtPos = camPos.clone().add(internalCarDirection.current.clone().multiplyScalar(lookAheadDistance));

        camera.position.lerp(camPos, 0.1);
        camera.lookAt(lookAtPos);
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
