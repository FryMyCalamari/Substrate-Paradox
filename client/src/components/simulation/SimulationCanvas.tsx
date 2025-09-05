import React, { useRef, useEffect, useMemo, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useSimulation } from '../../lib/stores/useSimulation';
import { GPUSimulationManager } from '../../lib/gpu/GPUSimulationManager';

const SimulationCanvas: React.FC = () => {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const gpuManagerRef = useRef<GPUSimulationManager | null>(null);
  const { gl } = useThree();
  
  const {
    environment,
    leniaOrganisms,
    particleOrganisms,
    isRunning,
    update,
    settings
  } = useSimulation();

  // Initialize GPU simulation manager
  useEffect(() => {
    if (!gpuManagerRef.current) {
      const renderer = gl as any as THREE.WebGLRenderer;
      gpuManagerRef.current = new GPUSimulationManager(renderer, {
        width: 256,
        height: 256
      });
      
      // Initialize with current simulation data
      initializeGPUData();
    }
    
    return () => {
      if (gpuManagerRef.current) {
        gpuManagerRef.current.dispose();
      }
    };
  }, [gl]);

  // Initialize GPU data from current simulation state
  const initializeGPUData = () => {
    if (!gpuManagerRef.current) return;
    
    const size = 256;
    const highResSize = 512; // 2x for smooth textures
    
    // Initialize environment data
    const envData = new Float32Array(highResSize * highResSize * 4);
    for (let y = 0; y < highResSize; y++) {
      for (let x = 0; x < highResSize; x++) {
        const i = (y * highResSize + x) * 4;
        
        // Map to simulation coordinates
        const simX = Math.floor((x / highResSize) * size);
        const simY = Math.floor((y / highResSize) * size);
        const envCell = environment.getCell(simX, simY);
        
        envData[i] = envCell.resources.R1;
        envData[i + 1] = envCell.resources.R2;
        envData[i + 2] = envCell.type === 'land' ? 1.0 : 0.0;
        envData[i + 3] = 1.0;
      }
    }
    
    // Initialize Lenia data
    const leniaData = new Float32Array(highResSize * highResSize * 4);
    for (let y = 0; y < highResSize; y++) {
      for (let x = 0; x < highResSize; x++) {
        const i = (y * highResSize + x) * 4;
        
        let intensity = 0;
        const simX = (x / highResSize) * size;
        const simY = (y / highResSize) * size;
        
        // Sample from Lenia organisms with smooth falloff
        leniaOrganisms.forEach(lenia => {
          const dx = simX - lenia.position.x;
          const dy = simY - lenia.position.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          
          if (dist < lenia.radius) {
            const falloff = 1.0 - (dist / lenia.radius);
            intensity = Math.max(intensity, falloff * 0.8);
          }
        });
        
        leniaData[i] = intensity;
        leniaData[i + 1] = 0.0;
        leniaData[i + 2] = 0.0;
        leniaData[i + 3] = 1.0;
      }
    }
    
    gpuManagerRef.current.initializeEnvironmentData(envData);
    gpuManagerRef.current.initializeLeniaData(leniaData);
  };

  // Enhanced shader material with Gaussian splatting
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
        precision highp float;
        
        uniform sampler2D uLeniaTexture;
        uniform sampler2D uEnvironmentTexture;
        uniform float uTime;
        uniform vec2 uResolution;
        uniform float uSplatRadius;
        
        varying vec2 vUv;
        
        // Smooth noise function
        float noise(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        
        // Smooth step function
        float smoothstep3(float a, float b, float x) {
          float t = clamp((x - a) / (b - a), 0.0, 1.0);
          return t * t * (3.0 - 2.0 * t);
        }
        
        // Gaussian function for smooth splatting
        float gaussian2D(vec2 pos, vec2 center, float radius, float intensity) {
          vec2 diff = (pos - center) / radius;
          float distSq = dot(diff, diff);
          
          if (distSq > 1.0) return 0.0;
          
          float gaussian = exp(-distSq * 2.0) * intensity;
          
          // Add organic shape variation
          float angle = atan(diff.y, diff.x);
          float organicVariation = 1.0 + 0.1 * sin(angle * 3.0 + uTime * 2.0);
          
          return gaussian * organicVariation;
        }
        
        // Enhanced environment sampling with smooth filtering
        vec4 sampleEnvironmentSmooth(vec2 uv) {
          vec2 texelSize = 1.0 / uResolution;
          
          // 4-tap bilinear sampling
          vec4 tl = texture2D(uEnvironmentTexture, uv + vec2(-0.5, -0.5) * texelSize);
          vec4 tr = texture2D(uEnvironmentTexture, uv + vec2(0.5, -0.5) * texelSize);
          vec4 bl = texture2D(uEnvironmentTexture, uv + vec2(-0.5, 0.5) * texelSize);
          vec4 br = texture2D(uEnvironmentTexture, uv + vec2(0.5, 0.5) * texelSize);
          
          vec2 f = fract(uv * uResolution);
          vec4 top = mix(tl, tr, f.x);
          vec4 bottom = mix(bl, br, f.x);
          
          return mix(top, bottom, f.y);
        }
        
        void main() {
          vec2 coord = vUv;
          
          // Sample with smooth filtering
          vec4 envData = sampleEnvironmentSmooth(coord);
          vec4 leniaData = texture2D(uLeniaTexture, coord);
          
          float r1 = envData.r;
          float r2 = envData.g;
          float landType = envData.b;
          float leniaIntensity = leniaData.r;
          
          // Enhanced base environment color
          vec3 baseColor = vec3(0.0);
          if (landType > 0.5) {
            baseColor = vec3(0.08, 0.06, 0.02);
            
            // Enhanced food visualization with smooth gradients
            if (r1 > 0.01) {
              float foodIntensity = smoothstep3(0.0, 1.0, r1);
              vec3 foodColor = vec3(0.9, 1.0, 0.4) * foodIntensity;
              
              // Smooth pulsing effect
              float pulse = 0.8 + 0.2 * sin(uTime * 3.0 + coord.x * 15.0 + coord.y * 15.0);
              baseColor += foodColor * pulse * 0.7;
            }
          } else {
            baseColor = vec3(0.01, 0.03, 0.15);
            
            // Enhanced water resource visualization
            if (r2 > 0.01) {
              float waterIntensity = smoothstep3(0.0, 1.0, r2);
              baseColor += vec3(0.3, 0.9, 1.0) * waterIntensity * 0.5;
            }
          }
          
          // Enhanced Lenia visualization with Gaussian splatting
          vec3 organismColor = vec3(0.0);
          if (leniaIntensity > 0.01) {
            float smoothLenia = smoothstep3(0.0, 1.0, leniaIntensity);
            
            // Multi-layer Gaussian for organic appearance
            float innerGlow = gaussian2D(coord, coord, uSplatRadius * 0.6, smoothLenia);
            float outerGlow = gaussian2D(coord, coord, uSplatRadius * 1.2, smoothLenia * 0.4);
            
            // Organic color with subtle variation
            float colorVariation = noise(coord * 40.0 + uTime * 0.1) * 0.2;
            vec3 leniaColor = vec3(
              0.3 + colorVariation, 
              0.9 + colorVariation * 0.5, 
              0.7 + colorVariation
            );
            
            organismColor += leniaColor * (innerGlow + outerGlow);
          }
          
          // Combine with smooth blending
          vec3 finalColor = baseColor + organismColor;
          
          // Ensure good contrast
          finalColor = max(finalColor, vec3(0.02));
          
          // Subtle environmental animation in quiet areas
          if (leniaIntensity < 0.1 && r1 < 0.2 && r2 < 0.2) {
            float envAnimation = 0.008 * sin(uTime * 0.4 + coord.x * 1.5 + coord.y * 1.5);
            finalColor += vec3(envAnimation * 0.4, envAnimation * 0.6, envAnimation * 0.3);
          }
          
          // Enhanced tone mapping for better visual quality
          finalColor = finalColor / (finalColor + vec3(1.0));
          finalColor = pow(finalColor, vec3(1.0 / 2.2)); // Gamma correction
          
          gl_FragColor = vec4(clamp(finalColor, 0.0, 1.0), 1.0);
        }
      `,
      uniforms: {
        uLeniaTexture: { value: null },
        uEnvironmentTexture: { value: null },
        uTime: { value: 0.0 },
        uResolution: { value: new THREE.Vector2(512, 512) },
        uSplatRadius: { value: 0.05 }
      },
      transparent: false,
      depthWrite: true
    });
  }, []);

  // Update GPU simulation and textures
  useFrame((state, delta) => {
    if (!gpuManagerRef.current || !isRunning) return;
    
    const time = state.clock.elapsedTime;
    const adjustedDelta = delta * (settings.simulationSpeed || 1.0);
    
    // Update GPU simulation
    gpuManagerRef.current.updateEnvironment(adjustedDelta, time, settings);
    gpuManagerRef.current.updateLenia(adjustedDelta, time, settings);
    
    // Update particle system
    const particleData = particleOrganisms.map(org => ({
      position: org.centerOfMass, // Use centerOfMass instead of position
      velocity: { x: 0, y: 0 }, // ParticleOrganism velocity is computed internally
      energy: org.energy,
      age: org.age,
      type: 0
    }));
    gpuManagerRef.current.updateParticles(adjustedDelta, time, particleData);
    
    // Update shader uniforms with GPU textures
    if (materialRef.current) {
      materialRef.current.uniforms.uLeniaTexture.value = gpuManagerRef.current.getCurrentLeniaTexture();
      materialRef.current.uniforms.uEnvironmentTexture.value = gpuManagerRef.current.getCurrentEnvironmentTexture();
      materialRef.current.uniforms.uTime.value = time;
    }
    
    // Update CPU simulation less frequently (every 5 frames) since GPU handles visualization
    if (Math.floor(time * 60) % 5 === 0) {
      update(adjustedDelta);
    }
  });

  // Update material reference
  useEffect(() => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = 0;
    }
  }, []);

  return (
    <group>
      {/* Main simulation plane with enhanced GPU rendering */}
      <mesh 
        ref={(mesh) => {
          meshRef.current = mesh;
          if (mesh?.material) {
            (materialRef as any).current = mesh.material;
          }
        }}
        material={shaderMaterial}
      >
        <planeGeometry args={[20, 20]} />
      </mesh>
      
      {/* GPU-rendered particle system */}
      {gpuManagerRef.current?.getParticleSystem() && (
        <primitive object={gpuManagerRef.current.getParticleSystem()!} />
      )}
    </group>
  );
};

export default SimulationCanvas;