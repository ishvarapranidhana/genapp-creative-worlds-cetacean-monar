
"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { WorldConfig } from "@/lib/world-config";

interface ThreeCanvasProps {
  config: WorldConfig;
}

export default function ThreeCanvas({ config }: ThreeCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  // Use stable refs for Three.js objects
  const rendererRef = useRef<THREE.WebGLRenderer>();
  const sceneRef = useRef<THREE.Scene>();
  const cameraRef = useRef<THREE.OrthographicCamera>();
  const objectGroupRef = useRef<THREE.Group>();
  const geometryRef = useRef<THREE.CircleGeometry>();

  // Initial setup effect, runs once
  useEffect(() => {
    if (!mountRef.current) return;

    const currentMount = mountRef.current;
    const frustumSize = 25;

    // Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Camera
    const aspect = currentMount.clientWidth / currentMount.clientHeight;
    const camera = new THREE.OrthographicCamera(
        (frustumSize * aspect) / -2,
        (frustumSize * aspect) / 2,
        frustumSize / 2,
        frustumSize / -2,
        0.1,
        100
    );
    camera.position.z = 10;
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    rendererRef.current = renderer;
    currentMount.appendChild(renderer.domElement);

    // Object Group
    const objectGroup = new THREE.Group();
    objectGroupRef.current = objectGroup;
    scene.add(objectGroup);
    
    // Geometry (shared)
    geometryRef.current = new THREE.CircleGeometry(0.5, 32);

    const animate = () => {
      if (!rendererRef.current || !sceneRef.current || !cameraRef.current) return;
      requestAnimationFrame(animate);
      rendererRef.current.render(sceneRef.current, cameraRef.current);
    };
    animate();

    const handleResize = () => {
        if (rendererRef.current && cameraRef.current && mountRef.current) {
            const width = mountRef.current.clientWidth;
            const height = mountRef.current.clientHeight;
            rendererRef.current.setSize(width, height);
    
            const newAspect = width / height;
            cameraRef.current.left = (frustumSize * newAspect) / -2;
            cameraRef.current.right = (frustumSize * newAspect) / 2;
            cameraRef.current.top = frustumSize / 2;
            cameraRef.current.bottom = frustumSize / -2;
            cameraRef.current.updateProjectionMatrix();
        }
    };
    window.addEventListener("resize", handleResize);

    // Initial resize call
    handleResize();

    return () => {
      window.removeEventListener("resize", handleResize);
      if (mountRef.current && rendererRef.current?.domElement) {
        if (currentMount.contains(rendererRef.current.domElement)) {
          currentMount.removeChild(rendererRef.current.domElement);
        }
      }
      geometryRef.current?.dispose();
      rendererRef.current?.dispose();
    };
  }, []);

  // Effect to update scene based on config changes
  useEffect(() => {
    const scene = sceneRef.current;
    const objectGroup = objectGroupRef.current;
    const renderer = rendererRef.current;
    const geometry = geometryRef.current;

    if (!scene || !objectGroup || !renderer || !geometry) return;

    // Update global settings
    renderer.setClearColor(config.global.backgroundColor, 1);
    
    const ambientLight = scene.getObjectByName("ambientLight") as THREE.AmbientLight;
    if (ambientLight) {
        ambientLight.intensity = config.global.ambientLightIntensity;
    } else {
        const newAmbientLight = new THREE.AmbientLight(0xffffff, config.global.ambientLightIntensity);
        newAmbientLight.name = "ambientLight";
        scene.add(newAmbientLight);
    }


    // Clear old objects
    while (objectGroup.children.length > 0) {
      const child = objectGroup.children[0];
      objectGroup.remove(child);
      if (child instanceof THREE.Mesh) {
        child.material.dispose();
      }
    }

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
      const clusterX =
        clusterCount > 1 ? mainRadius * Math.cos(index * angleStep) : 0;
      const clusterY =
        clusterCount > 1 ? mainRadius * Math.sin(index * angleStep) : 0;

      for (let i = 0; i < level.objectCount; i++) {
        const mesh = new THREE.Mesh(geometry, material);

        const angle = Math.random() * 2 * Math.PI;
        const radius = Math.sqrt(Math.random()) * clusterRadius;

        mesh.position.x = clusterX + radius * Math.cos(angle);
        mesh.position.y = clusterY + radius * Math.sin(angle);
        mesh.position.z = 0;

        mesh.scale.set(
          level.objectConfig.scale,
          level.objectConfig.scale,
          1
        );
        objectGroup.add(mesh);
      }
    });
  }, [config]);

  return <div ref={mountRef} className="w-full h-full outline-none" role="tabpanel" tabIndex={0} />;
}
