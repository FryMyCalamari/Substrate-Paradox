import React, { useRef, useEffect, useMemo, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulation } from '../../lib/stores/useSimulation';
import { useSelectedOrganism } from '../../lib/stores/useSelectedOrganism';
import { GPUSimulationManager } from '../../lib/gpu/GPUSimulationManager';

const SimulationCanvas: React.FC = () => {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const gpuManagerRef = useRef<GPUSimulationManager | null>(null);
  const { gl, camera, raycaster, mouse } = useThree();
  const { setSelectedOrganism } = useSelectedOrganism();
  
  const {
    environment,
    leniaOrganisms,
    particleOrganisms,
    isRunning,
    update,
    settings
  } = useSimulation();

  // Create textures for data visualization (simplified for now)
  const createDataTextures = () => {
    const size = 256; // Simulation grid size
    
    // Environment texture (RGB: R1, R2, landType)
    const envData = new Uint8Array(size * size * 4);
    
    // Organism texture (RGB: lenia, particles, unused)
    const orgData = new Uint8Array(size * size * 4);
    
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = (y * size + x) * 4;
        
        // Environment data
        const envCell = environment.getCell(x, y);
        // Boost resource visibility by clamping to proper range
        envData[i] = Math.floor(Math.min(envCell.resources.R1 * 512, 255)); // R1 - boosted
        envData[i + 1] = Math.floor(Math.min(envCell.resources.R2 * 512, 255)); // R2 - boosted
        envData[i + 2] = envCell.type === 'land' ? 255 : 0; // Land type
        envData[i + 3] = 255; // Alpha
        
        // Organism data
        let leniaValue = 0;
        let particleValue = 0;
        
        // Check for Lenia organisms at this position
        leniaOrganisms.forEach(lenia => {
          const dx = x - lenia.position.x;
          const dy = y - lenia.position.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < lenia.radius) {
            const intensity = lenia.getPatternIntensityAt(x, y);
            leniaValue = Math.max(leniaValue, intensity);
          }
        });
        
        // Check for particle organisms at this position  
        particleOrganisms.forEach(particle => {
          const dx = x - particle.centerOfMass.x;
          const dy = y - particle.centerOfMass.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 15) {
            particleValue = Math.max(particleValue, (15 - dist) / 15);
          }
        });
        
        orgData[i] = Math.floor(leniaValue * 255); // Lenia
        orgData[i + 1] = Math.floor(particleValue * 255); // Particles
        orgData[i + 2] = 0; // Unused
        orgData[i + 3] = 255; // Alpha
      }
    }
    
    // Create textures
    const envTexture = new THREE.DataTexture(envData, size, size, THREE.RGBAFormat);
    envTexture.needsUpdate = true;
    envTexture.minFilter = THREE.LinearFilter;
    envTexture.magFilter = THREE.LinearFilter;
    
    const orgTexture = new THREE.DataTexture(orgData, size, size, THREE.RGBAFormat);
    orgTexture.needsUpdate = true;
    orgTexture.minFilter = THREE.LinearFilter;
    orgTexture.magFilter = THREE.LinearFilter;
    
    return { envTexture, orgTexture };
  };

  // Simplified shader material that works reliably
  const shaderMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uEnvironmentTexture;
        uniform sampler2D uOrganismTexture;
        uniform float uTime;
        varying vec2 vUv;
        
        void main() {
          vec2 coord = vUv;
          
          // Sample environment (resources)
          vec4 envData = texture2D(uEnvironmentTexture, coord);
          float r1 = envData.r; // Resource 1
          float r2 = envData.g; // Resource 2
          float landType = envData.b; // Land/Water
          
          // Sample organisms
          vec4 orgData = texture2D(uOrganismTexture, coord);
          float leniaIntensity = orgData.r;
          float particleIntensity = orgData.g;
          
          // Base color from environment
          vec3 baseColor = landType > 0.5 ? 
            vec3(0.2, 0.15, 0.1) : // Land (brown)
            vec3(0.0, 0.1, 0.3);   // Water (dark blue)
          
          // Enhanced resource visualization - much brighter
          vec3 resourceColor = vec3(0.0);
          
          // R1 (food) as bright green - very visible on land
          if (landType > 0.5 && r1 > 0.01) {
            resourceColor += vec3(0.0, r1 * 2.0, r1 * 0.5); // Bright green with subtle yellow
          }
          
          // R2 (water resources) as bright blue - visible in water
          if (landType <= 0.5 && r2 > 0.01) {
            resourceColor += vec3(0.0, r2 * 0.8, r2 * 2.0); // Bright blue
          }
          
          // Add organism visualization
          vec3 organismColor = vec3(0.0);
          // Lenia organisms as bright cyan/white
          organismColor += leniaIntensity * vec3(0.8, 1.0, 1.0);
          // Particle organisms as orange/red
          organismColor += particleIntensity * vec3(1.0, 0.6, 0.2);
          
          // Combine colors with brighter resources
          vec3 finalColor = baseColor + resourceColor + organismColor;
          
          // Add some subtle animation
          finalColor += 0.05 * sin(uTime * 2.0 + coord.x * 10.0 + coord.y * 10.0) * 
                       vec3(0.1, 0.1, 0.2);
          
          gl_FragColor = vec4(finalColor, 1.0);
        }
      `,
      uniforms: {
        uEnvironmentTexture: { value: null },
        uOrganismTexture: { value: null },
        uTime: { value: 0.0 }
      },
      transparent: false,
      depthWrite: true
    });
  }, []);

  // Initialize textures with simulation data
  useEffect(() => {
    const { envTexture, orgTexture } = createDataTextures();
    
    if (shaderMaterial && shaderMaterial.uniforms) {
      shaderMaterial.uniforms.uEnvironmentTexture.value = envTexture;
      shaderMaterial.uniforms.uOrganismTexture.value = orgTexture;
    }
  }, [environment, leniaOrganisms, particleOrganisms, shaderMaterial]);

  // Fixed time step for smooth simulation
  const fixedTimeStep = 1/60; // 60 FPS
  const accumulatorRef = useRef(0);
  
  // Update simulation and textures
  useFrame((state, delta) => {
    if (!isRunning) return;
    
    const time = state.clock.elapsedTime;
    
    // Cap delta to prevent large jumps
    const clampedDelta = Math.min(delta, 0.1);
    accumulatorRef.current += clampedDelta;
    
    // Update simulation with fixed time steps for smooth movement
    while (accumulatorRef.current >= fixedTimeStep) {
      const slowedTimeStep = fixedTimeStep * 0.2 * (settings.simulationSpeed || 1.0);
      update(slowedTimeStep);
      accumulatorRef.current -= fixedTimeStep;
    }
    
    // Update time uniform continuously
    if (shaderMaterial && shaderMaterial.uniforms) {
      shaderMaterial.uniforms.uTime.value = time;
    }
    
    // Update textures less frequently for better performance
    if (Math.floor(time * 10) % 3 === 0) {
      const { envTexture, orgTexture } = createDataTextures();
      
      // Update shader uniforms
      if (shaderMaterial && shaderMaterial.uniforms) {
        shaderMaterial.uniforms.uEnvironmentTexture.value = envTexture;
        shaderMaterial.uniforms.uOrganismTexture.value = orgTexture;
      }
    }
  });

  // Handle click detection
  const handleClick = (event: any) => {
    if (!meshRef.current) return;
    
    // Prevent default browser behavior
    event.stopPropagation();
    
    // Set up raycaster
    raycaster.setFromCamera(mouse, camera);
    
    // Intersect with the simulation plane
    const intersects = raycaster.intersectObject(meshRef.current);
    
    if (intersects.length > 0) {
      const intersectPoint = intersects[0].point;
      
      // Convert 3D coordinates to simulation coordinates (20x20 plane maps to 256x256 simulation)
      const simX = Math.floor(((intersectPoint.x + 10) / 20) * 256);
      const simY = Math.floor(((intersectPoint.y + 10) / 20) * 256);
      
      // Check for organisms at this position
      let foundOrganism = false;
      
      // Check Lenia organisms first (they might be more visible)
      for (const lenia of leniaOrganisms) {
        const dx = simX - lenia.position.x;
        const dy = simY - lenia.position.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        if (dist < lenia.radius) {
          setSelectedOrganism({
            type: 'lenia',
            organism: lenia
          });
          foundOrganism = true;
          break;
        }
      }
      
      // If no Lenia found, check particle organisms
      if (!foundOrganism) {
        for (const particle of particleOrganisms) {
          const dx = simX - particle.centerOfMass.x;
          const dy = simY - particle.centerOfMass.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          
          // Use a larger radius for particle organisms (they're harder to click)
          if (dist < 20) {
            setSelectedOrganism({
              type: 'particle',
              organism: particle
            });
            foundOrganism = true;
            break;
          }
        }
      }
      
      // If no organism found, clear selection
      if (!foundOrganism) {
        setSelectedOrganism(null);
      }
    }
  };

  return (
    <group>
      {/* Main simulation plane with enhanced GPU rendering */}
      <mesh 
        ref={meshRef}
        material={shaderMaterial}
        onClick={handleClick}
      >
        <planeGeometry args={[20, 20]} />
      </mesh>
      
    </group>
  );
};

export default SimulationCanvas;