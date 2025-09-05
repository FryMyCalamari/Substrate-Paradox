import React, { useEffect } from 'react';
import NewSimulationCanvas from './components/simulation/NewSimulationCanvas';
import { ParticleLifeControls } from './components/simulation/ParticleLifeControls';
import { useParticleLife } from './lib/stores/useParticleLife';
import "@fontsource/inter";

function App() {
  const { isRunning, play } = useParticleLife();

  // Auto-start the simulation
  useEffect(() => {
    setTimeout(() => play(), 100);
  }, [play]);

  return (
    <div style={{ 
      width: '100vw', 
      height: '100vh', 
      display: 'flex',
      backgroundColor: '#000',
      fontFamily: 'Inter, sans-serif'
    }}>
      {/* Control Panel - Left Side */}
      <div style={{
        width: '300px',
        height: '100vh',
        backgroundColor: '#1a1a1a',
        borderRight: '1px solid #333',
        overflow: 'auto',
        padding: '20px'
      }}>
        <ParticleLifeControls />
      </div>

      {/* Main Simulation Area */}
      <div style={{
        flex: 1,
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#000'
      }}>
        <NewSimulationCanvas />
      </div>

      {/* Clean interface - controls are in the left panel */}
    </div>
  );
}

export default App;