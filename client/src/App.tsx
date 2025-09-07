import React, { useState, useEffect } from 'react';
import NewSimulationCanvas from './components/simulation/NewSimulationCanvas';
import { Professional3DCanvas } from './components/simulation/Professional3DCanvas';
import { ParticleLifeControls } from './components/simulation/ParticleLifeControls';
import { LandingPage } from './components/LandingPage';
import { useParticleLife } from './lib/stores/useParticleLife';
import "@fontsource/inter";

type AppMode = 'landing' | '2d' | '3d';

function App() {
  const [mode, setMode] = useState<AppMode>('landing');
  const { play } = useParticleLife();

  const handleStart2D = () => {
    setMode('2d');
    // Auto-start simulation when entering 2D mode
    setTimeout(() => play(), 100);
  };
  
  const handleStart3D = () => setMode('3d');
  const handleBackToLanding = () => setMode('landing');
  const handleExit = () => {
    // In a real deployment, this could close the tab or redirect
    window.history.back();
  };

  return (
    <div style={{ 
      width: '100vw', 
      height: '100vh', 
      backgroundColor: '#000',
      fontFamily: 'Inter, sans-serif'
    }}>
      {mode === 'landing' && (
        <LandingPage
          onStart2D={handleStart2D}
          onStart3D={handleStart3D}
          onExit={handleExit}
        />
      )}
      
      {mode === '2d' && (
        <div style={{ display: 'flex', width: '100%', height: '100%' }}>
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
            
            {/* Navigation buttons */}
            <div style={{ 
              marginTop: '20px', 
              paddingTop: '20px', 
              borderTop: '1px solid #333',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px'
            }}>
              <button
                onClick={handleStart3D}
                style={{
                  background: 'linear-gradient(90deg, #8b5cf6, #a855f7)',
                  border: 'none',
                  color: 'white',
                  padding: '12px 16px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  transition: 'all 0.3s ease',
                  boxShadow: '0 4px 15px rgba(139, 92, 246, 0.3)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.boxShadow = '0 6px 20px rgba(139, 92, 246, 0.4)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = '0 4px 15px rgba(139, 92, 246, 0.3)';
                }}
              >
                🌌 Switch to 3D
              </button>
              
              <button
                onClick={handleBackToLanding}
                style={{
                  background: '#374151',
                  border: '1px solid #6b7280',
                  color: 'white',
                  padding: '8px 16px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                ← Back to Landing
              </button>
            </div>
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
        </div>
      )}
      
      {mode === '3d' && (
        <div style={{ display: 'flex', width: '100%', height: '100%' }}>
          {/* 3D Control Panel - Left Side */}
          <div style={{
            width: '300px',
            height: '100vh',
            backgroundColor: '#1a1a1a',
            borderRight: '1px solid #333',
            overflow: 'auto',
            padding: '20px'
          }}>
            <ParticleLifeControls />
            
            {/* 3D Navigation buttons */}
            <div style={{ 
              marginTop: '20px', 
              paddingTop: '20px', 
              borderTop: '1px solid #333',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px'
            }}>
              <div style={{
                background: 'linear-gradient(135deg, #a855f7, #ec4899)',
                padding: '12px',
                borderRadius: '8px',
                textAlign: 'center',
                color: 'white',
                fontWeight: 'bold',
                marginBottom: '10px'
              }}>
                🌌 3D MODE ACTIVE
              </div>
              
              <button
                onClick={handleStart2D}
                style={{
                  background: 'linear-gradient(90deg, #3b82f6, #1e40af)',
                  border: 'none',
                  color: 'white',
                  padding: '12px 16px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  transition: 'all 0.3s ease'
                }}
              >
                🔬 Switch to 2D
              </button>
              
              <button
                onClick={handleBackToLanding}
                style={{
                  background: '#374151',
                  border: '1px solid #6b7280',
                  color: 'white',
                  padding: '8px 16px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                ← Back to Landing
              </button>
            </div>

            {/* 3D Info Panel */}
            <div style={{
              marginTop: '20px',
              padding: '16px',
              background: 'rgba(139, 92, 246, 0.1)',
              border: '1px solid rgba(139, 92, 246, 0.3)',
              borderRadius: '8px',
              color: '#d1d5db',
              fontSize: '12px'
            }}>
              <h4 style={{ color: '#a855f7', fontWeight: 'bold', marginBottom: '8px' }}>
                WebGL 3D Features:
              </h4>
              <p>• GPU-accelerated particle rendering</p>
              <p>• Volumetric Lenia organisms</p>
              <p>• Real-time 3D physics simulation</p>
              <p>• Anti-aliased particle systems</p>
              <p>• Dynamic lighting and shadows</p>
            </div>
          </div>

          {/* Main 3D Simulation Area */}
          <div style={{
            flex: 1,
            height: '100vh',
            backgroundColor: '#000'
          }}>
            <Professional3DCanvas />
          </div>
        </div>
      )}
    </div>
  );
}

export default App;