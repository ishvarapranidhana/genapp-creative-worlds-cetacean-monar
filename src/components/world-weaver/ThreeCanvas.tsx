
"use client";

import { useEffect, useRef, forwardRef, useImperativeHandle } from "react";
import * as THREE from "three";
import { WorldConfig } from "@/lib/world-config";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import TWEEN from "@tweenjs/tween.js";

interface ThreeCanvasProps {
  config: WorldConfig;
}

export interface ThreeCanvasHandle {
  capture: () => void;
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


const ThreeCanvas = forwardRef<ThreeCanvasHandle, ThreeCanvasProps>(({ config }, ref) => {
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
  const lastConfigRef = useRef<WorldConfig>();

  useImperativeHandle(ref, () => ({
    capture() {
      const renderer = rendererRef.current;
      if (!renderer) return;
      
      const dataURL = renderer.domElement.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = 'world-weaver-capture.png';
      link.href = dataURL;
      link.click();
    }
  }));

  // Effect for initial setup, runs only once
  useEffect(() => {
    if (!mountRef.current) return;
    const currentMount = mountRef.current;
    
    clockRef.current = new THREE.Clock();
    
    // === Scene and Renderer ===
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.autoClear = true;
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
      -1000,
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
      
      const renderer = rendererRef.current;
      if (!renderer || !camera) return;

      if (config.global.backgroundAnimated) {
        const color1 = new THREE.Color(config.global.backgroundColor);
        const color2 = new THREE.Color(config.global.backgroundColor2);
        const mixFactor = 0.5 * (1.0 + Math.sin(elapsedTime * 0.5));
        const mixedColor = color1.clone().lerp(color2, mixFactor);
        renderer.setClearColor(mixedColor);
      } else {
        renderer.setClearColor(new THREE.Color(config.global.backgroundColor));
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
    
    const lastConfig = lastConfigRef.current;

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

    const hasLayoutChanged = (level, lastLevel) => {
        if (!lastLevel) return true;
        return level.objectCount !== lastLevel.objectCount ||
               level.clusterRadius !== lastLevel.clusterRadius ||
               level.objectSeparation !== lastLevel.objectSeparation ||
               level.verticalScatter !== lastLevel.verticalScatter ||
               level.separationMode !== lastLevel.separationMode;
    };

    enabledLevels.forEach((level, index) => {
      if (!objectsByLevelRef.current.has(level.id)) {
        objectsByLevelRef.current.set(level.id, []);
      }
      const existingObjects = objectsByLevelRef.current.get(level.id)!;
      const lastLevel = lastConfig?.levels.find(l => l.id === level.id);

      // Only recalculate positions if layout-related properties have changed
      if (hasLayoutChanged(level, lastLevel) || existingObjects.length !== level.objectCount) {
        const clusterX = clusterCount > 1 ? mainRadius * Math.cos(index * angleStep) : 0;
        const clusterZ = clusterCount > 1 ? mainRadius * Math.sin(index * angleStep) : 0;

        let effectiveRadius;
        const maxObjectScale = level.objectConfig.scale * 1.2;

        if (level.separationMode === 'linear') {
            const count = Math.ceil(Math.sqrt(level.objectCount));
            const size = (count - 1) * level.objectSeparation;
            const gridRadius = size / 2;
            effectiveRadius = Math.max(level.clusterRadius, gridRadius) + maxObjectScale;
        } else { // random
            const areaPerObject = Math.PI * Math.pow(level.objectSeparation, 2);
            const totalArea = level.objectCount * areaPerObject / 0.5; // Assume ~50% packing density
            const randomRadius = Math.sqrt(totalArea / Math.PI);
            effectiveRadius = Math.max(level.clusterRadius, randomRadius) + maxObjectScale;
        }

        const targetPositions: THREE.Vector3[] = [];

        if (level.separationMode === 'linear') {
          const count = Math.ceil(Math.sqrt(level.objectCount));
          const step = level.objectSeparation;
          const size = (count - 1) * step;
          
          for (let i = 0; i < count; i++) {
            for (let j = 0; j < count; j++) {
              if (targetPositions.length >= level.objectCount) break;
              const x = clusterX - size / 2 + i * step;
              const z = clusterZ - size / 2 + j * step;

              const distFromCenter = Math.sqrt(Math.pow(x - clusterX, 2) + Math.pow(z - clusterZ, 2));
              if (distFromCenter <= effectiveRadius) {
                const y = (Math.random() - 0.5) * 2 * level.verticalScatter;
                targetPositions.push(new THREE.Vector3(x, y, z));
              }
            }
            if (targetPositions.length >= level.objectCount) break;
          }
        }
        
        while (targetPositions.length < level.objectCount) {
          const angle = Math.random() * 2 * Math.PI;
          const radius = Math.sqrt(Math.random()) * effectiveRadius;

          const targetPos = new THREE.Vector3(
              clusterX + radius * Math.cos(angle),
              (Math.random() - 0.5) * 2 * level.verticalScatter,
              clusterZ + radius * Math.sin(angle)
          );
          targetPositions.push(targetPos);
        }
        
        const newObjectCount = targetPositions.length;
        const oldObjectCount = existingObjects.length;

        if (newObjectCount > oldObjectCount) {
          for (let i = oldObjectCount; i < newObjectCount; i++) {
            const rand = Math.random();

            const mesh = new THREE.Mesh(geometry);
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
        
        existingObjects.forEach((mesh, i) => {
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
        });
      }
      
      existingObjects.forEach((mesh) => {
        const objectType = level.objectConfig.type;
        const lastLevel = lastConfig?.levels.find(l => l.id === level.id);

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
                    transmission: 0.63,
                    ior: 1.5,
                    thickness: 0.5,
                    specularIntensity: 1,
                    transparent: true,
                });
            }
            mesh.userData.objectType = objectType;
        }

        const material = mesh.material as any;
        const lastObjectConfig = lastLevel?.objectConfig;

        if (level.objectConfig.type === 'planet' && 'color' in level.objectConfig) {
            const colorChanged = !lastObjectConfig || !('color' in lastObjectConfig) || lastObjectConfig.color !== level.objectConfig.color;
            if (colorChanged) {
                material.uniforms.u_color.value.set(level.objectConfig.color);
            }
        } else if (level.objectConfig.type === 'glass' && 'color' in level.objectConfig) {
            const colorChanged = !lastObjectConfig || !('color' in lastObjectConfig) || lastObjectConfig.color !== level.objectConfig.color;
            if (colorChanged) {
                material.color.set(level.objectConfig.color);
            }
        }

        const shakeChanged = !lastLevel || lastLevel.shakeIntensity !== level.shakeIntensity;
        if (shakeChanged) {
            mesh.userData.shakeIntensity = level.shakeIntensity;
        }
        
        const scaleChanged = !lastObjectConfig || lastObjectConfig.scale !== level.objectConfig.scale;
        if (scaleChanged) {
            const scale = level.objectConfig.scale * (0.8 + Math.random() * 0.4);
            new TWEEN.Tween(mesh.scale)
                .to({ x: scale, y: scale, z: scale }, 1000)
                .easing(TWEEN.Easing.Quadratic.Out)
                .start();
        }
      });
    });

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
    
    // Update camera frustum after positions might have changed
    let maxExtent = 0;
    if (enabledLevels.length > 0) {
        maxExtent = Math.max(...enabledLevels.map((l, i) => {
            const angle = i * angleStep;
            const clusterX = mainRadius * Math.cos(angle);
            const clusterZ = mainRadius * Math.sin(angle);
            
            let effectiveRadius;
            const maxObjectScale = l.objectConfig.scale * 1.2;

            if (l.separationMode === 'linear') {
                const count = Math.ceil(Math.sqrt(l.objectCount));
                const size = (count - 1) * l.objectSeparation;
                const gridRadius = size / 2;
                effectiveRadius = Math.max(l.clusterRadius, gridRadius) + maxObjectScale;
            } else { // random
                const areaPerObject = Math.PI * Math.pow(l.objectSeparation, 2);
                const totalArea = l.objectCount * areaPerObject / 0.5; // Assume ~50% packing density
                const randomRadius = Math.sqrt(totalArea / Math.PI);
                effectiveRadius = Math.max(l.clusterRadius, randomRadius) + maxObjectScale;
            }
            
            const horizontalExtent = Math.sqrt(clusterX * clusterX + clusterZ * clusterZ) + effectiveRadius;
            const verticalExtent = l.verticalScatter + maxObjectScale;
            return Math.max(horizontalExtent, verticalExtent);
        }));
    } else {
        maxExtent = 10;
    }
    
    const frustumSize = Math.max(20, maxExtent * 2.0);
    const aspect = mount.clientWidth / mount.clientHeight;
    camera.left = frustumSize * aspect / -2;
    camera.right = frustumSize * aspect / 2;
    camera.top = frustumSize / 2;
    camera.bottom = frustumSize / -2;
    camera.updateProjectionMatrix();

    lastConfigRef.current = JSON.parse(JSON.stringify(config));

  }, [config]);

  return <div ref={mountRef} className="w-full h-full" role="tabpanel" />;
});
ThreeCanvas.displayName = 'ThreeCanvas';
export default ThreeCanvas;
