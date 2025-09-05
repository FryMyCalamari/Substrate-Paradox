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
    if (!canvasRef.current || !particleLife || !isRunning) {
      animationFrameRef.current = requestAnimationFrame(animate);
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

    // Clear canvas with black background
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);

    // Draw environment first (terrain)
    const environment = particleLife.getEnvironment();
    const terrainData = new ImageData(width, height);
    
    for (let y = 0; y < height; y += 4) { // Sample every 4 pixels for performance
      for (let x = 0; x < width; x += 4) {
        const cell = environment.getCell(x, y);
        const isLand = cell.type === 'land';
        
        // Fill 4x4 block
        for (let dy = 0; dy < 4 && y + dy < height; dy++) {
          for (let dx = 0; dx < 4 && x + dx < width; dx++) {
            const i = ((y + dy) * width + (x + dx)) * 4;
            if (isLand) {
              terrainData.data[i] = 40;     // R - brown land
              terrainData.data[i + 1] = 30; // G
              terrainData.data[i + 2] = 15; // B
            } else {
              terrainData.data[i] = 0;      // R - dark blue water
              terrainData.data[i + 1] = 20; // G
              terrainData.data[i + 2] = 60; // B
            }
            terrainData.data[i + 3] = 255; // Alpha
          }
        }
      }
    }
    ctx.putImageData(terrainData, 0, 0);
    
    // Draw Lenia organisms as semi-transparent cellular patterns
    const leniaOrganisms = particleLife.getLeniaOrganisms();
    for (const lenia of leniaOrganisms) {
      const centerX = lenia.position.x;
      const centerY = lenia.position.y;
      const radius = lenia.radius;
      
      // Draw as a translucent cellular blob
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = '#00ffff'; // Cyan for Lenia
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, 2 * Math.PI);
      ctx.fill();
      
      // Draw cellular pattern details
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * 2 * Math.PI;
        const x = centerX + Math.cos(angle) * radius * 0.6;
        const y = centerY + Math.sin(angle) * radius * 0.6;
        ctx.beginPath();
        ctx.arc(x, y, radius * 0.2, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.globalAlpha = 1.0; // Reset alpha
    }

    // Draw particles/atoms with maximum performance
    const atoms = particleLife.getAtoms();
    const colors = particleLife.getColors();
    
    for (let i = 0; i < atoms.length; i++) {
      const atom = atoms[i];
      const x = atom[0];
      const y = atom[1];
      const colorIndex = atom[4];
      const color = colors[colorIndex] || 'white';
      
      // Draw as small squares for maximum performance
      ctx.fillStyle = color;
      const radius = settings.atomRadius;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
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