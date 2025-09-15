
"use client";

import { useEffect, useRef, forwardRef, useImperativeHandle } from "react";
import * as THREE from "three";
import { WorldConfig, ObjectShape } from "@/lib/world-config";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import TWEEN from "@tweenjs/tween.js";
import { Reflector } from "@/lib/three/Reflector.js";

interface ThreeCanvasProps {
  config: WorldConfig;
}

export interface ThreeCanvasHandle {
  capture: () => void;
}

const ThreeCanvas = forwardRef<ThreeCanvasHandle, ThreeCanvasProps>(({ config }, ref) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer>();
  const sceneRef = useRef<THREE.Scene>();
  const cameraRef = useRef<THREE.OrthographicCamera>();
  const controlsRef = useRef<OrbitControls>();
  const objectGroupRef = useRef<THREE.Group>();
  const clockRef = useRef<THREE.Clock>(new THREE.Clock());
  const objectsByLevelRef = useRef<Map<number, THREE.Mesh[]>>(new Map());
  const directionalLightRef = useRef<THREE.DirectionalLight>();
  const axesRef = useRef<THREE.AxesHelper>();
  const cameraHelperRef = useRef<THREE.CameraHelper>();
  const lastConfigRef = useRef<WorldConfig>();
  const animationFrameIdRef = useRef<number>();
  
  const floorRef = useRef<Reflector>();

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
    
    // === Scene and Renderer ===
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(currentMount.clientWidth, currentMount.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    currentMount.appendChild(renderer.domElement);
    rendererRef.current = renderer;
    
    scene.background = new THREE.Color(config.global.backgroundColor);

    // === Camera ===
    const frustumSize = config.global.cameraFrustum;
    const aspect = currentMount.clientWidth / currentMount.clientHeight;
    const camera = new THREE.OrthographicCamera(
      frustumSize * aspect / -2,
      frustumSize * aspect / 2,
      frustumSize / 2,
      frustumSize / -2,
      config.global.cameraNear,
      config.global.cameraFar
    );
    camera.position.set(50, 50, 50);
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
    
    // === Floor ===
    const floorGeometry = new THREE.PlaneGeometry(300, 300);
    const floorTexture = new THREE.TextureLoader().load(
      'https://upload.wikimedia.org/wikipedia/commons/2/2c/Chapada_Diamantina_Panorama.jpg',
      (texture) => {
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.repeat.set(10, 10);
      }
    );

    const floor = new Reflector(floorGeometry, {
        clipBias: 0.003,
        textureWidth: window.innerWidth * window.devicePixelRatio,
        textureHeight: window.innerHeight * window.devicePixelRatio,
        color: 0x889999,
    });

    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -12;
    scene.add(floor);
    floorRef.current = floor;

    // --- Shader modification to add texture ---
    // Store original onBeforeRender
    const originalOnBeforeRender = floor.onBeforeRender.bind(floor);
    
    // Create a flag to ensure we only modify the shader once
    let shaderModified = false;

    floor.onBeforeRender = (renderer, scene, camera) => {
        // Call the original reflector logic first. This is crucial.
        originalOnBeforeRender(renderer, scene, camera);
        
        // @ts-ignore
        const material = floor.material as THREE.ShaderMaterial;
        if (material.uniforms && !shaderModified) {
            material.uniforms['tDiffuse2'] = { value: floorTexture };
            material.fragmentShader = `
                uniform vec3 color;
                uniform sampler2D tDiffuse;
                uniform sampler2D tDiffuse2; // Our texture
                varying vec4 vUv;
                float blendOverlay( float base, float blend ) {
                    return( base < 0.5 ? ( 2.0 * base * blend ) : ( 1.0 - 2.0 * ( 1.0 - base ) * ( 1.0 - blend ) ) );
                }
                vec3 blendOverlay( vec3 base, vec3 blend ) {
                    return vec3( blendOverlay( base.r, blend.r ), blendOverlay( base.g, blend.g ), blendOverlay( base.b, blend.b ) );
                }
                void main() {
                    vec4 base = texture2DProj( tDiffuse, vUv );
                    vec4 blend = texture2D(tDiffuse2, vUv.xy/vUv.w * 0.5 + 0.25);
                    
                    // Blend the reflection with the texture
                    vec3 blended = blendOverlay(base.rgb, blend.rgb);

                    gl_FragColor = vec4( blended, 1.0 );
                }
            `;
            shaderModified = true; // Set flag to true
        }
    };
    
    // === Axes Helper ===
    const axesHelper = new THREE.AxesHelper( 5 );
    axesHelper.position.y = 0.01;
    scene.add( axesHelper );
    axesRef.current = axesHelper;
    
    const cameraHelper = new THREE.CameraHelper(camera);
    cameraHelper.visible = false;
    scene.add(cameraHelper);
    cameraHelperRef.current = cameraHelper;
    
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
            const frustumSize = cameraRef.current.top * 2;
            
            cameraRef.current.left = frustumSize * aspect / -2;
            cameraRef.current.right = frustumSize * aspect / 2;
            cameraRef.current.updateProjectionMatrix();

            if (floorRef.current) {
                floorRef.current.getRenderTarget().setSize(width * window.devicePixelRatio, height * window.devicePixelRatio);
            }
        }
    };
    window.addEventListener("resize", handleResize);

    // === Cleanup ===
    return () => {
      window.removeEventListener("resize", handleResize);
      if (animationFrameIdRef.current) {
        cancelAnimationFrame(animationFrameIdRef.current);
      }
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

  // Effect to handle animation loop
  useEffect(() => {
    const animate = (time: number) => {
      animationFrameIdRef.current = requestAnimationFrame(animate);
      const renderer = rendererRef.current;
      const scene = sceneRef.current;
      const camera = cameraRef.current;
      const controls = controlsRef.current;

      if (!renderer || !scene || !camera || !controls) return;

      TWEEN.update(time);
      controls.update();

      const elapsedTime = clockRef.current.getElapsedTime();
      
      const bgColor1 = new THREE.Color(config.global.backgroundColor);
      const bgColor2 = new THREE.Color(config.global.backgroundColor2);
      
      if (scene.background) {
        if (config.global.backgroundAnimated) {
          const t = (1 + Math.sin(elapsedTime * 0.5)) / 2;
          const bgColor = bgColor1.clone().lerp(bgColor2, t);
           if (scene.background instanceof THREE.Color) {
              scene.background.copy(bgColor);
          } else {
              scene.background = bgColor;
          }
        } else {
          if (scene.background instanceof THREE.Color) {
              scene.background.copy(bgColor1);
          } else {
              scene.background = bgColor1;
          }
        }
      }
      
      objectGroupRef.current?.children.forEach(obj => {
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
      
      renderer.render(scene, camera);
    };

    if (animationFrameIdRef.current) {
      cancelAnimationFrame(animationFrameIdRef.current);
    }
    animate(0);

  }, [config]); // Re-run effect if config changes to update background color logic
  
  // Effect for updating scene based on config changes
  useEffect(() => {
    const scene = sceneRef.current;
    const objectGroup = objectGroupRef.current;
    const renderer = rendererRef.current;
    const camera = cameraRef.current;
    const mount = mountRef.current;
    const cameraHelper = cameraHelperRef.current;

    if (!scene || !objectGroup || !renderer || !camera || !mount || !cameraHelper) return;
    
    // Update global settings
    const ambientLight = scene.getObjectByProperty("type", "AmbientLight") as THREE.AmbientLight;
    if (ambientLight) {
        ambientLight.intensity = config.global.ambientLightIntensity;
    }
    
    const geometries: Record<ObjectShape, THREE.BufferGeometry> = {
        sphere: new THREE.SphereGeometry(1, 64, 32),
        triangle: new THREE.CircleGeometry(1, 3),
        square: new THREE.BoxGeometry(1, 1, 1),
        rhomboid: new THREE.ShapeGeometry(
            new THREE.Shape([
                new THREE.Vector2(-1, 0),
                new THREE.Vector2(0, 1.5),
                new THREE.Vector2(1, 0),
                new THREE.Vector2(0, -1.5),
            ])
        )
    };
    
    const enabledLevels = config.levels.filter((l) => l.enabled);
    const clusterCount = enabledLevels.length;
    const angleStep = clusterCount > 0 ? (2 * Math.PI) / clusterCount : 0;
    const mainRadius = config.global.clusterSeparation;

    const allObjectsBoundingBox = new THREE.Box3();
    let hasVisibleObjects = false;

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
      const lastLevel = lastConfigRef.current?.levels.find(l => l.id === level.id);
      const lastGlobal = lastConfigRef.current?.global;

      // Check if cluster separation has changed
      const clusterSeparationChanged = lastGlobal?.clusterSeparation !== config.global.clusterSeparation;

      const clusterX = clusterCount > 1 ? mainRadius * Math.cos(index * angleStep) : 0;
      const clusterZ = clusterCount > 1 ? mainRadius * Math.sin(index * angleStep) : 0;
      const clusterCenter = new THREE.Vector3(clusterX, 0, clusterZ);

      // Only recalculate positions if layout-related properties have changed
      if (hasLayoutChanged(level, lastLevel) || existingObjects.length !== level.objectCount || clusterSeparationChanged) {
        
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
              const x = - size / 2 + i * step;
              const z = - size / 2 + j * step;

              const distFromCenter = Math.sqrt(x*x + z*z);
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
              radius * Math.cos(angle),
              (Math.random() - 0.5) * 2 * level.verticalScatter,
              radius * Math.sin(angle)
          );
          targetPositions.push(targetPos);
        }
        
        const newObjectCount = targetPositions.length;
        const oldObjectCount = existingObjects.length;

        if (newObjectCount > oldObjectCount) {
          for (let i = oldObjectCount; i < newObjectCount; i++) {
            const rand = Math.random();

            const mesh = new THREE.Mesh();
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            
            const startPos = clusterCenter.clone();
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
                  if (obj.material) {
                    (obj.material as THREE.Material).dispose();
                  }
                  obj.geometry.dispose();
              })
              .start();
          });
        }
        
        existingObjects.forEach((mesh, i) => {
            if (targetPositions[i]) {
                const newBasePosition = targetPositions[i].clone().add(clusterCenter);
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
        
        if (mesh.userData.objectType !== objectType) {
            mesh.geometry.dispose();
            if (geometries[objectType]) {
                mesh.geometry = geometries[objectType];
            }

            if (!(mesh.material instanceof THREE.MeshStandardMaterial)) {
              if (mesh.material) {
                  (mesh.material as THREE.Material).dispose();
              }
              mesh.material = new THREE.MeshStandardMaterial();
            }
            mesh.userData.objectType = objectType;
        }

        const material = mesh.material as THREE.MeshStandardMaterial;
        const lastObjectConfig = lastLevel?.objectConfig;

        const colorChanged = !lastObjectConfig || lastObjectConfig.color !== level.objectConfig.color;
        if (colorChanged) {
            material.color.set(level.objectConfig.color);
        }
       
        const shakeChanged = !lastLevel || lastLevel.shakeIntensity !== level.shakeIntensity;
        if (shakeChanged) {
            mesh.userData.shakeIntensity = level.shakeIntensity;
        }
        
        const lastScale = lastObjectConfig ? lastObjectConfig.scale : 0;
        const scaleChanged = lastScale !== level.objectConfig.scale;
        if (scaleChanged) {
            const scale = level.objectConfig.scale * (0.8 + Math.random() * 0.4);
            new TWEEN.Tween(mesh.scale)
                .to({ x: scale, y: scale, z: scale }, 1000)
                .easing(TWEEN.Easing.Quadratic.Out)
                .start();
        }

        // Expand bounding box
        const worldPosition = new THREE.Vector3();
        mesh.getWorldPosition(worldPosition);
        const objectBoundingBox = new THREE.Box3().setFromObject(mesh);
        allObjectsBoundingBox.union(objectBoundingBox);
        hasVisibleObjects = true;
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
                        if (obj.material) {
                          (obj.material as THREE.Material).dispose();
                        }
                        obj.geometry.dispose();
                    })
                    .start();
            });
            objectsByLevelRef.current.set(levelId, []);
        }
    }
    
    // Update camera frustum after positions might have changed
    let newFrustumSize = config.global.cameraFrustum;
    if (hasVisibleObjects && !allObjectsBoundingBox.isEmpty()) {
        const size = new THREE.Vector3();
        allObjectsBoundingBox.getSize(size);
        const maxDim = Math.max(size.x, size.y, size.z);
        newFrustumSize = maxDim * 1.5; // Add some padding
    } else {
        newFrustumSize = config.global.cameraFrustum; // Default if no objects
    }

    if (camera.top * 2 !== newFrustumSize) {
        const aspect = mount.clientWidth / mount.clientHeight;
        camera.left = newFrustumSize * aspect / -2;
        camera.right = newFrustumSize * aspect / 2;
        camera.top = newFrustumSize / 2;
        camera.bottom = newFrustumSize / -2;
        camera.updateProjectionMatrix();
    }
    
    camera.near = config.global.cameraNear;
    camera.far = config.global.cameraFar;
    camera.updateProjectionMatrix();
    
    cameraHelper.update();
    cameraHelper.visible = config.global.debugCamera;
    axesRef.current!.visible = config.global.debugCamera;

    lastConfigRef.current = JSON.parse(JSON.stringify(config));
  }, [config]);

  return <div ref={mountRef} className="w-full h-full" role="tabpanel" />;
});

ThreeCanvas.displayName = "ThreeCanvas";

export default ThreeCanvas;

    