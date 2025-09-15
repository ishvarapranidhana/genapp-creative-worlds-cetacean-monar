
"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { WorldConfig } from "@/lib/world-config";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

interface ThreeCanvasProps {
  config: WorldConfig;
}

// Poisson-disc sampling algorithm
function poissonDiscSampler(width: number, height: number, radius: number, k: number, maxAttempts: number) {
    const n = 2; // 2D
    const cellSize = radius / Math.sqrt(n);
    const gridWidth = Math.ceil(width / cellSize);
    const gridHeight = Math.ceil(height / cellSize);
    const grid = new Array(gridWidth * gridHeight).fill(null);
    const active = [];
    const samples = [];

    function toGridCoords(p: THREE.Vector2) {
        return new THREE.Vector2(Math.floor(p.x / cellSize), Math.floor(p.y / cellSize));
    }

    function addSample(p: THREE.Vector2) {
        samples.push(p);
        active.push(p);
        const gridPos = toGridCoords(p);
        grid[gridPos.y * gridWidth + gridPos.x] = p;
    }

    // Initial sample
    addSample(new THREE.Vector2(Math.random() * width, Math.random() * height));

    while (active.length > 0 && samples.length < maxAttempts) {
        const randIndex = Math.floor(Math.random() * active.length);
        const pos = active[randIndex];
        let found = false;

        for (let i = 0; i < k; i++) {
            const angle = Math.random() * 2 * Math.PI;
            const r = Math.random() * radius + radius; // Start check from radius to 2*radius
            const newPos = new THREE.Vector2(pos.x + r * Math.cos(angle), pos.y + r * Math.sin(angle));

            if (newPos.x >= 0 && newPos.x < width && newPos.y >= 0 && newPos.y < height) {
                const gridPos = toGridCoords(newPos);
                let tooClose = false;
                // Check neighbors
                for (let y = -1; y <= 1; y++) {
                    for (let x = -1; x <= 1; x++) {
                        const neighborGridPos = new THREE.Vector2(gridPos.x + x, gridPos.y + y);
                        if (
                            neighborGridPos.x >= 0 && neighborGridPos.x < gridWidth &&
                            neighborGridPos.y >= 0 && neighborGridPos.y < gridHeight
                        ) {
                            const neighbor = grid[neighborGridPos.y * gridWidth + neighborGridPos.x];
                            if (neighbor && neighbor.distanceTo(newPos) < radius) {
                                tooClose = true;
                                break;
                            }
                        }
                    }
                    if (tooClose) break;
                }
                if (!tooClose) {
                    addSample(newPos);
                    found = true;
                    break;
                }
            }
        }

        if (!found) {
            active.splice(randIndex, 1);
        }
    }
    return samples;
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
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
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
    camera.position.set(10, 10, 10);
    camera.lookAt(scene.position);
    scene.add(camera);
    
    // === Controls ===
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;

    // === Lights & Objects ===
    const ambientLight = new THREE.AmbientLight(0xffffff, config.global.ambientLightIntensity);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.5);
    directionalLight.position.set(-8, 15, 10);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    directionalLight.shadow.camera.near = 0.5;
    directionalLight.shadow.camera.far = 50;
    scene.add(directionalLight);
    
    renderer.setClearColor(config.global.backgroundColor, 1);

    // Add surface plane
    const planeGeometry = new THREE.PlaneGeometry(50, 50);
    const planeMaterial = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, metalness: 0.2 });
    const plane = new THREE.Mesh(planeGeometry, planeMaterial);
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = -0.5;
    plane.receiveShadow = true;
    scene.add(plane);
    
    const objectGroup = new THREE.Group();
    scene.add(objectGroup);

    const geometry = new THREE.IcosahedronGeometry(0.7, 1);

    const enabledLevels = config.levels.filter((l) => l.enabled);
    const clusterCount = enabledLevels.length;
    const angleStep = (2 * Math.PI) / (clusterCount || 1);
    const mainRadius = config.global.clusterSeparation;

    enabledLevels.forEach((level, index) => {
      if (level.objectConfig.type !== "circle") return;

      const material = new THREE.MeshStandardMaterial({
        color: level.objectConfig.color,
        roughness: 0.2,
        metalness: 0.5
      });

      const clusterX = clusterCount > 1 ? mainRadius * Math.cos(index * angleStep) : 0;
      const clusterZ = clusterCount > 1 ? mainRadius * Math.sin(index * angleStep) : 0;

      const size = level.clusterRadius * 2;
      const points = poissonDiscSampler(size, size, level.objectSeparation, 20, level.objectCount);

      for (const point of points) {
        const mesh = new THREE.Mesh(geometry, material);

        mesh.position.x = clusterX + point.x - level.clusterRadius;
        mesh.position.z = clusterZ + point.y - level.clusterRadius;
        mesh.position.y = Math.random() * 0.2;

        const scale = level.objectConfig.scale * (0.8 + Math.random() * 0.4);
        mesh.scale.set(scale, scale, scale);
        
        mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);

        mesh.castShadow = true;
        mesh.receiveShadow = true; 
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

    // === Animation Loop ===
    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // === Cleanup ===
    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animationFrameId);
      
      controls.dispose();
      renderer.dispose();
      
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          if (object.geometry) {
            object.geometry.dispose();
          }
          if (object.material) {
            if (Array.isArray(object.material)) {
              object.material.forEach(material => material.dispose());
            } else {
              object.material.dispose();
            }
          }
        }
      });
      
      if (currentMount && renderer.domElement) {
        // Check to prevent error if already removed
        if (currentMount.contains(renderer.domElement)) {
          currentMount.removeChild(renderer.domElement);
        }
      }
    };
  }, [config]);

  return <div ref={mountRef} className="w-full h-full" role="tabpanel" />;
}
