
"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { WorldConfig } from "@/lib/world-config";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import TWEEN from "@tweenjs/tween.js";

interface ThreeCanvasProps {
  config: WorldConfig;
}

// Shader for the planet effect
const planetVertexShader = `
    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vViewPosition;

    void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        vViewPosition = -mvPosition.xyz;
        gl_Position = projectionMatrix * mvPosition;
    }
`;

const planetFragmentShader = `
    uniform float u_time;
    uniform float u_rand;
    uniform vec3 u_color;

    varying vec2 vUv;
    varying vec3 vNormal;
    varying vec3 vViewPosition;

    // 2D Random function
    float random(vec2 st) {
        return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
    }

    // 2D Noise function
    float noise(vec2 st) {
        vec2 i = floor(st);
        vec2 f = fract(st);

        float a = random(i);
        float b = random(i + vec2(1.0, 0.0));
        float c = random(i + vec2(0.0, 1.0));
        float d = random(i + vec2(1.0, 1.0));

        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.y * u.x;
    }

    // Fractal Brownian Motion
    float fbm(vec2 st) {
        float value = 0.0;
        float amplitude = 0.5;
        float frequency = 0.0;
        for (int i = 0; i < 6; i++) {
            value += amplitude * noise(st);
            st *= 2.0;
            amplitude *= 0.5;
        }
        return value;
    }

    void main() {
        vec3 norm = normalize(vNormal);
        vec2 uv = vUv;
        
        float time = u_time * 0.1 + u_rand * 10.0;

        // Base texture
        vec2 uv1 = uv * 3.0;
        float baseNoise = fbm(uv1 + vec2(time * 0.1, 0.0));
        
        vec3 landColor = u_color * 0.7;
        vec3 waterColor = u_color * 0.3;

        float threshold = 0.5;
        vec3 surfaceColor = mix(waterColor, landColor, smoothstep(threshold - 0.05, threshold + 0.05, baseNoise));

        // Clouds
        vec2 uv2 = uv * 4.0;
        float cloudNoise = fbm(uv2 + vec2(time * 0.3, time * 0.2));
        float cloudCover = smoothstep(0.4, 0.7, cloudNoise);
        vec3 cloudColor = vec3(1.0, 1.0, 1.0);
        
        vec3 finalColor = mix(surfaceColor, cloudColor, cloudCover * 0.5);

        // Atmosphere (Fresnel effect)
        float fresnel = dot(normalize(vViewPosition), norm);
        fresnel = pow(1.0 - fresnel, 2.0);
        vec3 atmosphereColor = u_color * 1.5;
        finalColor += atmosphereColor * fresnel * 0.4;
        
        gl_FragColor = vec4(finalColor, 1.0);
    }
`;

const gridVertexShader = `
    void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
`;

const gridFragmentShader = `
    uniform float u_time;
    uniform vec3 u_color1;
    uniform vec3 u_color2;
    uniform bool u_animated;

    void main() {
        vec3 color;
        if (u_animated) {
            float mixFactor = 0.5 * (1.0 + sin(u_time * 2.0));
            color = mix(u_color1, u_color2, mixFactor);
        } else {
            color = u_color1;
        }
        gl_FragColor = vec4(color, 1.0);
    }
`;

// Poisson-disc sampling algorithm
function poissonDiscSampler(width: number, height: number, radius: number, separation: number, count: number, k: number) {
    if (separation <= 0) separation = 0.01;
    const n = 2; // 2D
    const cellSize = separation / Math.sqrt(n);
    const gridWidth = Math.ceil(width / cellSize);
    const gridHeight = Math.ceil(height / cellSize);
    const grid = new Array(gridWidth * gridHeight).fill(null);
    const active = [];
    const samples = [];
    const center = new THREE.Vector2(width / 2, height / 2);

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
      addSample(new THREE.Vector2(width / 2, height / 2));
    }

    let safetyNet = 10000;
    while (active.length > 0 && samples.length < count && safetyNet > 0) {
        safetyNet--;
        const randIndex = Math.floor(Math.random() * active.length);
        const pos = active[randIndex];
        let found = false;

        for (let i = 0; i < k; i++) {
            const angle = Math.random() * 2 * Math.PI;
            const r = Math.random() * separation + separation;
            const newPos = new THREE.Vector2(pos.x + r * Math.cos(angle), pos.y + r * Math.sin(angle));

            if (newPos.distanceTo(center) > radius) continue;

            if (newPos.x >= 0 && newPos.x < width && newPos.y >= 0 && newPos.y < height) {
                const gridPos = toGridCoords(newPos);
                let tooClose = false;
                // Check neighbors
                for (let y = -2; y <= 2; y++) {
                    for (let x = -2; x <= 2; x++) {
                        const checkX = gridPos.x + x;
                        const checkY = gridPos.y + y;

                        if ( checkX >= 0 && checkX < gridWidth && checkY >= 0 && checkY < gridHeight ) {
                            const neighbor = grid[checkY * gridWidth + checkX];
                            if (neighbor && neighbor.distanceTo(newPos) < separation) {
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
                    if (samples.length >= count) break;
                }
            }
        }
        if (samples.length >= count) break;

        if (!found) {
            active.splice(randIndex, 1);
        }
    }
    
    // Fallback for when Poisson Disc fails to generate enough points
    let fallbackSafetyNet = count * 50; // Increased attempts
    while (samples.length < count && fallbackSafetyNet > 0) {
        const angle = Math.random() * 2 * Math.PI;
        const r = Math.sqrt(Math.random()) * radius; // More uniform distribution
        const newPos = new THREE.Vector2(center.x + r * Math.cos(angle), center.y + r * Math.sin(angle));
        
        let tooClose = false;
        for (const p of samples) {
            if (p.distanceTo(newPos) < separation) {
                tooClose = true;
                break;
            }
        }
        if (!tooClose) {
            samples.push(newPos);
        }
        fallbackSafetyNet--;
    }

    return samples.slice(0, count);
}


export default function ThreeCanvas({ config }: ThreeCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer>();
  const sceneRef = useRef<THREE.Scene>();
  const cameraRef = useRef<THREE.OrthographicCamera>();
  const controlsRef = useRef<OrbitControls>();
  const objectGroupRef = useRef<THREE.Group>();
  const clockRef = useRef<THREE.Clock>();
  const objectsByLevelRef = useRef<Map<number, THREE.Mesh[]>>(new Map());
  const directionalLightRef = useRef<THREE.DirectionalLight>();
  const gridRef = useRef<THREE.LineSegments>();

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
    directionalLightRef.current = directionalLight;

    const directionalLight2 = new THREE.DirectionalLight(0xffffff, 1.5);
    directionalLight2.position.set(5, 5, -5);
    scene.add(directionalLight2);
    
    const directionalLight3 = new THREE.DirectionalLight(0xffffff, 1.5);
    directionalLight3.position.set(5, 5, 5);
    scene.add(directionalLight3);

    const ambientLight = new THREE.AmbientLight(0xffffff, config.global.ambientLightIntensity);
    scene.add(ambientLight);

    // === Grid Helper ===
    const size = 100;
    const divisions = 100;
    const geometry = new THREE.BufferGeometry();
    const vertices = [];
    for (let i = -size / 2; i <= size / 2; i += size / divisions) {
        vertices.push(i, 0, -size / 2);
        vertices.push(i, 0, size / 2);
        vertices.push(-size / 2, 0, i);
        vertices.push(size / 2, 0, i);
    }
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    const material = new THREE.ShaderMaterial({
        vertexShader: gridVertexShader,
        fragmentShader: gridFragmentShader,
        uniforms: {
            u_time: { value: 0 },
            u_color1: { value: new THREE.Color(config.global.grid.color1) },
            u_color2: { value: new THREE.Color(config.global.grid.color2) },
            u_animated: { value: config.global.grid.animated },
        },
    });
    const grid = new THREE.LineSegments(geometry, material);
    grid.layers.set(1);
    scene.add(grid);
    gridRef.current = grid;

    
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
      controls.update();

      const elapsedTime = clockRef.current?.getElapsedTime() || 0;
      
      if (rendererRef.current) {
        if (config.global.backgroundAnimated) {
          const color1 = new THREE.Color(config.global.backgroundColor);
          const color2 = new THREE.Color(config.global.backgroundColor2);
          const mixFactor = 0.5 * (1.0 + Math.sin(elapsedTime * 0.5));
          const mixedColor = color1.clone().lerp(color2, mixFactor);
          rendererRef.current.setClearColor(mixedColor);
        } else {
          rendererRef.current.setClearColor(new THREE.Color(config.global.backgroundColor));
        }
      }
      
      if (gridRef.current) {
          const gridMaterial = gridRef.current.material as THREE.ShaderMaterial;
          gridMaterial.uniforms.u_time.value = elapsedTime;
      }
        
      objectGroupRef.current?.children.forEach(obj => {
          const mesh = obj as THREE.Mesh;
          const rotationSpeed = mesh.userData.rotationSpeed || 0;
          mesh.rotation.y += rotationSpeed;

          // Shader time update
          if (mesh.material instanceof THREE.ShaderMaterial) {
            const material = mesh.material as THREE.ShaderMaterial;
            if (material.uniforms && material.uniforms.u_time) {
                material.uniforms.u_time.value = elapsedTime;
            }
          }

          // Shaking logic
          if (mesh.userData.shakeIntensity > 0 && mesh.userData.basePosition) {
            const rand = mesh.userData.rand || 0;
            const shakeSpeed = 5;
            const diameter = mesh.scale.x * 2;
            const minDisplacement = (diameter * 0.09) * mesh.userData.shakeIntensity;
            const maxDisplacement = (diameter * 0.10) * mesh.userData.shakeIntensity;
            const displacement = minDisplacement + (maxDisplacement - minDisplacement) * 0.5 * (1 + Math.sin(elapsedTime * shakeSpeed * (1 + rand * 0.2)));

            const shakeX = Math.cos(elapsedTime * shakeSpeed * (1.0 + rand)) * displacement;
            const shakeY = Math.sin(elapsedTime * shakeSpeed * (1.1 + rand)) * displacement;
            const shakeZ = Math.cos(elapsedTime * shakeSpeed * (1.2 + rand)) * displacement;

            mesh.position.copy(mesh.userData.basePosition).add(new THREE.Vector3(shakeX, shakeY, shakeZ));
          }
      });
      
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
    const grid = gridRef.current;

    if (!scene || !objectGroup || !renderer || !camera || !mount || !grid) return;

    // Update global settings
    const ambientLight = scene.getObjectByProperty("type", "AmbientLight") as THREE.AmbientLight;
    if (ambientLight) {
        ambientLight.intensity = config.global.ambientLightIntensity;
    }
    
    // Update grid
    grid.visible = config.global.grid.enabled;
    const gridMaterial = grid.material as THREE.ShaderMaterial;
    gridMaterial.uniforms.u_color1.value.set(config.global.grid.color1);
    gridMaterial.uniforms.u_color2.value.set(config.global.grid.color2);
    gridMaterial.uniforms.u_animated.value = config.global.grid.animated;
    
    const geometry = new THREE.SphereGeometry(1, 64, 32);
    
    const enabledLevels = config.levels.filter((l) => l.enabled);
    const clusterCount = enabledLevels.length;
    const angleStep = (2 * Math.PI) / (clusterCount || 1);
    const mainRadius = config.global.clusterSeparation;

    let maxExtent = 0;
    if (enabledLevels.length > 0) {
      maxExtent = Math.max(...enabledLevels.map((l, i) => {
        const angle = i * angleStep;
        const clusterX = mainRadius * Math.cos(angle);
        const clusterZ = mainRadius * Math.sin(angle);
        return Math.sqrt(clusterX * clusterX + clusterZ * clusterZ) + l.clusterRadius;
      }));
    } else {
      maxExtent = 10;
    }
    const frustumSize = Math.max(20, maxExtent * 2.2);
    const aspect = mount.clientWidth / mount.clientHeight;
    camera.left = frustumSize * aspect / -2;
    camera.right = frustumSize * aspect / 2;
    camera.top = frustumSize / 2;
    camera.bottom = frustumSize / -2;
    camera.updateProjectionMatrix();

    enabledLevels.forEach((level, index) => {
      if (!objectsByLevelRef.current.has(level.id)) {
        objectsByLevelRef.current.set(level.id, []);
      }

      const clusterX = clusterCount > 1 ? mainRadius * Math.cos(index * angleStep) : 0;
      const clusterZ = clusterCount > 1 ? mainRadius * Math.sin(index * angleStep) : 0;
      
      let points: THREE.Vector2[] = [];
      const objectCount = level.objectCount;

      if (level.separationMode === 'linear') {
          const radius = level.clusterRadius;
          const numPerSide = Math.ceil(Math.sqrt(objectCount));
          const step = numPerSide > 1 ? (radius * 2) / (numPerSide - 1) : 0;
          
          let count = 0;
          for (let i = 0; i < numPerSide; i++) {
              for (let j = 0; j < numPerSide; j++) {
                  if (count >= objectCount) break;
                  const x = i * step - radius;
                  const y = j * step - radius;
                   if (x * x + y * y <= radius * radius) {
                      points.push(new THREE.Vector2(x, y));
                      count++;
                  }
              }
              if (count >= objectCount) break;
          }
          // If not enough points due to circular clipping, add more
          let fallbackSafetyNet = objectCount * 2;
          while(points.length < objectCount && fallbackSafetyNet > 0) {
            const angle = Math.random() * 2 * Math.PI;
            const r = Math.sqrt(Math.random()) * radius; // Uniform distribution
            points.push(new THREE.Vector2(r * Math.cos(angle), r * Math.sin(angle)));
            fallbackSafetyNet--;
          }
          points = points.slice(0, objectCount);


      } else { // 'random'
          const size = level.clusterRadius * 2;
          points = poissonDiscSampler(size, size, level.clusterRadius, level.objectSeparation, objectCount, 30);
      }


      const targetPositions: THREE.Vector3[] = [];
      for (const point of points) {
          if (targetPositions.length >= objectCount) break;
          
          let localX, localZ;
          if (level.separationMode === 'linear') {
              localX = point.x;
              localZ = point.y;
          } else { // random
              localX = point.x - level.clusterRadius;
              localZ = point.y - level.clusterRadius;
          }
          
          // This check is now mostly for the linear mode, as poisson enforces it.
          if (Math.sqrt(localX * localX + localZ * localZ) <= level.clusterRadius) {
              const targetPos = new THREE.Vector3(
                  clusterX + localX,
                  (Math.random() - 0.5) * 2 * level.verticalScatter,
                  clusterZ + localZ
              );
              targetPositions.push(targetPos);
          }
      }
      
      const existingObjects = objectsByLevelRef.current.get(level.id)!;
      const newObjectCount = targetPositions.length;
      const oldObjectCount = existingObjects.length;

      // Add or remove objects to match the new count
      if (newObjectCount > oldObjectCount) {
        for (let i = oldObjectCount; i < newObjectCount; i++) {
          const rand = Math.random();

          const mesh = new THREE.Mesh(geometry); // Material will be set later
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          
          const lastObj = existingObjects[existingObjects.length - 1];
          const startPos = lastObj ? lastObj.position : new THREE.Vector3(clusterX, 0, clusterZ);
          mesh.position.copy(startPos);
          mesh.userData.basePosition = startPos.clone();
          mesh.userData.rotationSpeed = (Math.random() - 0.5) * 0.002;
          mesh.userData.rand = rand;
          mesh.userData.objectType = null;

          objectGroup.add(mesh);
          existingObjects.push(mesh);
        }
      } else if (newObjectCount < oldObjectCount) {
        const objectsToRemove = existingObjects.splice(newObjectCount);
        objectsToRemove.forEach(obj => {
          new TWEEN.Tween(obj.scale)
            .to({ x: 0.001, y: 0.001, z: 0.001 }, 500)
            .easing(TWEEN.Easing.Back.In)
            .onComplete(() => {
                objectGroup.remove(obj);
                if(Array.isArray(obj.material)) {
                    obj.material.forEach(m => m.dispose());
                } else {
                    obj.material.dispose();
                }
            })
            .start();
        });
      }
      
      // Update materials and animate positions
      existingObjects.forEach((mesh, i) => {
        const objectType = level.objectConfig.type;
        
        // Recreate material only if object type changes
        if (mesh.userData.objectType !== objectType) {
            if (Array.isArray(mesh.material)) {
                mesh.material.forEach(m => m.dispose());
            } else if (mesh.material) {
                mesh.material.dispose();
            }

            if (objectType === 'planet') {
                mesh.material = new THREE.ShaderMaterial({
                    vertexShader: planetVertexShader,
                    fragmentShader: planetFragmentShader,
                    uniforms: {
                        u_time: { value: 0 },
                        u_rand: { value: mesh.userData.rand },
                        u_color: { value: new THREE.Color() },
                    },
                });
            } else { // 'glass'
                mesh.material = new THREE.MeshPhysicalMaterial({
                    metalness: 0,
                    roughness: 0.05,
                    transmission: 0.9,
                    ior: 1.5,
                    thickness: 0.5,
                    specularIntensity: 1,
                    transparent: true,
                });
            }
            mesh.userData.objectType = objectType;
        }

        const material = mesh.material as any; // Can be ShaderMaterial or MeshPhysicalMaterial

        if (level.objectConfig.type === 'planet' && 'color' in level.objectConfig) {
            material.uniforms.u_color.value.set(level.objectConfig.color);
        } else if (level.objectConfig.type === 'glass' && 'color' in level.objectConfig) {
            material.color.set(level.objectConfig.color);
        }

        mesh.userData.shakeIntensity = level.shakeIntensity;
        
        const scale = level.objectConfig.scale * (0.8 + Math.random() * 0.4);
        
        if (targetPositions[i]) {
            const newBasePosition = targetPositions[i];
            mesh.userData.basePosition.copy(newBasePosition);

            if (level.shakeIntensity === 0) {
              new TWEEN.Tween(mesh.position)
                .to(newBasePosition, 1000)
                .easing(TWEEN.Easing.Quadratic.Out)
                .start();
            }
        }
          
        new TWEEN.Tween(mesh.scale)
          .to({ x: scale, y: scale, z: scale }, 1000)
          .easing(TWEEN.Easing.Quadratic.Out)
          .start();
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
                    .onComplete(() => {
                        objectGroup.remove(obj);
                        if(Array.isArray(obj.material)) {
                            obj.material.forEach(m => m.dispose());
                        } else {
                            obj.material.dispose();
                        }
                    })
                    .start();
            });
            objectsByLevelRef.current.set(levelId, []);
        }
    }

  }, [config]);

  return <div ref={mountRef} className="w-full h-full flex-1" role="tabpanel" />;
}

    
