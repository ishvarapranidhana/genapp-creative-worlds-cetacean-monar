
import React, { useMemo } from 'react';
import * as THREE from 'three';

interface TrailProps {
  points: THREE.Vector3[];
  color: THREE.Color;
}

export const Trail: React.FC<TrailProps> = ({ points, color }) => {
  const geometry = useMemo(() => {
    const geom = new THREE.BufferGeometry().setFromPoints(points);
    // Raise the trail slightly to avoid z-fighting with the grid
    geom.translate(0, 0.05, 0); 
    return geom;
  }, [points]);

  const material = useMemo(() => new THREE.LineBasicMaterial({
    color,
    linewidth: 2,
    transparent: true,
    opacity: 0.7
  }), [color]);

  return <line geometry={geometry} material={material} />;
};
