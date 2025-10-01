import React, { useRef, useEffect, useCallback } from 'react';
import { useParticleLife } from '../../lib/stores/useParticleLife';

export const Canvas2_5D: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number>();
  const lastFrameTimeRef = useRef<number>(0);
  const { particleLife, isRunning } = useParticleLife();

  // Straight top-down view with slight perspective depth
  const to2_5D = (x: number, y: number) => {
    // Simple orthographic top-down view - no diagonal tilt!
    return { 
      x: x,           // Direct X mapping (no rotation)
      y: y * 0.95     // Slight Y compression for subtle depth
    };
  };

  // Separate function just for rendering (no simulation update)
  const renderFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !particleLife) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Get data from simulation
    const atoms = particleLife.getAtoms();
    const colors = particleLife.getColors();
    const environment = particleLife.getEnvironment();

    // Center offset for canvas
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;

    // Draw terrain first (straight grid tiles) - with safety checks
    ctx.globalAlpha = 0.6;
    for (let x = 0; x < 960; x += 60) {  // 20% larger world
      for (let y = 0; y < 720; y += 60) {  // 20% larger world
        let cell;
        try {
          cell = environment.getCell(x, y);
        } catch (error) {
          // Default to water if getCell fails
          cell = { type: 'water' };
        }
        
        const iso = to2_5D(x - 480, y - 360);  // Updated center for 960x720
        
        // Safety check for NaN coordinates
        if (!isFinite(iso.x) || !isFinite(iso.y)) continue;
        
        const tileX = centerX + iso.x * 0.65;  // Slightly larger scale
        const tileY = centerY + iso.y * 0.65;
        
        // Draw straight square tile (top-down view)
        ctx.fillStyle = cell.type === 'land' ? '#4ade80' : '#1e40af';
        ctx.fillRect(tileX - 18, tileY - 18, 36, 36);  // Square tiles
        
        // Add border for definition
        ctx.strokeStyle = cell.type === 'land' ? '#22c55e' : '#1d4ed8';
        ctx.lineWidth = 1;
        ctx.strokeRect(tileX - 18, tileY - 18, 36, 36);
      }
    }

    // Draw particles
    ctx.globalAlpha = 1.0;
    const colorMap: {[key: string]: string} = {
      'green': '#00ff00',
      'red': '#ff0000',
      'orange': '#ffa500',
      'cyan': '#00ffff',
      'magenta': '#ff00ff',
      'yellow': '#ffff00',
      'white': '#ffffff'
    };

    atoms.forEach((atom, index) => {
      // Safety check for valid atom data
      if (!atom || atom.length < 5) return;
      if (!isFinite(atom[0]) || !isFinite(atom[1])) return;
      
      const colorIndex = atom[4];
      const colorName = colors[colorIndex] || 'white';
      const color = colorMap[colorName] || '#ffffff';
      
      // Transform 2D coordinates to 2.5D
      const iso = to2_5D(atom[0] - 480, atom[1] - 360);  // Updated center for 960x720
      
      // Skip if coordinates are invalid
      if (!isFinite(iso.x) || !isFinite(iso.y)) return;
      
      const screenX = centerX + iso.x * 0.65;  // Slightly larger scale
      const screenY = centerY + iso.y * 0.65;
      
      // Skip if off-screen (performance optimization)
      if (screenX < -50 || screenX > canvas.width + 50 || 
          screenY < -50 || screenY > canvas.height + 50) return;
      
      // Add some "height" variation for depth
      const height = (index % 10) * 0.5; // Small height differences
      const particleY = screenY - height * 2; // Particles slightly above terrain
      
      // Draw shadow first (on terrain level)
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(screenX + 1, screenY + 1, 2, 0, Math.PI * 2);
      ctx.fill();
      
      // Draw main particle with depth effect
      ctx.globalAlpha = 1.0;
      
      // Main particle
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(screenX, particleY, 4, 0, Math.PI * 2);
      ctx.fill();
      
      // Add highlight for 3D effect
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.arc(screenX - 1, particleY - 1, 1.5, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.globalAlpha = 1.0;
    });

  }, [particleLife]);

  const render = useCallback((currentTime: number = 0) => {
    if (!isRunning) return; // Don't continue animation if paused
    
    // Limit to 15 FPS for smooth but slow motion  
    const targetFPS = 15;
    const frameInterval = 1000 / targetFPS;
    
    if (currentTime - lastFrameTimeRef.current < frameInterval) {
      animationFrameRef.current = requestAnimationFrame(render);
      return;
    }
    lastFrameTimeRef.current = currentTime;

    // Update simulation only when running - use actual timeScale setting
    if (particleLife) {
      const { settings } = useParticleLife.getState();
      const slowFactor = 0.05; // Apply additional slowdown for 2.5D visibility
      particleLife.update(settings.timeScale * slowFactor);
    }
    
    // Render the frame
    renderFrame();
    
    // Continue animation loop
    animationFrameRef.current = requestAnimationFrame(render);
  }, [particleLife, isRunning, renderFrame]);

  // Start/stop animation loop
  useEffect(() => {
    if (isRunning) {
      animationFrameRef.current = requestAnimationFrame(render);
    } else {
      // Cancel any running animation
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = undefined;
      }
      // Render once when paused (without updating simulation)
      renderFrame();
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isRunning, render]);

  // Initial render
  useEffect(() => {
    renderFrame();
  }, [renderFrame]);

  // Initialize simulation
  useEffect(() => {
    const { initialize } = useParticleLife.getState();
    initialize(960, 720);  // 20% larger world space
  }, []);

  return (
    <div className="w-full h-full bg-black relative">
      <canvas
        ref={canvasRef}
        width={960}  // 20% larger
        height={720} // 20% larger
        className="w-full h-full object-contain"
        style={{ imageRendering: 'pixelated' }}
      />
      
      {/* Simple info */}
      <div className="absolute bottom-4 right-4 bg-black/80 backdrop-blur-sm rounded-lg p-2 text-white text-xs">
        <h4 className="font-semibold text-blue-400 mb-1">
          🎮 2.5D Canvas
        </h4>
        <p>Fast & smooth!</p>
      </div>
    </div>
  );
};