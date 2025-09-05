import React, { useRef, useEffect, useCallback } from 'react';
import { useParticleLife } from '../../lib/stores/useParticleLife';

const NewSimulationCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number>();
  const lastTimeRef = useRef<number>(0);
  
  const {
    particleLife,
    isRunning,
    settings,
    initialize,
    addPulse
  } = useParticleLife();

  const width = 800;
  const height = 600;

  // Initialize particle life simulation
  useEffect(() => {
    initialize(width, height);
  }, [initialize]);

  // Animation loop with high performance
  const animate = useCallback((currentTime: number) => {
    if (!canvasRef.current || !particleLife) {
      animationFrameRef.current = requestAnimationFrame(animate);
      return;
    }
    
    if (!isRunning) {
      // Still render but don't update physics when paused
      animationFrameRef.current = requestAnimationFrame(animate);
      
      // Render current state
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Simple black background - EXACTLY like original particle-life
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);

      // Draw particles/atoms as circles
      const atoms = particleLife.getAtoms();
      const colors = particleLife.getColors();
      
      for (let i = 0; i < atoms.length; i++) {
        const atom = atoms[i];
        const x = atom[0];
        const y = atom[1];
        const colorIndex = atom[4];
        const color = colors[colorIndex] || 'white';
        
        // Draw as circles for better visual appeal
        ctx.fillStyle = color;
        const radius = settings.atomRadius;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, 2 * Math.PI);
        ctx.fill();
      }
      return;
    }

    const deltaTime = (currentTime - lastTimeRef.current) / 1000; // Convert to seconds
    lastTimeRef.current = currentTime;

    // Update simulation
    particleLife.update(deltaTime);

    // Render
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Draw environment first (land/water terrain) with smooth edges
    const environment = particleLife.getEnvironment();
    
    // Create smooth terrain using canvas gradients and shapes
    for (let y = 0; y < height; y += 4) {
      for (let x = 0; x < width; x += 4) {
        const cell = environment.getCell(x, y);
        const isLand = cell.type === 'land';
        
        if (isLand) {
          // Bright green land areas
          ctx.fillStyle = '#4ade80'; // Bright green
        } else {
          // Dark blue water areas  
          ctx.fillStyle = '#1e40af'; // Dark blue
        }
        
        // Smooth 4x4 blocks with slight randomness for organic look
        const jitter = Math.sin(x * 0.1) * Math.cos(y * 0.1) * 2;
        ctx.fillRect(x + jitter, y + jitter, 4, 4);
      }
    }
    
    // Draw Lenia organisms as completely smooth organic blobs - NO GRID LINES
    const leniaOrganisms = particleLife.getLeniaOrganisms();
    for (const lenia of leniaOrganisms) {
      const centerX = lenia.position.x;
      const centerY = lenia.position.y;
      const fieldData = lenia.getFieldData();
      const fieldSize = fieldData.size;
      const field = fieldData.data;
      
      // Create smooth metaball-like rendering with gradients
      ctx.save();
      
      // Create radial gradients for smooth organic appearance
      const maxRadius = fieldSize * 2;
      for (let pass = 0; pass < 3; pass++) { // Multiple passes for smooth blending
        const passRadius = maxRadius * (1 - pass * 0.3);
        const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, passRadius);
        
        // Sample field at strategic points for smooth interpolation
        const samples = 16; // Circular sampling
        let avgIntensity = 0;
        let maxIntensity = 0;
        
        for (let i = 0; i < samples; i++) {
          const angle = (i / samples) * 2 * Math.PI;
          const sampleRadius = passRadius * 0.3;
          const sampleX = Math.floor((centerX + Math.cos(angle) * sampleRadius - centerX) + fieldSize/2);
          const sampleY = Math.floor((centerY + Math.sin(angle) * sampleRadius - centerY) + fieldSize/2);
          
          if (sampleX >= 0 && sampleX < fieldSize && sampleY >= 0 && sampleY < fieldSize) {
            const intensity = field[sampleY * fieldSize + sampleX];
            avgIntensity += intensity;
            maxIntensity = Math.max(maxIntensity, intensity);
          }
        }
        avgIntensity /= samples;
        
        if (avgIntensity > 0.02) {
          // Create flowing rainbow colors based on age and intensity
          const timeHue = (lenia.age * 50) % 360;
          const hue = (timeHue + avgIntensity * 120) % 360;
          const saturation = Math.min(90, 40 + avgIntensity * 80);
          const lightness = Math.min(70, 30 + avgIntensity * 60);
          
          // Multiple color stops for smooth organic gradient
          gradient.addColorStop(0, `hsla(${hue}, ${saturation}%, ${lightness}%, ${maxIntensity * 0.8})`);
          gradient.addColorStop(0.3, `hsla(${(hue + 60) % 360}, ${saturation * 0.8}%, ${lightness * 0.9}%, ${avgIntensity * 0.6})`);
          gradient.addColorStop(0.7, `hsla(${(hue + 120) % 360}, ${saturation * 0.6}%, ${lightness * 0.8}%, ${avgIntensity * 0.3})`);
          gradient.addColorStop(1, `hsla(${(hue + 180) % 360}, ${saturation * 0.4}%, ${lightness * 0.7}%, 0)`);
          
          ctx.fillStyle = gradient;
          ctx.globalCompositeOperation = pass === 0 ? 'source-over' : 'screen';
          
          // Draw smooth circle - no squares!
          ctx.beginPath();
          ctx.arc(centerX, centerY, passRadius, 0, 2 * Math.PI);
          ctx.fill();
        }
      }
      
      ctx.restore();
    }

    // Draw particles/atoms as circles with particle-life physics
    const atoms = particleLife.getAtoms();
    const colors = particleLife.getColors();
    
    for (let i = 0; i < atoms.length; i++) {
      const atom = atoms[i];
      const x = atom[0];
      const y = atom[1];
      const colorIndex = atom[4];
      const color = colors[colorIndex] || 'white';
      
      // Draw as circles for better visual appeal
      ctx.fillStyle = color;
      const radius = settings.atomRadius;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, 2 * Math.PI);
      ctx.fill();
    }

    // Continue animation
    animationFrameRef.current = requestAnimationFrame(animate);
  }, [particleLife, isRunning, settings.atomRadius]);

  // Start animation when component mounts
  useEffect(() => {
    lastTimeRef.current = performance.now();
    animationFrameRef.current = requestAnimationFrame(animate);
    
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [animate]);

  // Handle mouse clicks for pulse effect
  const handleClick = useCallback((event: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    
    const rect = canvasRef.current.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    
    const strength = event.shiftKey ? -15 : 15; // Negative for repulsion with shift
    addPulse(x, y, strength);
  }, [addPulse]);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      switch (event.key.toLowerCase()) {
        case 'r':
          if (particleLife) particleLife.randomizeRules();
          break;
        case 'o':
          if (particleLife) particleLife.reset();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [particleLife]);

  return (
    <div className="flex justify-center items-center w-full h-full bg-black">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        onClick={handleClick}
        style={{
          border: '2px solid #333',
          cursor: 'crosshair',
          backgroundColor: '#000'
        }}
      />
    </div>
  );
};

export default NewSimulationCanvas;