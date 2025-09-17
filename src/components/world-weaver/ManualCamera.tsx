
"use client";

import { useFrame, useThree } from '@react-three/fiber';
import { useWorldState } from '../../stores/useWorldState';
import * as THREE from 'three';

export const ManualCamera: React.FC = () => {
    const { camera } = useThree();
    const { controlledCarState, stopManualCarControl } = useWorldState();

    useFrame(() => {
        if (controlledCarState) {
            const { position, quaternion } = controlledCarState;
            
            // Camera position: slightly inside the car, from the driver's seat
            const offset = new THREE.Vector3(0, 0.4, 0.3); // x, y, z offset from car center
            offset.applyQuaternion(quaternion);
            const cameraPosition = position.clone().add(offset);
            
            // Camera target: look forward from the car
            const lookAtDirection = new THREE.Vector3(0, 0, 1);
            lookAtDirection.applyQuaternion(quaternion);
            const lookAtPosition = position.clone().add(lookAtDirection.multiplyScalar(10));
            
            // Smoothly interpolate camera position and target
            camera.position.lerp(cameraPosition, 0.1);
            camera.lookAt(lookAtPosition);

        } else {
            // If car state is lost, exit driving mode
            // This is a safety measure
            stopManualCarControl();
        }
    });

    return null;
};
