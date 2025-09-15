
"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { WorldConfig } from "@/lib/world-config";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

interface ThreeCanvasProps {
  config: WorldConfig;
}

export default function ThreeCanvas({ config }: ThreeCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mountRef.current) return;

    const currentMount = mountRef.current;

    // === Scene Setup ===
    const scene = new THREE.Scene();
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    currentMount.appendChild(renderer.domElement);

    // === Camera Setup ===
    const frustumSize = 25;
    const aspect = currentMount.clientWidth / currentMount.clientHeight;
    const camera = new THREE.OrthographicCamera(
      frustumSize * aspect / -2,
      frustumSize * aspect / 2,
      frustumSize / 2,
      frustumSize / -2,
      0.1,
      100
    );
    camera.position.z = 10;
    scene.add(camera);
    
    // === Controls ===
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enableRotate = false; // As it's a 2D scene, rotation might not be desired. Can be enabled.

    // === Lights & Objects ===
    const ambientLight = new THREE.AmbientLight(0xffffff, config.global.ambientLightIntensity);
    scene.add(ambientLight);
    
    renderer.setClearColor(config.global.backgroundColor, 1);
    
    const objectGroup = new THREE.Group();
    scene.add(objectGroup);

    const geometry = new THREE.CircleGeometry(0.5, 32);

    const enabledLevels = config.levels.filter((l) => l.enabled);
    const clusterCount = enabledLevels.length;
    const angleStep = (2 * Math.PI) / (clusterCount || 1);
    const mainRadius = 6;

    enabledLevels.forEach((level, index) => {
      if (level.objectConfig.type !== "circle") return;

      const material = new THREE.MeshBasicMaterial({
        color: level.objectConfig.color,
        wireframe: true,
      });

      const clusterRadius = 3.5;
      const clusterX = clusterCount > 1 ? mainRadius * Math.cos(index * angleStep) : 0;
      const clusterY = clusterCount > 1 ? mainRadius * Math.sin(index * angleStep) : 0;

      for (let i = 0; i < level.objectCount; i++) {
        const mesh = new THREE.Mesh(geometry, material);
        const angle = Math.random() * 2 * Math.PI;
        const radius = Math.sqrt(Math.random()) * clusterRadius;

        mesh.position.x = clusterX + radius * Math.cos(angle);
        mesh.position.y = clusterY + radius * Math.sin(angle);
        mesh.position.z = 0;
        mesh.scale.set(level.objectConfig.scale, level.objectConfig.scale, 1);
        objectGroup.add(mesh);
      }
    });
    
    // === Resize Handler ===
    const handleResize = () => {
        if (currentMount) {
            const width = currentMount.clientWidth;
            const height = currentMount.clientHeight;
            renderer.setSize(width, height);
            
            const aspect = width / height;
            camera.left = frustumSize * aspect / -2;
            camera.right = frustumSize * aspect / 2;
            camera.top = frustumSize / 2;
            camera.bottom = frustumSize / -2;
            camera.updateProjectionMatrix();
        }
    };
    
    window.addEventListener("resize", handleResize);
    handleResize();

    // === Animation Loop ===
    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      controls.update(); // Update controls
      renderer.render(scene, camera);
    };
    animate();

    // === Cleanup ===
    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animationFrameId);
      
      controls.dispose();

      while (objectGroup.children.length > 0) {
        const mesh = objectGroup.children[0] as THREE.Mesh;
        if (mesh.material) {
             if (Array.isArray(mesh.material)) {
                mesh.material.forEach(material => material.dispose());
            } else {
                mesh.material.dispose();
            }
        }
        objectGroup.remove(mesh);
      }
      geometry.dispose();
      
      renderer.dispose();
      if (currentMount && renderer.domElement) {
        currentMount.removeChild(renderer.domElement);
      }
    };
  }, [config]);

  return <div ref={mountRef} className="w-full h-full outline-none" />;
}
