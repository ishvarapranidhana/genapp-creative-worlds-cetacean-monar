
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

  // Effect for initial setup, runs only once
  useEffect(() => {
    if (!mountRef.current) return;
    const currentMount = mountRef.current;

    // === Scene and Renderer ===
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    
    // Add skybox for reflections and background
    const loader = new THREE.CubeTextureLoader();
    const skyTexture = loader.load([
      'https://threejs.org/examples/textures/cube/skyboxsun25deg/px.jpg',
      'https://threejs.org/examples/textures/cube/skyboxsun25deg/nx.jpg',
      'https://threejs.org/examples/textures/cube/skyboxsun25deg/py.jpg',
      'https://threejs.org/examples/textures/cube/skyboxsun25deg/ny.jpg',
      'https://threejs.org/examples/textures/cube/skyboxsun25deg/pz.jpg',
      'https://threejs.org/examples/textures/cube/skyboxsun25deg/nz.jpg',
    ]);
    scene.background = skyTexture;

    // Create a custom environment map for reflections
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const context = canvas.getContext('2d');
    if (context) {
      const canvases = [];
      for (let i = 0; i < 6; i++) {
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 128;
        const ctx = c.getContext('2d');
        if (ctx) {
            ctx.fillStyle = '#888'; // Neutral gray
            ctx.fillRect(0, 0, 128, 128);

            // 0: px, 1: nx, 2: py, 3: ny, 4: pz, 5: nz
            if (i === 0 || i === 1 || i === 4 || i === 5) { // Side faces
                ctx.fillStyle = '#4CAF50'; // Green for grass
                ctx.fillRect(0, c.height / 2, c.width, c.height / 2);
            }
        }
        canvases.push(c);
      }
      const grassCubeTexture = new THREE.CubeTexture(canvases);
      grassCubeTexture.needsUpdate = true;
      scene.environment = grassCubeTexture;
    } else {
      scene.environment = skyTexture;
    }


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

    // === Helpers ===
    const gridHelper = new THREE.GridHelper(100, 100);
    gridHelper.position.y = -0.01;
    scene.add(gridHelper);
    
    const axesHelper = new THREE.AxesHelper( 5 );
    scene.add( axesHelper );

    const cameraHelper = new THREE.CameraHelper(camera);
    scene.add(cameraHelper);

    const shadowCameraHelper = new THREE.CameraHelper(directionalLight.shadow.camera);
    scene.add(shadowCameraHelper);
    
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
    if (!scene || !objectGroup || !renderer || !camera) return;

    // Update global settings
    if (scene.background instanceof THREE.Color) {
        scene.background.set(config.global.backgroundColor);
    } else if (!(scene.background instanceof THREE.CubeTexture)) {
        renderer.setClearColor(config.global.backgroundColor, 1);
    }

    // Update camera helper
    const cameraHelper = scene.children.find(c => c instanceof THREE.CameraHelper && c.camera === camera) as THREE.CameraHelper;
    if (cameraHelper) cameraHelper.update();

    // Clear old objects
    while(objectGroup.children.length > 0){
        const obj = objectGroup.children[0];
        if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose();
            if (Array.isArray(obj.material)) {
                obj.material.forEach(m => m.dispose());
            } else {
                obj.material.dispose();
            }
        }
        objectGroup.remove(obj);
    }

    // Add new objects
    const geometry = new THREE.IcosahedronGeometry(0.7, 1);

    const enabledLevels = config.levels.filter((l) => l.enabled);
    const clusterCount = enabledLevels.length;
    const angleStep = (2 * Math.PI) / (clusterCount || 1);
    const mainRadius = config.global.clusterSeparation;

    enabledLevels.forEach((level, index) => {
      if (level.objectConfig.type !== "circle") return;

      const material = new THREE.MeshPhysicalMaterial({
        metalness: 0.0,
        roughness: 0.0,
        transmission: 1.0,
        reflectivity: 1.0,
        thickness: 0.5,
      });

      const clusterX = clusterCount > 1 ? mainRadius * Math.cos(index * angleStep) : 0;
      const clusterZ = clusterCount > 1 ? mainRadius * Math.sin(index * angleStep) : 0;

      const size = level.clusterRadius * 2;
      // Generate more points to ensure we can fill the circle
      const points = poissonDiscSampler(size, size, level.objectSeparation, 30, level.objectCount * 3);
      
      let createdCount = 0;
      for (const point of points) {
        if (createdCount >= level.objectCount) break;

        const localX = point.x - level.clusterRadius;
        const localZ = point.y - level.clusterRadius;
        
        // Check if the point is within the circular radius
        if (Math.sqrt(localX * localX + localZ * localZ) > level.clusterRadius) {
          continue;
        }

        const mesh = new THREE.Mesh(geometry, material);

        mesh.position.x = clusterX + localX;
        mesh.position.z = clusterZ + localZ;
        // Apply vertical scatter
        mesh.position.y = (Math.random() - 0.5) * 2 * level.verticalScatter;


        const scale = level.objectConfig.scale * (0.8 + Math.random() * 0.4);
        mesh.scale.set(scale, scale, scale);
        
        mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);

        mesh.castShadow = true;
        mesh.receiveShadow = true; 
        objectGroup.add(mesh);
        createdCount++;
      }
    });

  }, [config]);

  return <div ref={mountRef} className="w-full h-full flex-1" role="tabpanel" />;
}
