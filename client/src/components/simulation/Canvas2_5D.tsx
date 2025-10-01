import React, { useRef, useEffect, useCallback } from 'react';
import { useParticleLife } from '../../lib/stores/useParticleLife';

export const Canvas2_5D: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number>();
  const lastFrameTimeRef = useRef<number>(0);
  const { particleLife, isRunning, settings } = useParticleLife();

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
        
        const tileX = centerX + iso.x * 0.8;  // Larger scale to fill window
        const tileY = centerY + iso.y * 0.8;
        
        const tileSize = 44;
        
        if (cell.type === 'land') {
          // 3D land tile with raised edges
          // Base layer (darker)
          ctx.fillStyle = '#16a34a';
          ctx.fillRect(tileX - tileSize/2, tileY - tileSize/2, tileSize, tileSize);
          
          // Top surface (lighter, slightly inset for 3D effect)
          ctx.fillStyle = '#4ade80';
          ctx.fillRect(tileX - tileSize/2 + 2, tileY - tileSize/2 + 2, tileSize - 4, tileSize - 4);
          
          // Highlight edge (top-left)
          ctx.fillStyle = '#86efac';
          ctx.fillRect(tileX - tileSize/2 + 2, tileY - tileSize/2 + 2, tileSize - 4, 2);
          ctx.fillRect(tileX - tileSize/2 + 2, tileY - tileSize/2 + 2, 2, tileSize - 4);
          
          // Border
          ctx.strokeStyle = '#22c55e';
          ctx.lineWidth = 1;
          ctx.strokeRect(tileX - tileSize/2, tileY - tileSize/2, tileSize, tileSize);
        } else {
          // 3D water tile with ripple effect
          // Deep water base
          ctx.fillStyle = '#1e3a8a';
          ctx.fillRect(tileX - tileSize/2, tileY - tileSize/2, tileSize, tileSize);
          
          // Water surface (animated ripples would go here)
          ctx.fillStyle = '#1e40af';
          ctx.fillRect(tileX - tileSize/2 + 3, tileY - tileSize/2 + 3, tileSize - 6, tileSize - 6);
          
          // Highlight (light reflection)
          ctx.fillStyle = '#3b82f6';
          ctx.globalAlpha = 0.4;
          ctx.fillRect(tileX - tileSize/2 + 4, tileY - tileSize/2 + 4, tileSize/3, 2);
          ctx.globalAlpha = 1.0;
          
          // Border
          ctx.strokeStyle = '#1d4ed8';
          ctx.lineWidth = 1;
          ctx.strokeRect(tileX - tileSize/2, tileY - tileSize/2, tileSize, tileSize);
        }
      }
    }
    
    ctx.globalAlpha = 1.0;

    // Draw 3D box: tile floor (BACK) + glass rim (FRONT toward viewer) + 4 Z-axis corner lines
    const worldScale = 0.8;
    const zDepth = 50; // Z-axis depth coming toward viewer
    const tileSize = 44;
    const halfTile = tileSize / 2;
    
    // Tile floor OUTER corners (BACK panel) - to the edges of the corner tiles
    // Corner tiles are at (0,0), (900,0), (0,660), (900,660)
    // Outer edges are at tile center +/- halfTile
    const topLeftTile = to2_5D(0 - halfTile - 480, 0 - halfTile - 360);
    const topRightTile = to2_5D(900 + halfTile - 480, 0 - halfTile - 360);
    const bottomLeftTile = to2_5D(0 - halfTile - 480, 660 + halfTile - 360);
    const bottomRightTile = to2_5D(900 + halfTile - 480, 660 + halfTile - 360);
    
    const backTopLeft = { 
      x: centerX + topLeftTile.x * worldScale, 
      y: centerY + topLeftTile.y * worldScale 
    };
    const backTopRight = { 
      x: centerX + topRightTile.x * worldScale, 
      y: centerY + topRightTile.y * worldScale 
    };
    const backBottomLeft = { 
      x: centerX + bottomLeftTile.x * worldScale, 
      y: centerY + bottomLeftTile.y * worldScale 
    };
    const backBottomRight = { 
      x: centerX + bottomRightTile.x * worldScale, 
      y: centerY + bottomRightTile.y * worldScale 
    };
    
    // Glass rim corners (FRONT toward viewer) - match ACTUAL particle boundaries
    // Particles bounded: X: 60 to 900, Y: 60 to 660 (not 0 to 960, 0 to 720!)
    // So the front rim should match (60, 60) to (900, 660) + tile offset
    const particleTopLeftTile = to2_5D(60 - halfTile - 480, 60 - halfTile - 360);
    const particleTopRightTile = to2_5D(900 + halfTile - 480, 60 - halfTile - 360);
    const particleBottomLeftTile = to2_5D(60 - halfTile - 480, 660 + halfTile - 360);
    const particleBottomRightTile = to2_5D(900 + halfTile - 480, 660 + halfTile - 360);
    
    const frontTopLeft = { 
      x: centerX + particleTopLeftTile.x * worldScale, 
      y: centerY + particleTopLeftTile.y * worldScale + zDepth 
    };
    const frontTopRight = { 
      x: centerX + particleTopRightTile.x * worldScale, 
      y: centerY + particleTopRightTile.y * worldScale + zDepth 
    };
    const frontBottomLeft = { 
      x: centerX + particleBottomLeftTile.x * worldScale, 
      y: centerY + particleBottomLeftTile.y * worldScale + zDepth 
    };
    const frontBottomRight = { 
      x: centerX + particleBottomRightTile.x * worldScale, 
      y: centerY + particleBottomRightTile.y * worldScale + zDepth 
    };
    
    // Draw the glass rectangle (FRONT rim - particle boundary)
    ctx.strokeStyle = 'rgba(120, 140, 180, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(frontBottomLeft.x, frontBottomLeft.y);
    ctx.lineTo(frontBottomRight.x, frontBottomRight.y);
    ctx.lineTo(frontTopRight.x, frontTopRight.y);
    ctx.lineTo(frontTopLeft.x, frontTopLeft.y);
    ctx.closePath();
    ctx.stroke();
    
    // Draw 4 Z-axis corner lines (connecting back tile floor to front glass rim)
    ctx.strokeStyle = 'rgba(120, 140, 180, 0.4)';
    ctx.lineWidth = 2;
    
    // Bottom-left Z-axis line
    ctx.beginPath();
    ctx.moveTo(backBottomLeft.x, backBottomLeft.y);
    ctx.lineTo(frontBottomLeft.x, frontBottomLeft.y);
    ctx.stroke();
    
    // Bottom-right Z-axis line
    ctx.beginPath();
    ctx.moveTo(backBottomRight.x, backBottomRight.y);
    ctx.lineTo(frontBottomRight.x, frontBottomRight.y);
    ctx.stroke();
    
    // Top-left Z-axis line
    ctx.beginPath();
    ctx.moveTo(backTopLeft.x, backTopLeft.y);
    ctx.lineTo(frontTopLeft.x, frontTopLeft.y);
    ctx.stroke();
    
    // Top-right Z-axis line
    ctx.beginPath();
    ctx.moveTo(backTopRight.x, backTopRight.y);
    ctx.lineTo(frontTopRight.x, frontTopRight.y);
    ctx.stroke();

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
      
      const screenX = centerX + iso.x * 0.8;  // Larger scale to fill window
      const screenY = centerY + iso.y * 0.8;
      
      // Skip if off-screen (performance optimization)
      if (screenX < -50 || screenX > canvas.width + 50 || 
          screenY < -50 || screenY > canvas.height + 50) return;
      
      // Get terrain type for bounce effect
      const terrainX = Math.floor(atom[0]);
      const terrainY = Math.floor(atom[1]);
      let terrainCell;
      try {
        terrainCell = environment.getCell(terrainX, terrainY);
      } catch {
        terrainCell = { type: 'land' };
      }
      
      // Calculate bounce height based on velocity and terrain
      const vx = atom[2] || 0;
      const vy = atom[3] || 0;
      const speed = Math.sqrt(vx * vx + vy * vy);
      
      // Bounce effect - particles bounce higher on land, damped on water
      let bounceHeight = 0;
      if (terrainCell.type === 'land') {
        // Land: crisp bounce, shows height clearly
        bounceHeight = Math.min(speed * 8, 20); // More visible bounce
      } else {
        // Water: damped bounce, particles sink slightly
        bounceHeight = Math.min(speed * 3, 8) - 2; // Smaller bounce, slight sink
      }
      
      const particleY = screenY - bounceHeight;
      
      // Use atom radius from settings
      const particleRadius = settings.atomRadius;
      const shadowRadius = particleRadius * 0.6;
      
      // Draw shadow (on terrain surface)
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(screenX + 1, screenY + 1, shadowRadius, 0, Math.PI * 2);
      ctx.fill();
      
      // Draw main particle sphere
      ctx.globalAlpha = 1.0;
      
      // Main sphere
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(screenX, particleY, particleRadius, 0, Math.PI * 2);
      ctx.fill();
      
      // Add highlight for 3D sphere effect
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.arc(screenX - particleRadius * 0.3, particleY - particleRadius * 0.3, particleRadius * 0.4, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.globalAlpha = 1.0;
    });
    
    // Draw 3D axis labels (X, Y, Z)
    const axisOriginX = 80;
    const axisOriginY = canvas.height - 80;
    const axisLength = 50;
    
    // X axis (Red) - pointing right
    ctx.strokeStyle = '#ff4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(axisOriginX, axisOriginY);
    ctx.lineTo(axisOriginX + axisLength, axisOriginY);
    ctx.stroke();
    
    // Arrow head for X
    ctx.fillStyle = '#ff4444';
    ctx.beginPath();
    ctx.moveTo(axisOriginX + axisLength, axisOriginY);
    ctx.lineTo(axisOriginX + axisLength - 8, axisOriginY - 4);
    ctx.lineTo(axisOriginX + axisLength - 8, axisOriginY + 4);
    ctx.closePath();
    ctx.fill();
    
    // X label
    ctx.font = 'bold 16px Arial';
    ctx.fillStyle = '#ff4444';
    ctx.fillText('X', axisOriginX + axisLength + 12, axisOriginY + 5);
    
    // Y axis (Green) - pointing up
    ctx.strokeStyle = '#44ff44';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(axisOriginX, axisOriginY);
    ctx.lineTo(axisOriginX, axisOriginY - axisLength);
    ctx.stroke();
    
    // Arrow head for Y
    ctx.fillStyle = '#44ff44';
    ctx.beginPath();
    ctx.moveTo(axisOriginX, axisOriginY - axisLength);
    ctx.lineTo(axisOriginX - 4, axisOriginY - axisLength + 8);
    ctx.lineTo(axisOriginX + 4, axisOriginY - axisLength + 8);
    ctx.closePath();
    ctx.fill();
    
    // Y label
    ctx.font = 'bold 16px Arial';
    ctx.fillStyle = '#44ff44';
    ctx.fillText('Y', axisOriginX - 5, axisOriginY - axisLength - 10);
    
    // Z axis (Blue) - pointing up-right (into screen metaphorically, but shown as height)
    ctx.strokeStyle = '#4444ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(axisOriginX, axisOriginY);
    ctx.lineTo(axisOriginX + axisLength * 0.5, axisOriginY - axisLength * 0.7);
    ctx.stroke();
    
    // Arrow head for Z
    ctx.fillStyle = '#4444ff';
    ctx.beginPath();
    ctx.moveTo(axisOriginX + axisLength * 0.5, axisOriginY - axisLength * 0.7);
    ctx.lineTo(axisOriginX + axisLength * 0.5 - 6, axisOriginY - axisLength * 0.7 + 7);
    ctx.lineTo(axisOriginX + axisLength * 0.5 + 3, axisOriginY - axisLength * 0.7 + 4);
    ctx.closePath();
    ctx.fill();
    
    // Z label
    ctx.font = 'bold 16px Arial';
    ctx.fillStyle = '#4444ff';
    ctx.fillText('Z', axisOriginX + axisLength * 0.5 + 8, axisOriginY - axisLength * 0.7 - 5);

  }, [particleLife, settings.atomRadius]);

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
    <div className="w-full h-full bg-black relative flex items-center justify-center">
      <canvas
        ref={canvasRef}
        width={1152}  // 44% larger (was 800, now 1152)
        height={864}  // 44% larger (was 600, now 864)
        className="max-w-full max-h-full"
        style={{ imageRendering: 'crisp-edges' }}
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