import React, { useRef, useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulation } from '../../lib/stores/useSimulation';

const SimulationCanvas: React.FC = () => {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const textureRef = useRef<THREE.DataTexture>(null);
  const { gl } = useThree();
  
  const {
    environment,
    leniaOrganisms,
    particleOrganisms,
    isRunning,
    update
  } = useSimulation();

  // Create shader material for rendering the simulation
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
        
        vec3 hsv2rgb(vec3 c) {
          vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
          vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
          return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
        }
        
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
          
          // Add resource visualization
          vec3 resourceColor = vec3(0.0);
          resourceColor += vec3(0.0, r1 * 0.8, 0.0); // R1 as green
          resourceColor += vec3(r2 * 0.6, 0.0, r2 * 0.8); // R2 as purple
          
          // Add organism visualization
          vec3 organismColor = vec3(0.0);
          // Lenia organisms as bright cyan/white
          organismColor += leniaIntensity * vec3(0.8, 1.0, 1.0);
          // Particle organisms as orange/red
          organismColor += particleIntensity * vec3(1.0, 0.6, 0.2);
          
          // Combine colors
          vec3 finalColor = baseColor + resourceColor * 0.6 + organismColor;
          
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

  // Create textures for data visualization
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
        envData[i] = Math.floor(envCell.resources.R1 * 255); // R1
        envData[i + 1] = Math.floor(envCell.resources.R2 * 255); // R2
        envData[i + 2] = envCell.type === 'land' ? 255 : 0; // Land type
        envData[i + 3] = 255; // Alpha
        
        // Organism data
        let leniaValue = 0;
        let particleValue = 0;
        
        // Check for Lenia organisms at this position (50% smaller)
        leniaOrganisms.forEach(lenia => {
          const dx = x - lenia.position.x;
          const dy = y - lenia.position.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < lenia.radius * 0.5) {
            // Use pattern intensity for smoother visualization
            const patternIntensity = lenia.getPatternIntensityAt(x, y);
            leniaValue = Math.max(leniaValue, patternIntensity * (lenia.energy / 100));
          }
        });
        
        // Check for particle organisms at this position (50% smaller)
        particleOrganisms.forEach(particle => {
          particle.particles.forEach(p => {
            const dx = x - p.x;
            const dy = y - p.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 1.5) { // Reduced from 3 to 1.5
              particleValue = Math.max(particleValue, 0.8);
            }
          });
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
    
    const orgTexture = new THREE.DataTexture(orgData, size, size, THREE.RGBAFormat);
    orgTexture.needsUpdate = true;
    
    return { envTexture, orgTexture };
  };

  // Update textures and run simulation
  useFrame((state, delta) => {
    if (!materialRef.current) return;
    
    // Update simulation
    if (isRunning) {
      update(delta); // Use actual frame time
    }
    
    // Update shader uniforms
    materialRef.current.uniforms.uTime.value = state.clock.getElapsedTime();
    
    // Update data textures less frequently for better performance
    if (state.clock.getElapsedTime() % 0.1 < delta) { // Update every ~100ms
      const { envTexture, orgTexture } = createDataTextures();
      materialRef.current.uniforms.uEnvironmentTexture.value = envTexture;
      materialRef.current.uniforms.uOrganismTexture.value = orgTexture;
    }
  });

  useEffect(() => {
    if (materialRef.current) {
      materialRef.current.needsUpdate = true;
    }
  }, [environment, leniaOrganisms, particleOrganisms]);

  return (
    <mesh
      ref={meshRef}
      material={shaderMaterial}
      position={[0, 0, 0]}
      scale={[8, 8, 1]}
    >
      <planeGeometry args={[1, 1, 1, 1]} />
      <primitive object={shaderMaterial} ref={materialRef} />
    </mesh>
  );
};

export default SimulationCanvas;
