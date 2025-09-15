
"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { WorldConfig } from "@/lib/world-config";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import TWEEN from "@tweenjs/tween.js";

interface ThreeCanvasProps {
  config: WorldConfig;
}

const planetVertexShader = `
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec2 vUv;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vPosition = vec3(modelViewMatrix * vec4(position, 1.0));
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const planetFragmentShader = `
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec2 vUv;
  uniform float u_time;
  uniform float u_rand;
  uniform vec3 u_light_direction;
  uniform vec3 u_color;

  // 3D simplex noise
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v) {
    const vec2 C = vec2(1.0/6.0, 1.0/3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
              i.z + vec4(0.0, i1.z, i2.z, 1.0))
            + i.y + vec4(0.0, i1.y, i2.y, 1.0))
            + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0)*2.0 + 1.0;
    vec4 s1 = floor(b1)*2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
    p0 *= norm.x;
    p1 *= norm.y;
    p2 *= norm.z;
    p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
  }

  float fbm(vec3 p) {
    float value = 0.0;
    float amplitude = 0.5;
    float frequency = 0.0;
    for (int i = 0; i < 6; i++) {
      value += amplitude * snoise(p);
      p *= 2.0;
      amplitude *= 0.5;
    }
    return value;
  }

  void main() {
    vec3 pos = normalize(vNormal) * 2.0;
    
    // Planet surface
    float land = fbm(pos + u_rand);
    vec3 landColor = u_color * 0.5 * (1.0 + u_rand);
    vec3 waterColor = u_color * (1.0 + u_rand);
    vec3 planetColor = mix(waterColor, landColor, smoothstep(0.45, 0.5, land));
    
    // Clouds
    float clouds = fbm(pos * 2.5 + u_time * 0.1 + u_rand);
    vec3 cloudColor = vec3(0.9, 0.9, 0.9);
    planetColor = mix(planetColor, cloudColor, smoothstep(0.6, 0.7, clouds));

    // Lighting
    float diffuse = max(0.0, dot(vNormal, u_light_direction));
    vec3 finalColor = planetColor * (0.2 + diffuse * 0.8);
    
    // Atmospheric glow (Fresnel effect)
    float fresnel = 1.0 - dot(vNormal, vec3(0.0, 0.0, 1.0));
    fresnel = pow(fresnel, 2.0);
    vec3 glowColor = u_color * 0.7;
    finalColor += fresnel * glowColor * 0.4;
    
    gl_FragColor = vec4(finalColor, 1.0);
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
  const objectsByLevelRef = useRef<Map<number, THREE.Mesh[]>>(new Map());
  const directionalLightRef = useRef<THREE.DirectionalLight>();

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

      if (clockRef.current && objectGroupRef.current) {
        const elapsedTime = clockRef.current.getElapsedTime();
        shaderMaterialsRef.current.forEach(material => {
          material.uniforms.u_time.value = elapsedTime;
        });

        objectGroupRef.current.children.forEach(obj => {
          const mesh = obj as THREE.Mesh;
          const rotationSpeed = mesh.userData.rotationSpeed || 0;
          mesh.rotation.y += rotationSpeed;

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
    const light = directionalLightRef.current;

    if (!scene || !objectGroup || !renderer || !camera || !mount || !light) return;

    // Update global settings
    renderer.setClearColor(config.global.backgroundColor, 1);
    const ambientLight = scene.getObjectByProperty("type", "AmbientLight") as THREE.AmbientLight;
    if (ambientLight) {
        ambientLight.intensity = config.global.ambientLightIntensity;
    }
    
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
    const frustumSize = Math.max(20, maxExtent * 2.5);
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
          const rand = Math.random() * 10.0;
          const planetMaterial = new THREE.ShaderMaterial({
            uniforms: {
              u_time: { value: 0 },
              u_rand: { value: rand },
              u_light_direction: { value: light.position.clone().normalize() },
              u_color: { value: new THREE.Color(0xffffff) },
            },
            vertexShader: planetVertexShader,
            fragmentShader: planetFragmentShader,
          });

          const planetMesh = new THREE.Mesh(geometry, planetMaterial);
          planetMesh.castShadow = true;
          planetMesh.receiveShadow = true;
          
          const lastObj = existingObjects[existingObjects.length - 1];
          const startPos = lastObj ? lastObj.position : new THREE.Vector3(clusterX, 0, clusterZ);
          planetMesh.position.copy(startPos);
          planetMesh.userData.basePosition = startPos.clone();
          planetMesh.userData.rotationSpeed = (Math.random() - 0.5) * 0.002;
          planetMesh.userData.rand = rand;


          objectGroup.add(planetMesh);
          existingObjects.push(planetMesh);
        }
      } else if (newObjectCount < oldObjectCount) {
        const objectsToRemove = existingObjects.splice(newObjectCount);
        objectsToRemove.forEach(obj => {
          new TWEEN.Tween(obj.scale)
            .to({ x: 0.001, y: 0.001, z: 0.001 }, 500)
            .easing(TWEEN.Easing.Back.In)
            .onComplete(() => {
                objectGroup.remove(obj);
                (obj.material as THREE.ShaderMaterial).dispose();
            })
            .start();
        });
      }
      
      // Update materials and animate positions
      existingObjects.forEach((planetMesh, i) => {
        const material = planetMesh.material as THREE.ShaderMaterial;

        if (level.objectConfig.type === 'circle') {
          material.uniforms.u_color.value.set(level.objectConfig.color);
        }

        planetMesh.userData.shakeIntensity = level.shakeIntensity;

        if (!shaderMaterialsRef.current.includes(material)) {
            shaderMaterialsRef.current.push(material);
        }

        const scale = level.objectConfig.scale * (0.8 + Math.random() * 0.4);
        
        if (targetPositions[i]) {
            const newBasePosition = targetPositions[i];
            planetMesh.userData.basePosition.copy(newBasePosition);

            // If not shaking, tween to the new position. If shaking, the animate loop will handle it.
            if (level.shakeIntensity === 0) {
              new TWEEN.Tween(planetMesh.position)
                .to(newBasePosition, 1000)
                .easing(TWEEN.Easing.Quadratic.Out)
                .start();
            }
        }
          
        new TWEEN.Tween(planetMesh.scale)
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
                        (obj.material as THREE.ShaderMaterial).dispose();
                    })
                    .start();
            });
            objectsByLevelRef.current.set(levelId, []);
        }
    }

  }, [config]);

  return <div ref={mountRef} className="w-full h-full flex-1" role="tabpanel" />;
}
