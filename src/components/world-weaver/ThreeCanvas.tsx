
"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { WorldConfig } from "@/lib/world-config";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import TWEEN from "@tweenjs/tween.js";

interface ThreeCanvasProps {
  config: WorldConfig;
}

// Shader for the pulsing plasma effect
const plasmaVertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const plasmaFragmentShader = `
  varying vec2 vUv;
  uniform float u_time;
  uniform vec3 u_color;
  uniform float u_rand;
  
  float PI = 3.14159265359;

  float plasma(vec2 pos) {
    float c = 0.0;
    float time = u_time * 0.5 + u_rand;
    c += sin(pos.x * 4.0 + time);
    c += sin(pos.y * 4.0 + time);
    c += sin((pos.x + pos.y + time) * 4.0);
    c += sin(sqrt(pos.x * pos.x + pos.y * pos.y) * 4.0 + time);
    return c / 4.0;
  }

  void main() {
    vec2 pos = vUv;
    float p = plasma(pos);
    
    vec3 color = u_color * (0.5 + 0.5 * sin(PI * p));
    
    gl_FragColor = vec4(color, 1.0);
  }
`;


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
  const shaderMaterialsRef = useRef<THREE.ShaderMaterial[]>([]);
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
    
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    currentMount.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // === Camera ===
    const frustumSize = 20;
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

    const ambientLight = new THREE.AmbientLight(0xffffff, config.global.ambientLightIntensity);
    scene.add(ambientLight);

    // === Grid Helper ===
    const gridHelper = new THREE.GridHelper(100, 100, 0x00ff00, 0x004400);
    gridHelper.receiveShadow = true;
    scene.add(gridHelper);
    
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
            const currentFrustumHeight = cameraRef.current.top - cameraRef.current.bottom;
            const currentFrustumWidth = currentFrustumHeight * aspect;

            cameraRef.current.left = -currentFrustumWidth / 2;
            cameraRef.current.right = currentFrustumWidth / 2;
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
        shaderMaterialsRef.current.forEach(material => {
          material.uniforms.u_time.value = elapsedTime;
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
    const camera = cameraRef.current;
    const mount = mountRef.current;

    if (!scene || !objectGroup || !renderer || !camera || !mount) return;

    // Update global settings
    renderer.setClearColor(config.global.backgroundColor, 1);
    const ambientLight = scene.getObjectByProperty("type", "AmbientLight") as THREE.AmbientLight;
    if (ambientLight) {
        ambientLight.intensity = config.global.ambientLightIntensity;
    }
    
    const geometry = new THREE.IcosahedronGeometry(0.7, 3);
    
    const enabledLevels = config.levels.filter((l) => l.enabled);
    const clusterCount = enabledLevels.length;
    const angleStep = (2 * Math.PI) / (clusterCount || 1);
    const mainRadius = config.global.clusterSeparation;

    // Calculate maximum extent of the world to adjust camera
    let maxExtent = 0;
    if (enabledLevels.length > 0) {
      const maxClusterRadius = Math.max(...enabledLevels.map(l => l.clusterRadius));
      maxExtent = mainRadius + maxClusterRadius;
    }
    const frustumSize = Math.max(20, maxExtent * 2.5); // Ensure a minimum size and add padding
    const aspect = mount.clientWidth / mount.clientHeight;
    camera.left = frustumSize * aspect / -2;
    camera.right = frustumSize * aspect / 2;
    camera.top = frustumSize / 2;
    camera.bottom = frustumSize / -2;
    camera.updateProjectionMatrix();


    shaderMaterialsRef.current = [];

    enabledLevels.forEach((level, index) => {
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
            roughness: 0,
            transmission: 1.0,
            ior: 1.52,
            thickness: 0.5,
            side: THREE.FrontSide,
          });
          
          const plasmaMaterial = new THREE.ShaderMaterial({
            uniforms: {
              u_time: { value: 0 },
              u_color: { value: new THREE.Color(level.objectConfig.type === 'circle' ? level.objectConfig.color : '#FFFFFF') },
              u_rand: { value: Math.random() * 100.0 }
            },
            vertexShader: plasmaVertexShader,
            fragmentShader: plasmaFragmentShader,
            blending: THREE.AdditiveBlending,
            side: THREE.BackSide,
            transparent: true,
          });

          const outerShell = new THREE.Mesh(geometry, glassMaterial);
          const innerCore = new THREE.Mesh(geometry, plasmaMaterial);
          innerCore.scale.set(0.9, 0.9, 0.9);
          
          const ballGroup = new THREE.Group();
          ballGroup.add(outerShell);
          ballGroup.add(innerCore);
          ballGroup.userData.materials = { glassMaterial, plasmaMaterial };
          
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
        const { glassMaterial, plasmaMaterial } = ballGroup.userData.materials;
        const outerShell = ballGroup.children[0] as THREE.Mesh;
        const innerCore = ballGroup.children[1] as THREE.Mesh;
        
        if (level.objectConfig.type === 'circle') {
          plasmaMaterial.uniforms.u_color.value.set(level.objectConfig.color);
        }

        if (!shaderMaterialsRef.current.includes(plasmaMaterial)) {
            shaderMaterialsRef.current.push(plasmaMaterial);
        }

        const scale = level.objectConfig.type === 'circle' ? level.objectConfig.scale * (0.8 + Math.random() * 0.4) : 1;
        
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

        outerShell.castShadow = true;
        outerShell.receiveShadow = true;
        
        innerCore.castShadow = false;
        innerCore.receiveShadow = false;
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
