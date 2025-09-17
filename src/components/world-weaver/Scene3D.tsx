
"use client";

import React, { Suspense, useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Environment, PerspectiveCamera, Grid, Stats } from '@react-three/drei';
import * as THREE from 'three';
import { useWorldState } from '../../stores/useWorldState';
import { ClusterVisualization } from './ClusterVisualization';
import { getRandomTexture } from '@/lib/texture-store';
import { GLBRenderer } from './GLBRenderer';
import { TravellingCamera } from './TravellingCamera';
import { Button } from '../ui/button';
import { Car as CarIcon, Box, Droplet, Aperture } from 'lucide-react';
import { MountainCylinder } from './MountainCylinder';
import { House } from './House';
import { Tree } from './Tree';
import { Car, CarData } from './Car';
import { houseGenerator } from '@/lib/house-generator';

// WebGL capability detection for sandboxed environments
const isWebGLAvailable = () => {
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    return !!context;
  } catch (e) {
    console.warn('WebGL not available:', e);
    return false;
  }
};

const BackgroundColorManager = () => {
  const { gl } = useThree();
  const backgroundColor = useWorldState(state => state.configuration?.extension.generalParameters.backgroundColor);

  useEffect(() => {
    if (backgroundColor) {
      gl.setClearColor(backgroundColor, 1);
    }
  }, [backgroundColor, gl]);

  return null;
}

const FisheyeController = () => {
    const { camera } = useThree();
    const { isFisheye } = useWorldState();
    const defaultFov = 50;
    const fisheyeFov = 120;

    useFrame(() => {
        if (camera instanceof THREE.PerspectiveCamera) {
            const targetFov = isFisheye ? fisheyeFov : defaultFov;
            if (camera.fov !== targetFov) {
                camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 0.1);
                camera.updateProjectionMatrix();
            }
        }
    });

    return null;
};


// Enhanced lighting component for brilliant liquid plastic materials
const LiquidPlasticLighting: React.FC = () => {
  const lightRef = useRef<THREE.DirectionalLight>(null);
  const { animationSpeed } = useWorldState();
  
  useFrame((state) => {
    if (lightRef.current && animationSpeed > 0) {
      // Dynamic light movement for realistic reflections
      const time = state.clock.elapsedTime * animationSpeed;
      lightRef.current.position.x = 12 + Math.sin(time * 0.5) * 3;
      lightRef.current.position.z = 8 + Math.cos(time * 0.3) * 3;
    }
  });
  
  return (
    <>
      {/* Enhanced ambient lighting */}
      <ambientLight intensity={0.4} color="#f8fafc" />
      
      {/* Primary directional light - optimized for sandboxed environments */}
      <directionalLight 
        ref={lightRef}
        position={[12, 20, 8]} 
        intensity={1.5}
      />
      
      {/* Accent lights for brilliant plastic reflections */}
      <pointLight position={[-20, 15, -15]} intensity={0.8} color="#4f46e5" />
      <pointLight position={[20, 10, 15]} intensity={0.8} color="#06b6d4" />
      <pointLight position={[0, 25, 0]} intensity={0.6} color="#f59e0b" />
      
      {/* Rim lighting for depth - no shadows for performance */}
      <spotLight
        position={[0, 30, 20]}
        angle={0.8}
        penumbra={0.6}
        intensity={0.7}
        color="#ffffff"
      />
    </>
  );
};

const CarManager: React.FC = () => {
  const { worldMode, clusterSeparation, houseLayouts, treeLayouts } = useWorldState();

  const cars = useMemo(() => {
    if (worldMode !== 'builder') return [];
    const numCars = 150;
    const carSize = new THREE.Vector3(1.4 * 0.7, 0.7 * 0.7, 2.8 * 0.7);
    const placedCars: THREE.Box3[] = [];

    const checkCarCollision = (carBBox: THREE.Box3) => {
        for (const house of houseLayouts) {
            const houseSize = new THREE.Vector3(house.baseWidth * house.scale[0], 5, house.baseDepth * house.scale[2]);
            const houseBBox = new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(...house.position), houseSize);
            if (carBBox.intersectsBox(houseBBox)) return true;
        }

        for (const tree of treeLayouts) {
            const treeSize = new THREE.Vector3(2 * tree.scale, 6 * tree.scale, 2 * tree.scale);
            const treeBBox = new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(...tree.position), treeSize);
            if (carBBox.intersectsBox(treeBBox)) return true;
        }
        
        for (const placedCarBBox of placedCars) {
            if (carBBox.intersectsBox(placedCarBBox)) return true;
        }

        return false;
    };

    return Array.from({ length: numCars }).map((_, i) => {
      const gridCell = clusterSeparation;
      let position: [number, number, number] | null = null;
      let attempts = 0;
      
      while (position === null && attempts < 50) {
        attempts++;
        const x = (Math.floor(Math.random() * 20) - 10) * gridCell;
        const z = (Math.floor(Math.random() * 20) - 10) * gridCell;
        const potentialPos = new THREE.Vector3(x, 0.2, z);
        const carBBox = new THREE.Box3().setFromCenterAndSize(potentialPos, carSize);

        if (!checkCarCollision(carBBox)) {
          position = [x, 0.2, z];
          placedCars.push(carBBox);
        }
      }

      if (position) {
        return {
          id: `car-${i}`,
          initialPosition: position,
          color: new THREE.Color(Math.random(), Math.random(), Math.random()),
        }
      }
      return null;
    }).filter((c): c is CarData => c !== null);
  }, [worldMode, clusterSeparation, houseLayouts, treeLayouts]);

  return (
    <>
      {cars.map((carData) => (
        <Car key={carData.id} carData={carData} />
      ))}
    </>
  );
};


const Scene: React.FC = () => {
  const { configuration, clusterSeparation, worldMode, houseLayouts, treeLayouts, setSelectedObject } = useWorldState();

  if (!configuration) return null;

  const centerpiece = configuration.extension.centerpiece;
  
  const houseGeometries = useMemo(() => {
    if (worldMode !== 'builder') return [];
    return houseLayouts.map(layout => {
        const { buildingGeometry, roofGeometry } = houseGenerator.generateHouseGeometries(layout);
        return {
            uuid: layout.uuid,
            position: layout.position,
            rotation: layout.rotation,
            scale: layout.scale,
            buildingGeometry,
            roofGeometry
        };
    });
  }, [houseLayouts, worldMode]);
  
  const groundMaterial = useMemo(() => {
    if (worldMode === 'builder') {
      return new THREE.MeshStandardMaterial({
        color: '#0a0a0a',
        roughness: 0.8,
        metalness: 0.1,
      });
    }
    const textureUrl = getRandomTexture();
    const floorTexture = textureUrl ? new THREE.TextureLoader().load(textureUrl) : null;
    return new THREE.MeshPhysicalMaterial({
      color: "#0f1419",
      roughness: 0.1,
      metalness: 0.9,
      transparent: true,
      opacity: 0.6,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      reflectivity: 0.9,
      ior: 1.8,
      roughnessMap: floorTexture,
      metalnessMap: floorTexture,
      aoMap: floorTexture,
    });
  }, [worldMode]);


  return (
    <>
      {/* Enhanced lighting system */}
      <LiquidPlasticLighting />
      
      {/* Premium environment for brilliant reflections */}
      <Environment 
        preset="city"
        background={false}
        environmentIntensity={0.6}
      />
      
      {worldMode === 'builder' && (
        <>
          <Grid
            infiniteGrid
            position={[0, 0.01, 0]}
            cellSize={clusterSeparation / 2}
            cellThickness={0.6}
            cellColor="#666666"
            sectionSize={clusterSeparation}
            sectionThickness={1.2}
            sectionColor="#00ffff"
            fadeDistance={clusterSeparation * 12}
            fadeStrength={1.5}
            followCamera={false}
          />
        </>
      )}
      
      {/* Render centerpiece GLB model if enabled */}
      {centerpiece?.enabled && centerpiece.url && (
        <Suspense fallback={null}>
          <GLBRenderer centerpiece={centerpiece} onClick={(e) => { e.stopPropagation(); setSelectedObject('centerpiece-glb'); }} />
        </Suspense>
      )}

      {worldMode === 'builder' 
        ? (
            <>
            {houseGeometries.map(geom => 
              <House 
                key={geom.uuid}
                uuid={geom.uuid}
                position={geom.position}
                rotation={geom.rotation}
                scale={geom.scale}
                buildingGeometry={geom.buildingGeometry} 
                roofGeometry={geom.roofGeometry} 
              />
            )}
            {treeLayouts.map(layout => <Tree key={layout.uuid} uuid={layout.uuid} position={layout.position} scale={layout.scale} />)}
            <CarManager />
            </>
        ) 
        : (
          <>
            {configuration.extension.levels.map((level, levelIndex) => 
              level.levelParameters.enabled && (
                <group 
                  key={level.uuid} 
                  position={[0, level.levelParameters.verticalScatter * (levelIndex + 0.5), 0]}
                >
                  {level.clusters.map((cluster) => (
                    <ClusterVisualization 
                      key={cluster.uuid} 
                      cluster={cluster} 
                      level={levelIndex}
                    />
                  ))}
                </group>
              )
            )}
          </>
      )}
      
      <mesh 
        position={[0, 0, 0]} 
        rotation={[-Math.PI / 2, 0, 0]} 
        receiveShadow 
        onClick={() => setSelectedObject(null)}
      >
        <planeGeometry args={[500, 500]} />
        <meshStandardMaterial 
          color="#000000" 
          transparent 
          opacity={worldMode === 'abstract' ? 0.6 : 1.0}
          {...(worldMode === 'abstract' ? {
              roughness: 0.1,
              metalness: 0.9,
              clearcoat: 1.0,
              clearcoatRoughness: 0.05,
              reflectivity: 0.9,
              ior: 1.8,
            } : {
              roughness: 0.8,
              metalness: 0.1,
            })}
        />
      </mesh>


      <Suspense fallback={null}>
        <MountainCylinder />
      </Suspense>
    </>
  );
};

const SceneContent: React.FC = () => {
    const { travellingCameraActive, cameraPosition, carDirection } = useWorldState();
    const controlsRef = useRef<any>();
    const { camera } = useThree();

    useEffect(() => {
        const active = travellingCameraActive;
        if (!active && cameraPosition && carDirection && controlsRef.current) {
            camera.position.fromArray(cameraPosition);
            const newTarget = new THREE.Vector3().fromArray(cameraPosition).add(carDirection);
            controlsRef.current.target.copy(newTarget);
            controlsRef.current.update();
        }
    }, [travellingCameraActive, cameraPosition, carDirection, camera]);

    return (
        <>
            <BackgroundColorManager />
            <PerspectiveCamera makeDefault position={[25, 18, 25]} fov={50} />
            <OrbitControls
                ref={controlsRef}
                enabled={!travellingCameraActive}
                enablePan={true}
                enableZoom={true}
                enableRotate={true}
                minDistance={10}
                maxDistance={200}
                maxPolarAngle={Math.PI * 0.8}
                minPolarAngle={Math.PI * 0.05}
                enableDamping={true}
                dampingFactor={0.06}
                autoRotate={false}
                autoRotateSpeed={0.3}
                target={[0, 5, 0]}
            />
            
            {/* Performance stats */}
            <Stats showPanel={0} className="stats" />
            
            <Suspense fallback={null}>
                <Scene />
            </Suspense>

            {travellingCameraActive && <TravellingCamera />}
            <FisheyeController />
        </>
    );
}

export const Scene3D: React.FC = () => {
  const { travellingCameraActive, toggleTravellingCamera, worldMode, isWireframe, toggleWireframe, usePlasticTrees, togglePlasticTrees, isFisheye, toggleFisheye } = useWorldState();
  
  // WebGL capability check for sandboxed environments
  if (!isWebGLAvailable()) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-900 to-black text-white">
        <div className="text-center p-8">
          <h2 className="text-2xl font-bold mb-4">WebGL Not Available</h2>
          <p className="text-gray-400">Your browser or environment doesn't support WebGL.</p>
          <p className="text-gray-400 mt-2">Please try refreshing the page or using a different browser.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative">
      <Canvas
        dpr={[1, 1.5]}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
          preserveDrawingBuffer: true,
        }}
        onCreated={({ gl }) => {
          // Configure renderer after creation for better compatibility
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.4;
          gl.shadowMap.enabled = false;
        }}
      >
        <SceneContent />
      </Canvas>
      <div className="absolute top-4 right-4 z-10 flex gap-2">
        <Button 
          onClick={toggleFisheye} 
          variant={isFisheye ? 'secondary' : 'outline'}
          size="icon"
          className={isFisheye ? 'bg-primary text-primary-foreground' : 'bg-black/20 backdrop-blur-sm border-white/20 text-white'}
        >
          <Aperture className="w-5 h-5" />
          <span className="sr-only">Toggle Fisheye Lens</span>
        </Button>
        <Button 
          onClick={toggleWireframe} 
          variant={isWireframe ? 'secondary' : 'outline'}
          size="icon"
          className={isWireframe ? 'bg-primary text-primary-foreground' : 'bg-black/20 backdrop-blur-sm border-white/20 text-white'}
        >
          <Box className="w-5 h-5" />
          <span className="sr-only">Toggle Wireframe</span>
        </Button>
        {worldMode === 'builder' && (
          <>
            <Button 
              onClick={togglePlasticTrees} 
              variant={usePlasticTrees ? 'secondary' : 'outline'}
              size="icon"
              className={usePlasticTrees ? 'bg-primary text-primary-foreground' : 'bg-black/20 backdrop-blur-sm border-white/20 text-white'}
            >
              <Droplet className="w-5 h-5" />
              <span className="sr-only">Toggle Plastic Trees</span>
            </Button>
            <Button 
              onClick={toggleTravellingCamera} 
              variant={travellingCameraActive ? 'secondary' : 'outline'}
              size="icon"
              className={travellingCameraActive ? 'bg-primary text-primary-foreground' : 'bg-black/20 backdrop-blur-sm border-white/20 text-white'}
            >
              <CarIcon className="w-5 h-5" />
              <span className="sr-only">Toggle Travelling Camera</span>
            </Button>
          </>
        )}
      </div>
    </div>
  );
};

    
    