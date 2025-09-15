
"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { WorldConfig } from "@/lib/world-config";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import TWEEN from "@tweenjs/tween.js";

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
    if (width > 0 && height > 0) {
      addSample(new THREE.Vector2(Math.random() * width, Math.random() * height));
    }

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
  const rendererRef = useRef<THREE.WebGLRenderer>();
  const sceneRef = useRef<THREE.Scene>();
  const cameraRef = useRef<THREE.OrthographicCamera>();
  const controlsRef = useRef<OrbitControls>();
  const objectGroupRef = useRef<THREE.Group>();
  const pulsingObjectsRef = useRef<THREE.Mesh[]>([]);
  const clockRef = useRef<THREE.Clock>();
  const objectsByLevelRef = useRef<Map<number, THREE.Group[]>>(new Map());

  // Effect for initial setup, runs only once
  useEffect(() => {
    if (!mountRef.current) return;
    const currentMount = mountRef.current;
    
    clockRef.current = new THREE.Clock();

    // === Scene and Renderer ===
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    
    // Custom "grass band" environment map for reflections
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const context = canvas.getContext('2d');
    const canvases = [canvas, canvas, canvas, canvas, canvas, canvas].map((c, i) => {
        const newCanvas = c.cloneNode() as HTMLCanvasElement;
        const newCtx = newCanvas.getContext('2d')!;
        newCtx.fillStyle = '#888'; // Top and bottom color
        if (i >= 0 && i <= 3) { // Left, Right, Front, Back
            newCtx.fillStyle = '#444'; // Side colors
        }
        newCtx.fillRect(0, 0, 128, 128);

        if (i >= 0 && i <= 3) {
          newCtx.fillStyle = 'green';
          newCtx.fillRect(0, 50, 128, 28); // horizontal green band
        }
        return newCanvas;
    });
    const grassEnvMap = new THREE.CubeTexture(canvases);
    grassEnvMap.needsUpdate = true;
    scene.environment = grassEnvMap;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    currentMount.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // === Camera ===
    const frustumSize = 2000;
    const aspect = currentMount.clientWidth / currentMount.clientHeight;
    const camera = new THREE.OrthographicCamera(
      frustumSize * aspect / -2,
      frustumSize * aspect / 2,
      frustumSize / 2,
      frustumSize / -2,
      0.1,
      1000
    );
    camera.position.set(10, 10, 10);
    camera.lookAt(scene.position);
    scene.add(camera);
    cameraRef.current = camera;
    
    // === Controls ===
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controlsRef.current = controls;

    // === Lights ===
    const directionalLight = new THREE.DirectionalLight(0xffffff, 3.5);
    directionalLight.position.set(-8, 15, 10);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    directionalLight.shadow.camera.near = 0.5;
    directionalLight.shadow.camera.far = 50;
    scene.add(directionalLight);
    
    const objectGroup = new THREE.Group();
    scene.add(objectGroup);
    objectGroupRef.current = objectGroup;

    // === Resize Handler ===
    const handleResize = () => {
        if (currentMount && rendererRef.current && cameraRef.current) {
            const width = currentMount.clientWidth;
            const height = currentMount.clientHeight;
            rendererRef.current.setSize(width, height);
            
            const aspect = width / height;
            cameraRef.current.left = frustumSize * aspect / -2;
            cameraRef.current.right = frustumSize * aspect / 2;
            cameraRef.current.top = frustumSize / 2;
            cameraRef.current.bottom = frustumSize / -2;
            cameraRef.current.updateProjectionMatrix();
        }
    };
    window.addEventListener("resize", handleResize);

    // === Animation Loop ===
    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      TWEEN.update();

      if (clockRef.current) {
        const elapsedTime = clockRef.current.getElapsedTime();
        const pulse = (Math.sin(elapsedTime * 2) + 1) / 2; // Oscillates between 0 and 1
        
        pulsingObjectsRef.current.forEach(obj => {
          (obj.material as THREE.MeshStandardMaterial).emissiveIntensity = 1 + pulse * 2; // Pulse from 1 to 3
        });
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // === Cleanup ===
    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animationFrameId);
      TWEEN.removeAll();
      controls.dispose();
      renderer.dispose();
      if (currentMount && renderer.domElement) {
        if (currentMount.contains(renderer.domElement)) {
          currentMount.removeChild(renderer.domElement);
        }
      }
    };
  }, []);

  // Effect for updating scene based on config changes
  useEffect(() => {
    const scene = sceneRef.current;
    const objectGroup = objectGroupRef.current;
    const renderer = rendererRef.current;
    if (!scene || !objectGroup || !renderer) return;

    // Update global settings
    renderer.setClearColor(config.global.backgroundColor, 1);
    
    const geometry = new THREE.IcosahedronGeometry(0.7, 3);
    
    const enabledLevels = config.levels.filter((l) => l.enabled);
    const clusterCount = enabledLevels.length;
    const angleStep = (2 * Math.PI) / (clusterCount || 1);
    const mainRadius = config.global.clusterSeparation;

    // Clear pulsing objects array for repopulation
    pulsingObjectsRef.current = [];

    enabledLevels.forEach((level, index) => {
      if (level.objectConfig.type !== "circle") return;

      if (!objectsByLevelRef.current.has(level.id)) {
        objectsByLevelRef.current.set(level.id, []);
      }

      const clusterX = clusterCount > 1 ? mainRadius * Math.cos(index * angleStep) : 0;
      const clusterZ = clusterCount > 1 ? mainRadius * Math.sin(index * angleStep) : 0;

      const size = level.clusterRadius * 2;
      const points = poissonDiscSampler(size, size, level.objectSeparation, 30, level.objectCount * 2);

      const targetPositions: THREE.Vector3[] = [];
      let addedCount = 0;
      for (const point of points) {
          if (addedCount >= level.objectCount) break;
          const localX = point.x - level.clusterRadius;
          const localZ = point.y - level.clusterRadius;
          if (Math.sqrt(localX * localX + localZ * localZ) <= level.clusterRadius) {
              const targetPos = new THREE.Vector3(
                  clusterX + localX,
                  (Math.random() - 0.5) * 2 * level.verticalScatter,
                  clusterZ + localZ
              );
              targetPositions.push(targetPos);
              addedCount++;
          }
      }
      
      const existingObjects = objectsByLevelRef.current.get(level.id)!;
      const newObjectCount = targetPositions.length;
      const oldObjectCount = existingObjects.length;

      // Add or remove objects to match the new count
      if (newObjectCount > oldObjectCount) {
        for (let i = 0; i < newObjectCount - oldObjectCount; i++) {
          const glassMaterial = new THREE.MeshPhysicalMaterial({
            metalness: 0,
            roughness: 0.1,
            transmission: 1.0,
            thickness: 0.8,
            reflectivity: 0.9,
          });
          const neonCoreMaterial = new THREE.MeshStandardMaterial({
            emissiveIntensity: 1,
          });
          const outerShell = new THREE.Mesh(geometry, glassMaterial);
          const innerCore = new THREE.Mesh(geometry, neonCoreMaterial);
          innerCore.scale.set(0.9, 0.9, 0.9);
          
          const ballGroup = new THREE.Group();
          ballGroup.add(outerShell);
          ballGroup.add(innerCore);
          ballGroup.userData.materials = { glassMaterial, neonCoreMaterial };
          
          const lastObj = existingObjects[existingObjects.length - 1] || new THREE.Group();
          ballGroup.position.copy(lastObj.position); // Start at last known position

          objectGroup.add(ballGroup);
          existingObjects.push(ballGroup);
        }
      } else if (newObjectCount < oldObjectCount) {
        const objectsToRemove = existingObjects.splice(newObjectCount);
        objectsToRemove.forEach(obj => {
          new TWEEN.Tween(obj.scale)
            .to({ x: 0.001, y: 0.001, z: 0.001 }, 500)
            .easing(TWEEN.Easing.Back.In)
            .onComplete(() => objectGroup.remove(obj))
            .start();
        });
      }
      
      // Update materials and animate positions
      existingObjects.forEach((ballGroup, i) => {
        const { glassMaterial, neonCoreMaterial } = ballGroup.userData.materials;
        
        glassMaterial.color.set(level.objectConfig.color);
        neonCoreMaterial.color.set(level.objectConfig.color);
        neonCoreMaterial.emissive.set(level.objectConfig.color);
        
        const innerCore = ballGroup.children.find(c => c instanceof THREE.Mesh && c.material === neonCoreMaterial) as THREE.Mesh;
        if (innerCore) {
            pulsingObjectsRef.current.push(innerCore);
        }

        const scale = level.objectConfig.scale * (0.8 + Math.random() * 0.4);
        
        // Animate position
        new TWEEN.Tween(ballGroup.position)
          .to(targetPositions[i], 1000)
          .easing(TWEEN.Easing.Quadratic.Out)
          .start();
          
        // Animate scale
        new TWEEN.Tween(ballGroup.scale)
          .to({ x: scale, y: scale, z: scale }, 1000)
          .easing(TWEEN.Easing.Quadratic.Out)
          .start();

        ballGroup.children[0].castShadow = true;
        ballGroup.children[0].receiveShadow = true;
      });
    });

    // Handle disabled levels
    const enabledLevelIds = new Set(enabledLevels.map(l => l.id));
    for (const [levelId, objects] of objectsByLevelRef.current.entries()) {
        if (!enabledLevelIds.has(levelId)) {
            objects.forEach(obj => {
                new TWEEN.Tween(obj.scale)
                    .to({ x: 0.001, y: 0.001, z: 0.001 }, 500)
                    .easing(TWEEN.Easing.Back.In)
                    .onComplete(() => objectGroup.remove(obj))
                    .start();
            });
            objectsByLevelRef.current.set(levelId, []);
        }
    }

  }, [config]);

  return <div ref={mountRef} className="w-full h-full flex-1" role="tabpanel" />;
}
