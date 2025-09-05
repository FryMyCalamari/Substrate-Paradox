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
    
    // Draw Lenia organisms with smooth, organic rendering
    const leniaOrganisms = particleLife.getLeniaOrganisms();
    for (const lenia of leniaOrganisms) {
      const centerX = lenia.position.x;
      const centerY = lenia.position.y;
      const fieldData = lenia.getFieldData();
      const fieldSize = fieldData.size;
      const field = fieldData.data;
      
      // Draw with smooth gradients and multiple colors for organic look
      const cellSize = 3; // Slightly larger for smoother appearance
      const startX = centerX - (fieldSize * cellSize) / 2;
      const startY = centerY - (fieldSize * cellSize) / 2;
      
      for (let y = 0; y < fieldSize; y++) {
        for (let x = 0; x < fieldSize; x++) {
          const intensity = field[y * fieldSize + x];
          if (intensity > 0.05) { // Lower threshold for more detail
            // Multi-color gradient based on intensity and position
            const distFromCenter = Math.sqrt((x - fieldSize/2)**2 + (y - fieldSize/2)**2) / (fieldSize/2);
            
            // Create rainbow-like colors based on intensity and distance
            const hue = (intensity * 360 + distFromCenter * 180) % 360;
            const saturation = Math.min(100, intensity * 150);
            const lightness = Math.min(80, 30 + intensity * 60);
            const alpha = Math.min(0.8, intensity * 2);
            
            ctx.fillStyle = `hsla(${hue}, ${saturation}%, ${lightness}%, ${alpha})`;
            
            // Draw smooth circles instead of squares
            ctx.beginPath();
            ctx.arc(
              startX + x * cellSize + cellSize/2, 
              startY + y * cellSize + cellSize/2, 
              cellSize * 0.8, // Slightly smaller radius for smoother overlap
              0, 
              2 * Math.PI
            );
            ctx.fill();
            
            // Add glow effect for high intensity cells
            if (intensity > 0.7) {
              ctx.shadowColor = `hsla(${hue}, ${saturation}%, ${lightness}%, 0.6)`;
              ctx.shadowBlur = cellSize * 2;
              ctx.beginPath();
              ctx.arc(
                startX + x * cellSize + cellSize/2, 
                startY + y * cellSize + cellSize/2, 
                cellSize * 0.4, 
                0, 
                2 * Math.PI
              );
              ctx.fill();
              ctx.shadowBlur = 0; // Reset shadow
            }
          }
        }
      }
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