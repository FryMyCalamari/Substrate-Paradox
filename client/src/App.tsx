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

      {/* Status Indicator */}
      <div style={{
        position: 'absolute',
        bottom: '20px',
        right: '20px',
        color: 'white',
        fontSize: '14px',
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        padding: '8px 12px',
        borderRadius: '6px',
        border: '1px solid #333'
      }}>
        Status: {isRunning ? '🟢 Running' : '⏸️ Paused'}
      </div>

      {/* Instructions */}
      <div style={{
        position: 'absolute',
        top: '20px',
        right: '20px',
        color: '#aaa',
        fontSize: '12px',
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        padding: '12px',
        borderRadius: '6px',
        border: '1px solid #333',
        maxWidth: '250px'
      }}>
        <div style={{ marginBottom: '8px', fontWeight: 'bold', color: 'white' }}>
          Particle Life Simulation
        </div>
        <div>• Click: Attract particles</div>
        <div>• Shift+Click: Repel particles</div>
        <div>• R: Random rules</div>
        <div>• O: Reset positions</div>
      </div>
    </div>
  );
}

export default App;