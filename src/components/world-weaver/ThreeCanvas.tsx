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
  const lightRef = useRef<THREE.AmbientLight | null>(null);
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

    // Light
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);
    lightRef.current = ambientLight;
    scene.add(ambientLight);
    
    // Group for objects
    const objectGroup = new THREE.Group();
    objectGroupRef.current = objectGroup;
    scene.add(objectGroup);

    // Animation loop
    const animate = () => {
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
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
    if (!sceneRef.current || !objectGroupRef.current || !lightRef.current || !rendererRef.current) return;

    // Update global settings
    lightRef.current.intensity = config.global.ambientLightIntensity;
    rendererRef.current.setClearColor(config.global.backgroundColor, 1);
    
    // Clear existing objects
    while (objectGroupRef.current.children.length > 0) {
      objectGroupRef.current.remove(objectGroupRef.current.children[0]);
    }

    // Add new objects
    const geometry = new THREE.CircleGeometry(0.5, 32);

    config.levels.forEach(level => {
      if (!level.enabled || level.objectConfig.type !== 'circle') return;

      const material = new THREE.MeshStandardMaterial({ 
          color: level.objectConfig.color,
          side: THREE.DoubleSide
      });

      for (let i = 0; i < level.objectCount; i++) {
        const mesh = new THREE.Mesh(geometry, material);
        
        // Simple random positioning within a plane for each level
        mesh.position.x = (Math.random() - 0.5) * 20;
        mesh.position.y = (Math.random() - 0.5) * 20;
        mesh.position.z = level.id * 2; // Use level ID for z-depth
        
        mesh.scale.set(level.objectConfig.scale, level.objectConfig.scale, 1);
        objectGroupRef.current?.add(mesh);
      }
    });

  }, [config]);

  return <div ref={mountRef} className="w-full h-full outline-none" tabIndex={0} />;
}
