import React, { useRef, useEffect, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { useParticleLife } from '../../lib/stores/useParticleLife';

// Simple, working 3D particles
const Simple3DParticles: React.FC = () => {
  const pointsRef = useRef<THREE.Points>(null);
  const { particleLife } = useParticleLife();

  // Create geometry and material for sprite-like rendering
  const geometry = new THREE.BufferGeometry();
  const material = new THREE.PointsMaterial({
    size: 0.15, // Smaller for isometric view
    vertexColors: true,
    transparent: false,
    sizeAttenuation: false // Keep consistent size like sprites
  });

  useFrame(() => {
    if (!particleLife || !pointsRef.current) return;
    
    const atoms = particleLife.getAtoms();
    const colors = particleLife.getColors();
    const count = atoms.length;
    
    // Update positions and colors
    const positions = new Float32Array(count * 3);
    const colorArray = new Float32Array(count * 3);
    
    // Color mapping
    const colorMap: {[key: string]: THREE.Color} = {
      'green': new THREE.Color(0x00ff00),
      'red': new THREE.Color(0xff0000), 
      'orange': new THREE.Color(0xffa500),
      'cyan': new THREE.Color(0x00ffff),
      'magenta': new THREE.Color(0xff00ff),
      'yellow': new THREE.Color(0xffff00),
      'white': new THREE.Color(0xffffff)
    };
    
    for (let i = 0; i < count; i++) {
      const atom = atoms[i];
      const colorIndex = atom[4];
      const colorName = colors[colorIndex] || 'white';
      const color = colorMap[colorName] || new THREE.Color(0xffffff);
      
      // Isometric coordinates - flat plane like sprite games
      positions[i * 3] = (atom[0] - 400) * 0.01; // X: scale for isometric
      positions[i * 3 + 1] = 0; // Y: keep flat
      positions[i * 3 + 2] = -(atom[1] - 300) * 0.01; // Z: use for what was Y
      
      colorArray[i * 3] = color.r;
      colorArray[i * 3 + 1] = color.g;
      colorArray[i * 3 + 2] = color.b;
    }
    
    // Update geometry
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colorArray, 3));
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.color.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} geometry={geometry} material={material} />
  );
};

// Simple terrain
const Simple3DTerrain: React.FC = () => {
  const { particleLife } = useParticleLife();
  const terrainRef = useRef<THREE.Group>(null);

  useEffect(() => {
    if (!particleLife || !terrainRef.current) return;
    
    const environment = particleLife.getEnvironment();
    const group = terrainRef.current;
    
    // Clear previous terrain
    while (group.children.length > 0) {
      group.remove(group.children[0]);
    }
    
    // Create terrain patches
    for (let x = 0; x < 40; x += 2) {
      for (let y = 0; y < 30; y += 2) {
        const worldX = (x / 40) * 800;
        const worldY = (y / 30) * 600;
        const cell = environment.getCell(worldX, worldY);
        
        const geometry = new THREE.PlaneGeometry(0.8, 0.8);
        const material = new THREE.MeshBasicMaterial({
          color: cell.type === 'land' ? 0x4ade80 : 0x1e40af,
          transparent: true,
          opacity: 0.8
        });
        
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(
          (x - 20) * 0.2,
          -0.1,
          -(y - 15) * 0.2
        );
        mesh.rotation.x = -Math.PI / 2; // Lay flat on ground
        
        group.add(mesh);
      }
    }
  }, [particleLife]);

  return <group ref={terrainRef} />;
};

// Bulletproof WebGL Canvas with context recovery
const RobustCanvas: React.FC<{children: React.ReactNode}> = ({ children }) => {
  const [contextLost, setContextLost] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      setContextLost(true);
      console.warn('WebGL context lost, attempting recovery...');
    };

    const handleContextRestored = () => {
      setContextLost(false);
      console.log('WebGL context restored');
    };

    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);
    
    return () => {
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
    };
  }, []);

  if (contextLost) {
    return (
      <div className="w-full h-full bg-black flex items-center justify-center">
        <div className="text-white text-center">
          <p>🔄 Recovering WebGL context...</p>
          <p className="text-sm text-gray-400 mt-2">Please wait</p>
        </div>
      </div>
    );
  }

  return (
    <Canvas
      ref={canvasRef}
      orthographic
      camera={{ 
        position: [10, 10, 10], 
        zoom: 100,
        near: 0.1,
        far: 100
      }}
      gl={{ 
        antialias: false, // Reduce GPU load
        alpha: false,
        preserveDrawingBuffer: false,
        powerPreference: "default" // Don't force high-performance
      }}
      frameloop="demand" // Only render when needed
    >
      {children}
    </Canvas>
  );
};

// Main simple 3D canvas
export const Simple3DCanvas: React.FC = () => {
  const { initialize } = useParticleLife();

  useEffect(() => {
    initialize(800, 600);
  }, [initialize]);

  return (
    <div className="w-full h-full bg-black">
      <RobustCanvas>
        {/* Simple lighting */}
        <ambientLight intensity={0.6} />
        <directionalLight position={[5, 5, 5]} intensity={0.8} />
        
        {/* Terrain and particles */}
        <Simple3DTerrain />
        <Simple3DParticles />
        
        {/* Fixed isometric camera - no rotation */}
        <OrbitControls 
          enablePan={true}
          enableZoom={true}
          enableRotate={false}
          target={[0, 0, 0]}
        />
      </RobustCanvas>
      
      {/* Small info panel */}
      <div className="absolute bottom-4 right-4 bg-black/80 backdrop-blur-sm rounded-lg p-3 text-white text-xs max-w-32">
        <h4 className="font-semibold text-blue-400 mb-1 text-xs">
          🌌 2.5D View
        </h4>
        <p className="text-xs">Drag to rotate</p>
        <p className="text-xs">Scroll to zoom</p>
      </div>
    </div>
  );
};