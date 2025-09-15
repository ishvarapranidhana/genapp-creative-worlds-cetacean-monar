
"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { WorldConfig } from "@/lib/world-config";

interface ThreeCanvasProps {
  config: WorldConfig;
}

export default function ThreeCanvas({ config }: ThreeCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const zoomLevel = useRef(1);

  useEffect(() => {
    if (!mountRef.current) return;

    const currentMount = mountRef.current;
    let scene: THREE.Scene;
    let camera: THREE.OrthographicCamera;
    let objectGroup: THREE.Group;

    // Initialize renderer only once
    if (!rendererRef.current) {
      rendererRef.current = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      currentMount.appendChild(rendererRef.current.domElement);
    }
    const renderer = rendererRef.current;

    // === Scene Setup ===
    scene = new THREE.Scene();
    objectGroup = new THREE.Group();
    scene.add(objectGroup);

    // === Camera Setup ===
    const frustumSize = 25;
    const aspect = currentMount.clientWidth / currentMount.clientHeight;
    camera = new THREE.OrthographicCamera(
      frustumSize * aspect / -2,
      frustumSize * aspect / 2,
      frustumSize / 2,
      frustumSize / -2,
      0.1,
      100
    );
    camera.position.z = 10;
    
    // === Lights ===
    const ambientLight = new THREE.AmbientLight(0xffffff, config.global.ambientLightIntensity);
    scene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(5, 5, 5);
    scene.add(directionalLight);

    // === Object Creation ===
    renderer.setClearColor(config.global.backgroundColor, 1);

    const enabledLevels = config.levels.filter((l) => l.enabled);
    const clusterCount = enabledLevels.length;
    const angleStep = (2 * Math.PI) / (clusterCount || 1);
    const mainRadius = 6;
    const geometry = new THREE.CircleGeometry(0.5, 32);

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

    // === Update Camera Projection ===
    const updateCameraProjection = () => {
      if (camera && mountRef.current) {
        const aspect = mountRef.current.clientWidth / mountRef.current.clientHeight;
        const zoomedFrustum = frustumSize / zoomLevel.current;
        camera.left = (zoomedFrustum * aspect) / -2;
        camera.right = (zoomedFrustum * aspect) / 2;
        camera.top = zoomedFrustum / 2;
        camera.bottom = zoomedFrustum / -2;
        camera.updateProjectionMatrix();
      }
    };

    // === Resize Handler ===
    const handleResize = () => {
      if (renderer && currentMount) {
        const width = currentMount.clientWidth;
        const height = currentMount.clientHeight;
        renderer.setSize(width, height);
        updateCameraProjection();
      }
    };
    
    // === Zoom Handler ===
    const handleWheel = (event: WheelEvent) => {
        event.preventDefault();
        zoomLevel.current -= event.deltaY * 0.001;
        zoomLevel.current = Math.max(0.1, Math.min(zoomLevel.current, 5)); // Clamp zoom
        updateCameraProjection();
    };

    window.addEventListener("resize", handleResize);
    currentMount.addEventListener("wheel", handleWheel, { passive: false });
    handleResize(); // Initial call

    // === Animation Loop ===
    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();

    // === Cleanup ===
    return () => {
      window.removeEventListener("resize", handleResize);
      if (currentMount) {
        currentMount.removeEventListener("wheel", handleWheel);
      }
      cancelAnimationFrame(animationFrameId);

      // Dispose of all objects in the group
      while (objectGroup.children.length > 0) {
        const mesh = objectGroup.children[0] as THREE.Mesh;
        if(mesh.geometry) mesh.geometry.dispose();
        if(mesh.material) {
             // In case of an array of materials
            if (Array.isArray(mesh.material)) {
                mesh.material.forEach(material => material.dispose());
            } else {
                mesh.material.dispose();
            }
        }
        objectGroup.remove(mesh);
      }
      scene.remove(objectGroup);
      
      // Dispose of the shared geometry if it's the last one
      geometry.dispose();
    };
  }, [config]); // Rerun effect if config changes

  return <div ref={mountRef} className="w-full h-full outline-none" role="tabpanel" tabIndex={0} />;
}
