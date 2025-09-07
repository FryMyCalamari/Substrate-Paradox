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

  // ULTRA-FAST ImageData buffer for batch rendering
  const imageDataRef = useRef<ImageData | null>(null);
  const bufferRef = useRef<Uint8ClampedArray | null>(null);

  const animate = useCallback((currentTime: number) => {
    if (!canvasRef.current || !particleLife) {
      animationFrameRef.current = requestAnimationFrame(animate);
      return;
    }
    
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Initialize ImageData buffer once
    if (!imageDataRef.current) {
      imageDataRef.current = ctx.createImageData(width, height);
      bufferRef.current = imageDataRef.current.data;
    }

    const buffer = bufferRef.current!;
    const imageData = imageDataRef.current!;

    if (!isRunning) {
      // Still render but don't update physics when paused - FAST VERSION
      // Clear buffer to black
      for (let i = 0; i < buffer.length; i += 4) {
        buffer[i] = 0;     // R
        buffer[i + 1] = 0; // G  
        buffer[i + 2] = 0; // B
        buffer[i + 3] = 255; // A
      }

      // FAST particle rendering with ImageData
      const atoms = particleLife.getAtoms();
      const colors = particleLife.getColors();
      
      for (let i = 0; i < atoms.length; i++) {
        const atom = atoms[i];
        const x = Math.floor(atom[0]);
        const y = Math.floor(atom[1]);
        const colorIndex = atom[4];
        
        if (x >= 0 && x < width && y >= 0 && y < height) {
          const pixelIndex = (y * width + x) * 4;
          const color = colors[colorIndex];
          
          // Parse hex color to RGB
          const r = parseInt(color.slice(1, 3), 16);
          const g = parseInt(color.slice(3, 5), 16);
          const b = parseInt(color.slice(5, 7), 16);
          
          // Draw 2x2 particle for visibility
          for (let dy = 0; dy < 2; dy++) {
            for (let dx = 0; dx < 2; dx++) {
              const px = x + dx;
              const py = y + dy;
              if (px < width && py < height) {
                const idx = (py * width + px) * 4;
                buffer[idx] = r;
                buffer[idx + 1] = g;
                buffer[idx + 2] = b;
                buffer[idx + 3] = 255;
              }
            }
          }
        }
      }
      
      // Single putImageData call - MASSIVE performance boost!
      ctx.putImageData(imageData, 0, 0);
      animationFrameRef.current = requestAnimationFrame(animate);
      return;
    }

    const deltaTime = (currentTime - lastTimeRef.current) / 1000;
    lastTimeRef.current = currentTime;

    // Update simulation
    particleLife.update(deltaTime);

    // ULTRA-FAST rendering with ImageData batching
    // Clear buffer and draw environment in one pass
    const environment = particleLife.getEnvironment();
    
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const pixelIndex = (y * width + x) * 4;
        
        // Sample environment every 4 pixels for performance
        const cell = environment.getCell(x - (x % 4), y - (y % 4));
        const isLand = cell.type === 'land';
        
        if (isLand) {
          // Land - bright green
          buffer[pixelIndex] = 74;   // R
          buffer[pixelIndex + 1] = 222; // G  
          buffer[pixelIndex + 2] = 128; // B
        } else {
          // Water - dark blue
          buffer[pixelIndex] = 30;  // R
          buffer[pixelIndex + 1] = 64;  // G
          buffer[pixelIndex + 2] = 175; // B
        }
        buffer[pixelIndex + 3] = 255; // Alpha
      }
    }
    
    // BATCH render Lenia organisms directly to ImageData buffer
    const leniaOrganisms = particleLife.getLeniaOrganisms();
    for (const lenia of leniaOrganisms) {
      const centerX = Math.floor(lenia.position.x);
      const centerY = Math.floor(lenia.position.y);
      const fieldData = lenia.getFieldData();
      const fieldSize = fieldData.size;
      const field = fieldData.data;
      
      if (!field || fieldSize <= 0) continue;
      
      const cellSize = 2; // Smaller cells for performance
      const halfSize = fieldSize * cellSize * 0.5;
      
      // Render directly to ImageData buffer - MASSIVE speed boost
      for (let fy = 0; fy < fieldSize; fy += 1) {
        for (let fx = 0; fx < fieldSize; fx += 1) {
          const intensity = field[fy * fieldSize + fx];
          
          if (intensity > 0.15) {
            const worldX = Math.floor(centerX - halfSize + fx * cellSize);
            const worldY = Math.floor(centerY - halfSize + fy * cellSize);
            
            if (worldX >= 0 && worldX < width && worldY >= 0 && worldY < height) {
              // Calculate dynamic color
              const hue = (lenia.age * 30 + fx * 15 + fy * 10) % 360;
              const saturation = 0.7 + intensity * 0.3;
              const lightness = 0.4 + intensity * 0.4;
              
              // Convert HSL to RGB for ImageData
              const c = (1 - Math.abs(2 * lightness - 1)) * saturation;
              const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
              const m = lightness - c / 2;
              
              let r, g, b;
              if (hue < 60) { r = c; g = x; b = 0; }
              else if (hue < 120) { r = x; g = c; b = 0; }
              else if (hue < 180) { r = 0; g = c; b = x; }
              else if (hue < 240) { r = 0; g = x; b = c; }
              else if (hue < 300) { r = x; g = 0; b = c; }
              else { r = c; g = 0; b = x; }
              
              const finalR = Math.floor((r + m) * 255);
              const finalG = Math.floor((g + m) * 255);
              const finalB = Math.floor((b + m) * 255);
              const alpha = Math.floor(intensity * 255);
              
              // Draw 2x2 block for visibility
              for (let dy = 0; dy < 2; dy++) {
                for (let dx = 0; dx < 2; dx++) {
                  const px = worldX + dx;
                  const py = worldY + dy;
                  if (px < width && py < height) {
                    const pixelIndex = (py * width + px) * 4;
                    
                    // Additive blending for glow effect
                    buffer[pixelIndex] = Math.min(255, buffer[pixelIndex] + finalR);
                    buffer[pixelIndex + 1] = Math.min(255, buffer[pixelIndex + 1] + finalG);
                    buffer[pixelIndex + 2] = Math.min(255, buffer[pixelIndex + 2] + finalB);
                    buffer[pixelIndex + 3] = 255;
                  }
                }
              }
            }
          }
        }
      }
    }

    // BATCH render all particles to ImageData buffer - ULTRA FAST!
    const atoms = particleLife.getAtoms();
    const colors = particleLife.getColors();
    
    for (let i = 0; i < atoms.length; i++) {
      const atom = atoms[i];
      const x = Math.floor(atom[0]);
      const y = Math.floor(atom[1]);
      const colorIndex = atom[4];
      
      if (x >= 0 && x < width && y >= 0 && y < height) {
        const color = colors[colorIndex];
        
        // Parse hex color to RGB
        const r = parseInt(color.slice(1, 3), 16);
        const g = parseInt(color.slice(3, 5), 16);
        const b = parseInt(color.slice(5, 7), 16);
        
        // Draw particle as 3x3 block for better visibility
        const radius = settings.atomRadius;
        for (let dy = -radius; dy <= radius; dy++) {
          for (let dx = -radius; dx <= radius; dx++) {
            const px = x + dx;
            const py = y + dy;
            if (px >= 0 && px < width && py >= 0 && py < height) {
              const dist = Math.sqrt(dx * dx + dy * dy);
              if (dist <= radius) {
                const pixelIndex = (py * width + px) * 4;
                const alpha = 1 - (dist / radius) * 0.5; // Soft edges
                
                // Blend with existing pixel
                buffer[pixelIndex] = Math.floor(buffer[pixelIndex] * (1 - alpha) + r * alpha);
                buffer[pixelIndex + 1] = Math.floor(buffer[pixelIndex + 1] * (1 - alpha) + g * alpha);
                buffer[pixelIndex + 2] = Math.floor(buffer[pixelIndex + 2] * (1 - alpha) + b * alpha);
                buffer[pixelIndex + 3] = 255;
              }
            }
          }
        }
      }
    }

    // SINGLE draw call for everything - MASSIVE performance boost!
    ctx.putImageData(imageData, 0, 0);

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