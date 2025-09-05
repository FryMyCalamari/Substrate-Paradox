import React, { useRef, useEffect, useCallback } from 'react';
import { ParticleLife, ParticleLifeSettings } from '../../lib/simulation/ParticleLife';

interface ParticleLifeCanvasProps {
  width: number;
  height: number;
  settings: ParticleLifeSettings;
  onSettingsChange: (settings: Partial<ParticleLifeSettings>) => void;
}

export const ParticleLifeCanvas: React.FC<ParticleLifeCanvasProps> = ({
  width,
  height,
  settings,
  onSettingsChange
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particleLifeRef = useRef<ParticleLife | null>(null);
  const animationFrameRef = useRef<number>();
  const lastTimeRef = useRef<number>(0);

  // Initialize particle life simulation
  useEffect(() => {
    if (canvasRef.current) {
      particleLifeRef.current = new ParticleLife(width, height, settings);
    }
  }, [width, height]);

  // Update settings when they change
  useEffect(() => {
    if (particleLifeRef.current) {
      particleLifeRef.current.updateSettings(settings);
    }
  }, [settings]);

  // Animation loop
  const animate = useCallback((currentTime: number) => {
    if (!canvasRef.current || !particleLifeRef.current) return;

    const deltaTime = currentTime - lastTimeRef.current;
    lastTimeRef.current = currentTime;

    // Update simulation
    particleLifeRef.current.update(deltaTime / 1000); // Convert to seconds

    // Render
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear canvas
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);

    // Draw atoms
    const atoms = particleLifeRef.current.getAtoms();
    const colors = particleLifeRef.current.getColors();
    
    for (const atom of atoms) {
      const x = atom[0];
      const y = atom[1];
      const colorIndex = atom[4];
      const color = colors[colorIndex] || 'white';
      
      // Draw as small square (most performant)
      ctx.fillStyle = color;
      const radius = settings.atomRadius;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }

    // Continue animation
    animationFrameRef.current = requestAnimationFrame(animate);
  }, [width, height, settings.atomRadius]);

  // Start animation when component mounts
  useEffect(() => {
    animationFrameRef.current = requestAnimationFrame(animate);
    
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [animate]);

  // Handle mouse clicks for pulse effect
  const handleClick = useCallback((event: React.MouseEvent<HTMLCanvasElement>) => {
    if (!particleLifeRef.current || !canvasRef.current) return;
    
    const rect = canvasRef.current.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    
    const strength = event.shiftKey ? -10 : 10; // Negative for repulsion with shift
    particleLifeRef.current.addPulse(x, y, strength);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      onClick={handleClick}
      style={{
        border: '1px solid #333',
        cursor: 'crosshair',
        backgroundColor: '#000'
      }}
    />
  );
};