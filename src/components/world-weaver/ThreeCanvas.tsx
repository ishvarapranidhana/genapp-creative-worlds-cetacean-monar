"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { WorldConfig } from "@/lib/world-config";

interface ThreeCanvasProps {
  config: WorldConfig;
}

export default function ThreeCanvas({ config }: ThreeCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  
  // Using refs to hold Three.js objects to prevent re-creation on re-renders
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.OrthographicCamera | null>(null);
  const ambientLightRef = useRef<THREE.AmbientLight | null>(null);
  const directionalLightRef = useRef<THREE.DirectionalLight | null>(null);
  const objectGroupRef = useRef<THREE.Group | null>(null);

  // Initial setup effect, runs once
  useEffect(() => {
    if (!mountRef.current) return;

    const currentMount = mountRef.current;

    // Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Camera
    const aspect = currentMount.clientWidth / currentMount.clientHeight;
    const frustumSize = 20;
    const camera = new THREE.OrthographicCamera(
        frustumSize * aspect / -2, 
        frustumSize * aspect / 2, 
        frustumSize / 2, 
        frustumSize / -2, 
        0.1, 
        100
    );
    camera.position.z = 50;
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    rendererRef.current = renderer;
    currentMount.appendChild(renderer.domElement);

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);
    ambientLightRef.current = ambientLight;
    scene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(5, 5, 5);
    directionalLightRef.current = directionalLight;
    scene.add(directionalLight);
    
    // Group for objects
    const objectGroup = new THREE.Group();
    objectGroupRef.current = objectGroup;
    scene.add(objectGroup);

    // Animation loop
    const animate = () => {
      if (!rendererRef.current || !sceneRef.current || !cameraRef.current) return;
      requestAnimationFrame(animate);
      rendererRef.current.render(sceneRef.current, cameraRef.current);
    };
    animate();

    // Resize handler
    const handleResize = () => {
      if (rendererRef.current && cameraRef.current && mountRef.current) {
        const width = mountRef.current.clientWidth;
        const height = mountRef.current.clientHeight;
        rendererRef.current.setSize(width, height);
        
        const newAspect = width / height;
        cameraRef.current.left = frustumSize * newAspect / -2;
        cameraRef.current.right = frustumSize * newAspect / 2;
        cameraRef.current.top = frustumSize / 2;
        cameraRef.current.bottom = frustumSize / -2;
        cameraRef.current.updateProjectionMatrix();
      }
    };
    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      if (mountRef.current && rendererRef.current) {
        mountRef.current.removeChild(rendererRef.current.domElement);
      }
    };
  }, []);

  // Effect to update scene based on config changes
  useEffect(() => {
    if (!sceneRef.current || !objectGroupRef.current || !ambientLightRef.current || !rendererRef.current) return;

    // Update global settings
    ambientLightRef.current.intensity = config.global.ambientLightIntensity;
    rendererRef.current.setClearColor(config.global.backgroundColor, 1);
    
    // Clear existing objects
    while (objectGroupRef.current.children.length > 0) {
      objectGroupRef.current.remove(objectGroupRef.current.children[0]);
    }

    // Add new objects
    const geometry = new THREE.CircleGeometry(0.5, 32);

    const enabledLevels = config.levels.filter(l => l.enabled);
    const clusterCount = enabledLevels.length;
    const angleStep = (2 * Math.PI) / (clusterCount || 1);
    const mainRadius = 6; // Radius of the main circle on which clusters are placed

    enabledLevels.forEach((level, index) => {
      if (level.objectConfig.type !== 'circle') return;

      const material = new THREE.MeshBasicMaterial({ 
          color: level.objectConfig.color,
          side: THREE.DoubleSide
      });
      
      const clusterRadius = 3.5; // Radius of each individual cluster
      const clusterX = clusterCount > 1 ? mainRadius * Math.cos(index * angleStep) : 0;
      const clusterY = clusterCount > 1 ? mainRadius * Math.sin(index * angleStep) : 0;

      for (let i = 0; i < level.objectCount; i++) {
        const mesh = new THREE.Mesh(geometry, material);
        
        const angle = Math.random() * 2 * Math.PI;
        // Correct way to get a uniform distribution in a circle
        const radius = Math.sqrt(Math.random()) * clusterRadius;

        mesh.position.x = clusterX + radius * Math.cos(angle);
        mesh.position.y = clusterY + radius * Math.sin(angle);
        mesh.position.z = level.id * 0.1; // Small z offset per level to avoid z-fighting
        
        mesh.scale.set(level.objectConfig.scale, level.objectConfig.scale, 1);
        objectGroupRef.current?.add(mesh);
      }
    });

  }, [config]);

  return <div ref={mountRef} className="w-full h-full outline-none" tabIndex={0} />;
}
