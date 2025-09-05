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
    
    // Draw ORGANIC Lenia with proper interactions - NO SQUARES
    const leniaOrganisms = particleLife.getLeniaOrganisms();
    for (const lenia of leniaOrganisms) {
      const centerX = lenia.position.x;
      const centerY = lenia.position.y;
      const fieldData = lenia.getFieldData();
      const fieldSize = fieldData.size;
      const field = fieldData.data;
      
      if (!field || fieldSize <= 0) continue;
      
      ctx.save();
      
      // Efficient organic rendering - sample field at strategic points
      const cellSize = 1.5; // Size of each field cell in pixels
      const halfSize = fieldSize * cellSize * 0.5;
      
      // Draw cells as organic dots/circles (no squares)
      for (let fy = 0; fy < fieldSize; fy++) {
        for (let fx = 0; fx < fieldSize; fx++) {
          const intensity = field[fy * fieldSize + fx];
          
          if (intensity > 0.05) { // Only draw significant cells
            const worldX = centerX - halfSize + fx * cellSize;
            const worldY = centerY - halfSize + fy * cellSize;
            
            // Organic color based on intensity and position
            const normalizedIntensity = Math.min(1, intensity);
            let r, g, b, alpha;
            
            if (normalizedIntensity < 0.3) {
              // Low activity - blue tones
              r = 50;
              g = 100 + normalizedIntensity * 100;
              b = 200 + normalizedIntensity * 55;
              alpha = normalizedIntensity * 2;
            } else if (normalizedIntensity < 0.7) {
              // Medium activity - green/yellow
              const t = (normalizedIntensity - 0.3) / 0.4;
              r = 100 + t * 155;
              g = 200 + t * 55;
              b = 150 - t * 100;
              alpha = 0.6 + t * 0.4;
            } else {
              // High activity - bright yellow/white (like reference)
              const t = (normalizedIntensity - 0.7) / 0.3;
              r = 255;
              g = 255;
              b = 200 + t * 55;
              alpha = 1.0;
            }
            
            // Draw as small organic circles (not squares!)
            ctx.fillStyle = `rgba(${Math.floor(r)}, ${Math.floor(g)}, ${Math.floor(b)}, ${alpha})`;
            ctx.beginPath();
            ctx.arc(worldX, worldY, cellSize * (0.7 + intensity * 0.8), 0, Math.PI * 2);
            ctx.fill();
            
            // Add glow for high intensity
            if (intensity > 0.6) {
              ctx.fillStyle = `rgba(255, 255, 255, ${(intensity - 0.6) * 0.5})`;
              ctx.beginPath();
              ctx.arc(worldX, worldY, cellSize * 0.5, 0, Math.PI * 2);
              ctx.fill();
            }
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