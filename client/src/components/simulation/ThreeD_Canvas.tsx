import React, { useRef, useMemo, useCallback, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Points, PointMaterial, OrbitControls, Sphere } from '@react-three/drei';
import * as THREE from 'three';
import { useParticleLife } from '../../lib/stores/useParticleLife';

// 3D Particle System Component
const ThreeDParticles: React.FC = () => {
  const pointsRef = useRef<THREE.Points>(null);
  const { particleLife, isRunning, settings } = useParticleLife();
  const { gl } = useThree();

  // Initialize positions for 3D space (convert from 2D)
  const [positions, colors] = useMemo(() => {
    if (!particleLife) return [new Float32Array(0), new Float32Array(0)];
    
    const atoms = particleLife.getAtoms();
    const atomColors = particleLife.getColors();
    const count = atoms.length;
    
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    
    // Color mapping for 3D
    const colorMap: {[key: string]: THREE.Color} = {
      'green': new THREE.Color(0x00ff00),
      'red': new THREE.Color(0xff0000), 
      'orange': new THREE.Color(0xffa500),
      'cyan': new THREE.Color(0x00ffff),
      'magenta': new THREE.Color(0xff00ff),
      'yellow': new THREE.Color(0xffff00),
      'white': new THREE.Color(0xffffff),
    };
    
    for (let i = 0; i < count; i++) {
      const atom = atoms[i];
      const colorIndex = atom[4];
      const colorName = atomColors[colorIndex] || 'white';
      const color = colorMap[colorName] || new THREE.Color(0xffffff);
      
      // Convert 2D coordinates to 3D
      // X and Y from 2D simulation, Z gets small random variation for depth
      positions[i * 3] = (atom[0] - 400) / 100; // Center and scale
      positions[i * 3 + 1] = -(atom[1] - 300) / 100; // Center, scale, and flip Y
      positions[i * 3 + 2] = (Math.random() - 0.5) * 2; // Small Z variation
      
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;  
      colors[i * 3 + 2] = color.b;
    }
    
    return [positions, colors];
  }, [particleLife]);

  // Update positions every frame for animation
  useFrame(() => {
    if (!particleLife || !pointsRef.current) return;
    
    const atoms = particleLife.getAtoms();
    const geometry = pointsRef.current.geometry;
    const positionAttribute = geometry.attributes.position;
    
    for (let i = 0; i < atoms.length; i++) {
      const atom = atoms[i];
      // Update X and Y from simulation, keep Z stable
      positionAttribute.array[i * 3] = (atom[0] - 400) / 100;
      positionAttribute.array[i * 3 + 1] = -(atom[1] - 300) / 100;
      // Z stays the same for now
    }
    
    positionAttribute.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={positions.length / 3}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute
          attach="attributes-color"
          count={colors.length / 3}
          array={colors}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={settings.atomRadius * 0.1}
        vertexColors
        transparent
        alphaTest={0.5}
        sizeAttenuation={true}
      />
    </points>
  );
};

// 3D Lenia Organisms (Volumetric)
const ThreeDLeniaOrganisms: React.FC = () => {
  const { particleLife } = useParticleLife();
  const groupRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (!particleLife || !groupRef.current) return;
    
    const leniaOrganisms = particleLife.getLeniaOrganisms();
    
    // Update Lenia organism positions and scales
    groupRef.current.children.forEach((child, index) => {
      if (index < leniaOrganisms.length) {
        const lenia = leniaOrganisms[index];
        child.position.x = (lenia.position.x - 400) / 100;
        child.position.y = -(lenia.position.y - 300) / 100;
        child.position.z = 0;
        
        // Animate scale based on organism activity
        const fieldData = lenia.getFieldData();
        const avgIntensity = fieldData.data.reduce((sum, val) => sum + val, 0) / fieldData.data.length;
        const scale = 0.5 + avgIntensity * 2;
        child.scale.setScalar(scale);
      }
    });
  });

  const leniaOrganisms = useMemo(() => {
    if (!particleLife) return [];
    return particleLife.getLeniaOrganisms();
  }, [particleLife]);

  return (
    <group ref={groupRef}>
      {leniaOrganisms.map((lenia, index) => (
        <Sphere
          key={`lenia-${index}`}
          position={[(lenia.position.x - 400) / 100, -(lenia.position.y - 300) / 100, 0]}
          args={[1, 16, 16]}
        >
          <meshStandardMaterial
            color={`hsl(${(lenia.age * 30) % 360}, 70%, 60%)`}
            transparent
            opacity={0.6}
            emissive={`hsl(${(lenia.age * 30) % 360}, 50%, 20%)`}
          />
        </Sphere>
      ))}
    </group>
  );
};

// 3D Environment
const ThreeDEnvironment: React.FC = () => {
  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.4} />
      <pointLight position={[10, 10, 10]} intensity={1} />
      <pointLight position={[-10, -10, -10]} intensity={0.5} color="#4a90e2" />
      
      {/* Environment grid */}
      <gridHelper args={[20, 20, '#333333', '#666666']} />
      
      {/* Background atmosphere */}
      <fog attach="fog" args={['#000011', 10, 50]} />
    </>
  );
};

// Main 3D Canvas Component
export const ThreeDCanvas: React.FC = () => {
  const { initialize } = useParticleLife();

  // Initialize simulation for 3D
  useEffect(() => {
    initialize(800, 600); // Same dimensions as 2D for consistency
  }, [initialize]);

  return (
    <div className="w-full h-full bg-black">
      <Canvas
        camera={{ 
          position: [0, 0, 15], 
          fov: 60,
          near: 0.1,
          far: 1000
        }}
        gl={{ 
          antialias: true,
          alpha: true,
          powerPreference: "high-performance" 
        }}
        onCreated={({ gl }) => {
          // Optimize WebGL context for performance
          gl.shadowMap.enabled = true;
          gl.shadowMap.type = THREE.PCFSoftShadowMap;
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.2;
        }}
      >
        <ThreeDEnvironment />
        <ThreeDParticles />
        <ThreeDLeniaOrganisms />
        
        {/* Camera controls */}
        <OrbitControls 
          enablePan={true}
          enableZoom={true}
          enableRotate={true}
          maxDistance={30}
          minDistance={5}
        />
      </Canvas>
      
      {/* 3D Instructions Overlay */}
      <div className="absolute top-4 right-4 bg-black/80 backdrop-blur-sm rounded-lg p-4 text-white text-sm max-w-xs">
        <h4 className="font-bold text-purple-400 mb-2">🌌 3D Controls</h4>
        <p><strong>Mouse:</strong> Rotate view</p>
        <p><strong>Scroll:</strong> Zoom in/out</p>
        <p><strong>Drag:</strong> Pan camera</p>
        <p><strong>Click particles:</strong> Add forces</p>
        <div className="mt-2 text-xs text-gray-400">
          GPU-accelerated WebGL rendering with volumetric Lenia organisms
        </div>
      </div>
    </div>
  );
};