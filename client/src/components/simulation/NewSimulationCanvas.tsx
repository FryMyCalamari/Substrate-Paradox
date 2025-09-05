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
  // Helper function for smooth field sampling  
  const sampleFieldSmooth = useCallback((field: Float32Array, x: number, y: number, fieldSize: number): number => {
    if (x < 0 || y < 0 || x >= fieldSize || y >= fieldSize) return 0;
    
    const x1 = Math.floor(x);
    const y1 = Math.floor(y);
    const x2 = Math.min(fieldSize - 1, x1 + 1);
    const y2 = Math.min(fieldSize - 1, y1 + 1);
    
    const fx = x - x1;
    const fy = y - y1;
    
    const v11 = field[y1 * fieldSize + x1] || 0;
    const v21 = field[y1 * fieldSize + x2] || 0;
    const v12 = field[y2 * fieldSize + x1] || 0;
    const v22 = field[y2 * fieldSize + x2] || 0;
    
    // Bilinear interpolation for smooth values
    const v1 = v11 * (1 - fx) + v21 * fx;
    const v2 = v12 * (1 - fx) + v22 * fx;
    return v1 * (1 - fy) + v2 * fy;
  }, []);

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
    
    // Draw ORGANIC Lenia cellular automata with SMOOTH continuous patterns
    const leniaOrganisms = particleLife.getLeniaOrganisms();
    for (const lenia of leniaOrganisms) {
      const centerX = lenia.position.x;
      const centerY = lenia.position.y;
      const fieldData = lenia.getFieldData();
      const fieldSize = fieldData.size;
      const field = fieldData.data;
      
      ctx.save();
      
      // Create SMOOTH organic rendering using continuous field sampling
      if (!field || fieldSize <= 0) continue;
      
      const renderRadius = Math.max(fieldSize * 1.2, 30); // Ensure minimum visible size
      const resolution = 1.0; // Pixel-perfect sampling for performance
      
      // Sample the field in a continuous, organic way
      for (let dy = -renderRadius; dy <= renderRadius; dy += resolution) {
        for (let dx = -renderRadius; dx <= renderRadius; dx += resolution) {
          const worldX = centerX + dx;
          const worldY = centerY + dy;
          
          // Sample field with smooth interpolation
          const fieldX = ((dx + renderRadius) / (renderRadius * 2)) * (fieldSize - 1);
          const fieldY = ((dy + renderRadius) / (renderRadius * 2)) * (fieldSize - 1);
          
          // Bilinear sampling for smooth field values
          const intensity = sampleFieldSmooth(field, fieldX, fieldY, fieldSize);
          
          if (intensity > 0.015) { // Draw significant cells
            // ORGANIC color mapping like reference images
            const baseHue = (lenia.age * 15 + fieldX * 5 + fieldY * 3) % 360;
            
            let hue, saturation, lightness, alpha;
            
            if (intensity < 0.15) {
              // Edge regions - darker, cooler colors
              hue = (baseHue + 200) % 360; // Blue-purple
              saturation = 70;
              lightness = 25 + intensity * 120;
              alpha = intensity * 3;
            } else if (intensity < 0.4) {
              // Active regions - bright warm colors  
              hue = (baseHue + 45) % 360; // Yellow-orange
              saturation = 90;
              lightness = 45 + intensity * 90;
              alpha = intensity * 2.5;
            } else if (intensity < 0.7) {
              // Core regions - brilliant colors
              hue = baseHue; // Pure hue
              saturation = 95;
              lightness = 60 + intensity * 35;
              alpha = intensity * 2;
            } else {
              // Peak activity - golden highlights (like reference)
              hue = (baseHue + 20) % 360; // Golden tones
              saturation = 100;
              lightness = 75 + intensity * 25;
              alpha = Math.min(1, intensity * 1.8);
            }
            
            // Smooth organic rendering with slight glow
            ctx.fillStyle = `hsla(${hue}, ${saturation}%, ${lightness}%, ${Math.min(alpha, 0.9)})`;
            ctx.fillRect(Math.floor(worldX), Math.floor(worldY), resolution, resolution);
          }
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