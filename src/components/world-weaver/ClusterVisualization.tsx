
import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Cluster } from '../../lib/world-types';
import { ObjectRenderer } from './ObjectRenderer';
import { useWorldState } from '../../stores/useWorldState';

interface ClusterVisualizationProps {
  cluster: Cluster;
  level: number;
  hideCluster?: boolean;
}

export const ClusterVisualization: React.FC<ClusterVisualizationProps> = ({ cluster, level, hideCluster = false }) => {
  const groupRef = useRef<THREE.Group>(null);
  const { setSelectedCluster, selectedCluster, setSelectedObject, worldMode } = useWorldState();
  
  const isSelected = selectedCluster === cluster.uuid;

  useFrame((state) => {
    if (groupRef.current && worldMode === 'abstract') {
      // Gentle floating animation
      groupRef.current.position.y = cluster.position[1] + Math.sin(state.clock.elapsedTime + level) * 0.2;
    }
  });

  const handleClusterClick = (e: any) => {
    e.stopPropagation();
    setSelectedCluster(cluster.uuid);
  };
  
  if (hideCluster) {
    return null;
  }

  return (
    <group
      ref={groupRef}
      position={cluster.position}
      rotation={cluster.rotation}
      scale={cluster.scale}
    >
      {/* Cluster boundary visualization */}
      {isSelected && (
        <mesh onClick={handleClusterClick}>
          <sphereGeometry args={[cluster.clusterParameters.maxProximityBetweenClusters, 16, 16]} />
          <meshBasicMaterial 
            color="#ffffff" 
            transparent 
            opacity={0.1} 
            wireframe 
          />
        </mesh>
      )}
      
      {/* Render objects in this cluster */}
      {cluster.objects.map((object) => (
        <ObjectRenderer 
          key={object.uuid} 
          object={object}
          levelIndex={level}
          onClick={(e) => {
            e.stopPropagation();
            setSelectedObject(object.uuid);
          }}
        />
      ))}
      
      {/* Render sub-clusters */}
      {cluster.clusters.map((subCluster) => (
        <ClusterVisualization 
          key={subCluster.uuid} 
          cluster={subCluster} 
          level={level + 1}
        />
      ))}
    </group>
  );
};
