import React, { Suspense, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import SimulationCanvas from './components/simulation/SimulationCanvas';
import ControlPanel from './components/simulation/ControlPanel';
import Statistics from './components/simulation/Statistics';
import { useSimulation } from './lib/stores/useSimulation';
import "@fontsource/inter";

function App() {
  const { initialize, isRunning } = useSimulation();

  useEffect(() => {
    // Initialize the simulation on app start
    initialize();
  }, [initialize]);

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden' }}>
      {/* Main 3D Canvas */}
      <Canvas
        camera={{
          position: [0, 0, 10],
          fov: 45,
          near: 0.1,
          far: 1000
        }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          alpha: false
        }}
      >
        <color attach="background" args={["#0a0a0a"]} />
        
        {/* Lighting */}
        <ambientLight intensity={0.3} />
        <directionalLight position={[10, 10, 5]} intensity={0.7} />
        
        <Suspense fallback={null}>
          <SimulationCanvas />
        </Suspense>
        
        <OrbitControls
          enablePan={true}
          enableZoom={true}
          enableRotate={false}
          maxZoom={20}
          minZoom={1}
          mouseButtons={{ LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN }}
          touches={{ ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_PAN }}
        />
      </Canvas>

      {/* UI Overlay */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 100
      }}>
        {/* Control Panel */}
        <div style={{
          position: 'absolute',
          top: '20px',
          left: '20px',
          pointerEvents: 'auto'
        }}>
          <ControlPanel />
        </div>

        {/* Statistics - Right Side Vertical Panel */}
        <div style={{
          position: 'absolute',
          top: '20px',
          right: '20px',
          bottom: '20px',
          width: '200px',
          pointerEvents: 'auto'
        }}>
          <Statistics />
        </div>

        {/* Status Indicator */}
        <div style={{
          position: 'absolute',
          bottom: '20px',
          left: '20px',
          color: 'white',
          fontFamily: 'Inter, sans-serif',
          fontSize: '14px',
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          padding: '8px 12px',
          borderRadius: '4px'
        }}>
          Status: {isRunning ? 'Running' : 'Paused'}
        </div>
      </div>
    </div>
  );
}

export default App;
