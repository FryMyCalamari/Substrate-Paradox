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

  const width = 960;  // 20% larger for more space
  const height = 720; // 20% larger for more space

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

  // Color mapping for CSS color names to RGB values
  const colorMap = useRef<{[key: string]: [number, number, number]}>({
    'green': [0, 255, 0],
    'red': [255, 0, 0], 
    'orange': [255, 165, 0],
    'cyan': [0, 255, 255],
    'magenta': [255, 0, 255],
    'yellow': [255, 255, 0],
    'white': [255, 255, 255],
    'blue': [0, 0, 255],
    'purple': [128, 0, 128],
    'lime': [0, 255, 0],
    'pink': [255, 192, 203]
  });

  const getRGBFromColor = useCallback((color: string): [number, number, number] => {
    // Handle hex colors
    if (color.startsWith('#')) {
      const r = parseInt(color.slice(1, 3), 16);
      const g = parseInt(color.slice(3, 5), 16);
      const b = parseInt(color.slice(5, 7), 16);
      return [r, g, b];
    }
    // Handle CSS color names
    return colorMap.current[color] || [255, 255, 255];
  }, []);

  const animate = useCallback((currentTime: number) => {
    if (!canvasRef.current || !particleLife) {
      animationFrameRef.current = requestAnimationFrame(animate);
      return;
    }

    // Smooth frame rate limiting for consistent performance
    const targetFPS = 60;
    const targetFrameTime = 1000 / targetFPS;
    const timeSinceLastFrame = currentTime - lastTimeRef.current;
    
    if (timeSinceLastFrame < targetFrameTime * 0.95) {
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
      // Render terrain
      const environment = particleLife.getEnvironment();
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const pixelIndex = (y * width + x) * 4;
          const cell = environment.getCell(x, y);
          const noiseX = Math.sin(x * 0.05) * Math.cos(y * 0.05);
          const noiseY = Math.cos(x * 0.03) * Math.sin(y * 0.07);
          const noise = (noiseX + noiseY) * 0.5;
          
          if (cell.type === 'land') {
            // Land: subtle green - slightly lighter than before
            const variation = Math.floor(noise * 8);
            buffer[pixelIndex] = 80 + variation;
            buffer[pixelIndex + 1] = 100 + variation;
            buffer[pixelIndex + 2] = 85 + variation;
          } else {
            // Water: subtle blue - slightly lighter than before
            const variation = Math.floor(noise * 8);
            buffer[pixelIndex] = 70 + variation;
            buffer[pixelIndex + 1] = 85 + variation;
            buffer[pixelIndex + 2] = 110 - variation;
          }
          buffer[pixelIndex + 3] = 255;
        }
      }

      // FAST particle rendering with ImageData - SMOOTH CIRCLES
      const atoms = particleLife.getAtoms();
      const colors = particleLife.getColors();
      const colorSizes = particleLife.getColorSizes();
      const colorAlphas = particleLife.getColorAlphas();
      
      for (let i = 0; i < atoms.length; i++) {
        const atom = atoms[i];
        const centerX = Math.floor(atom[0]);
        const centerY = Math.floor(atom[1]);
        const colorIndex = atom[6]; // Color now at index 6
        
        if (centerX >= 0 && centerX < width && centerY >= 0 && centerY < height) {
          const color = colors[colorIndex] || 'white'; // Safety fallback
          const [r, g, b] = getRGBFromColor(color);
          const baseSize = colorSizes[colorIndex] || 4; // Base color-specific size
          const radius = baseSize * (settings.atomRadius / 3); // Scale by atom radius slider
          const baseAlpha = colorAlphas[colorIndex] || 1.0; // Use color-specific transparency
          
          // Draw smooth anti-aliased circle
          for (let dy = -radius - 1; dy <= radius + 1; dy++) {
            for (let dx = -radius - 1; dx <= radius + 1; dx++) {
              const px = centerX + dx;
              const py = centerY + dy;
              if (px >= 0 && px < width && py >= 0 && py < height) {
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist <= radius + 0.5) {
                  const pixelIndex = (py * width + px) * 4;
                  
                  // Anti-aliasing: smooth edge falloff with transparency
                  let alpha = baseAlpha; // Start with color-specific transparency
                  if (dist > radius - 0.5) {
                    alpha *= Math.max(0, radius + 0.5 - dist); // Anti-aliasing
                  }
                  
                  // Blend with existing pixel for smooth rendering
                  const currentR = buffer[pixelIndex];
                  const currentG = buffer[pixelIndex + 1];
                  const currentB = buffer[pixelIndex + 2];
                  
                  buffer[pixelIndex] = Math.floor(currentR * (1 - alpha) + r * alpha);
                  buffer[pixelIndex + 1] = Math.floor(currentG * (1 - alpha) + g * alpha);
                  buffer[pixelIndex + 2] = Math.floor(currentB * (1 - alpha) + b * alpha);
                  buffer[pixelIndex + 3] = 255;
                }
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

    const deltaTime = Math.min((currentTime - lastTimeRef.current) / 1000, 1/30); // Cap at 30fps equivalent
    lastTimeRef.current = currentTime;

    // Smooth simulation updates
    particleLife.update(deltaTime * 0.8); // Slightly slower for smoother movement

    // ULTRA-FAST rendering with ImageData batching
    // Draw environment with organic connected terrain
    const environment = particleLife.getEnvironment();
    
    // Render each pixel based on actual cell type with subtle organic variation
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const pixelIndex = (y * width + x) * 4;
        
        // Sample cell type at this exact location
        const cell = environment.getCell(x, y);
        
        // Add subtle organic variation using noise pattern (no visible circles)
        const noiseX = Math.sin(x * 0.05) * Math.cos(y * 0.05);
        const noiseY = Math.cos(x * 0.03) * Math.sin(y * 0.07);
        const noise = (noiseX + noiseY) * 0.5; // -1 to 1
        
        // Apply color based on cell type with subtle variation
        if (cell.type === 'land') {
          // Land: subtle green - slightly lighter than before
          const variation = Math.floor(noise * 8);
          buffer[pixelIndex] = 80 + variation;      // R
          buffer[pixelIndex + 1] = 100 + variation; // G  
          buffer[pixelIndex + 2] = 85 + variation;  // B
        } else {
          // Water: subtle blue - slightly lighter than before
          const variation = Math.floor(noise * 8);
          buffer[pixelIndex] = 70 + variation;      // R
          buffer[pixelIndex + 1] = 85 + variation;  // G
          buffer[pixelIndex + 2] = 110 - variation; // B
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

    // BATCH render all particles to ImageData buffer - ULTRA FAST SMOOTH CIRCLES!
    const atoms = particleLife.getAtoms();
    const colors = particleLife.getColors();
    const colorSizes = particleLife.getColorSizes();
    const colorAlphas = particleLife.getColorAlphas();
    
    for (let i = 0; i < atoms.length; i++) {
      const atom = atoms[i];
      const centerX = Math.floor(atom[0]);
      const centerY = Math.floor(atom[1]);
      const colorIndex = atom[6]; // Color now at index 6
      
      if (centerX >= 0 && centerX < width && centerY >= 0 && centerY < height) {
        const color = colors[colorIndex] || 'white'; // Safety fallback
        const [r, g, b] = getRGBFromColor(color);
        const baseSize = colorSizes[colorIndex] || 4; // Base color-specific size
        const radius = baseSize * (settings.atomRadius / 3); // Scale by atom radius slider
        const baseAlpha = colorAlphas[colorIndex] || 1.0; // Use color-specific transparency
        
        // Draw smooth anti-aliased circle - PERFECT CIRCLES!
        for (let dy = -radius - 1; dy <= radius + 1; dy++) {
          for (let dx = -radius - 1; dx <= radius + 1; dx++) {
            const px = centerX + dx;
            const py = centerY + dy;
            if (px >= 0 && px < width && py >= 0 && py < height) {
              const dist = Math.sqrt(dx * dx + dy * dy);
              if (dist <= radius + 0.5) {
                const pixelIndex = (py * width + px) * 4;
                
                // Perfect anti-aliasing for smooth circles with transparency
                let alpha = baseAlpha; // Start with color-specific transparency
                if (dist > radius - 0.5) {
                  alpha *= Math.max(0, radius + 0.5 - dist); // Anti-aliasing
                }
                
                // Smooth blending with existing content
                const currentR = buffer[pixelIndex];
                const currentG = buffer[pixelIndex + 1];
                const currentB = buffer[pixelIndex + 2];
                
                buffer[pixelIndex] = Math.floor(currentR * (1 - alpha) + r * alpha);
                buffer[pixelIndex + 1] = Math.floor(currentG * (1 - alpha) + g * alpha);
                buffer[pixelIndex + 2] = Math.floor(currentB * (1 - alpha) + b * alpha);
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