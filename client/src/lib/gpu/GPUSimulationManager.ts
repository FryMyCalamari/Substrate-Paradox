import * as THREE from 'three';

export class GPUSimulationManager {
  private renderer: THREE.WebGLRenderer;
  private gl: WebGL2RenderingContext;
  
  // Render targets for ping-pong rendering
  private leniaTargets: THREE.WebGLRenderTarget[] = [];
  private environmentTargets: THREE.WebGLRenderTarget[] = [];
  private currentLeniaIndex = 0;
  private currentEnvironmentIndex = 0;
  
  // Shader materials for GPU simulation
  private leniaMaterial: THREE.ShaderMaterial | null = null;
  private environmentMaterial: THREE.ShaderMaterial | null = null;
  private particleMaterial: THREE.ShaderMaterial | null = null;
  
  // Geometry for full-screen quad
  private fullscreenQuad!: THREE.Mesh;
  private camera!: THREE.OrthographicCamera;
  private scene!: THREE.Scene;
  
  // Particle system
  private particleGeometry: THREE.BufferGeometry | null = null;
  private particleSystem: THREE.Points | null = null;
  
  private worldSize: { width: number; height: number };
  private highResolution: { width: number; height: number };
  
  constructor(renderer: THREE.WebGLRenderer, worldSize: { width: number; height: number }) {
    this.renderer = renderer;
    this.gl = renderer.getContext() as WebGL2RenderingContext;
    this.worldSize = worldSize;
    
    // Use higher resolution for smooth textures
    this.highResolution = {
      width: worldSize.width * 2,  // 2x resolution for smoothness
      height: worldSize.height * 2
    };
    
    this.initializeRenderTargets();
    this.initializeShaders();
    this.initializeGeometry();
    this.initializeParticleSystem();
  }
  
  private initializeRenderTargets(): void {
    const { width, height } = this.highResolution;
    
    // Create ping-pong render targets for Lenia
    for (let i = 0; i < 2; i++) {
      const target = new THREE.WebGLRenderTarget(width, height, {
        format: THREE.RGBAFormat,
        type: THREE.FloatType,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        wrapS: THREE.RepeatWrapping,
        wrapT: THREE.RepeatWrapping
      });
      this.leniaTargets.push(target);
    }
    
    // Create ping-pong render targets for environment
    for (let i = 0; i < 2; i++) {
      const target = new THREE.WebGLRenderTarget(width, height, {
        format: THREE.RGBAFormat,
        type: THREE.FloatType,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        wrapS: THREE.RepeatWrapping,
        wrapT: THREE.RepeatWrapping
      });
      this.environmentTargets.push(target);
    }
  }
  
  private initializeShaders(): void {
    // Lenia update shader
    this.leniaMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uCurrentState: { value: null },
        uEnvironment: { value: null },
        uDeltaTime: { value: 0.0 },
        uTime: { value: 0.0 },
        uWorldSize: { value: new THREE.Vector2(this.worldSize.width, this.worldSize.height) },
        uResolution: { value: new THREE.Vector2(this.highResolution.width, this.highResolution.height) },
        uKernelRadius: { value: 12.0 },
        uGrowthMean: { value: 0.15 },
        uGrowthStd: { value: 0.017 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        precision highp float;
        
        uniform sampler2D uCurrentState;
        uniform sampler2D uEnvironment;
        uniform float uDeltaTime;
        uniform float uTime;
        uniform vec2 uWorldSize;
        uniform vec2 uResolution;
        uniform float uKernelRadius;
        uniform float uGrowthMean;
        uniform float uGrowthStd;
        
        varying vec2 vUv;
        
        // Smooth sampling with bilinear interpolation
        vec4 sampleSmooth(sampler2D tex, vec2 uv) {
          vec2 texelSize = 1.0 / uResolution;
          vec2 f = fract(uv * uResolution);
          vec2 centeredUV = (floor(uv * uResolution) + 0.5) / uResolution;
          
          vec4 tl = texture2D(tex, centeredUV);
          vec4 tr = texture2D(tex, centeredUV + vec2(texelSize.x, 0.0));
          vec4 bl = texture2D(tex, centeredUV + vec2(0.0, texelSize.y));
          vec4 br = texture2D(tex, centeredUV + texelSize);
          
          vec4 top = mix(tl, tr, f.x);
          vec4 bottom = mix(bl, br, f.x);
          return mix(top, bottom, f.y);
        }
        
        // Gaussian kernel
        float gaussian(float x, float sigma) {
          return exp(-(x * x) / (2.0 * sigma * sigma));
        }
        
        // Multi-ring Lenia kernel
        float leniaKernel(vec2 offset) {
          float distance = length(offset);
          if (distance > uKernelRadius) return 0.0;
          
          float r1 = uKernelRadius * 0.3;
          float r2 = uKernelRadius * 0.7;
          float r3 = uKernelRadius;
          
          float w1 = gaussian(distance - r1, uKernelRadius * 0.1);
          float w2 = gaussian(distance - r2, uKernelRadius * 0.15);
          float w3 = gaussian(distance - r3, uKernelRadius * 0.1);
          
          return w1 + w2 * 0.5 - w3 * 0.3;
        }
        
        // Growth function
        float growthFunction(float x) {
          return 2.0 * gaussian(x - uGrowthMean, uGrowthStd) - 1.0;
        }
        
        void main() {
          vec2 texelSize = 1.0 / uResolution;
          
          // Current state with smooth sampling
          vec4 currentState = sampleSmooth(uCurrentState, vUv);
          float currentValue = currentState.r;
          
          // Environment data
          vec4 envData = sampleSmooth(uEnvironment, vUv);
          float food = envData.r;
          float water = envData.g;
          
          // Convolution with Lenia kernel (optimized sampling)
          float convolution = 0.0;
          float weightSum = 0.0;
          int samples = 16; // Reduced for performance
          
          for (int i = 0; i < samples; i++) {
            float angle = float(i) * 6.28318 / float(samples);
            for (int r = 1; r <= 3; r++) {
              float radius = float(r) * uKernelRadius / 3.0;
              vec2 offset = vec2(cos(angle), sin(angle)) * radius * texelSize;
              vec2 sampleUV = vUv + offset;
              
              float weight = leniaKernel(offset / texelSize);
              if (abs(weight) > 0.001) {
                vec4 neighborState = sampleSmooth(uCurrentState, sampleUV);
                convolution += neighborState.r * weight;
                weightSum += abs(weight);
              }
            }
          }
          
          if (weightSum > 0.0) {
            convolution /= weightSum;
          }
          
          // Apply growth function with feeding boost
          float growth = growthFunction(convolution);
          float feedingBoost = (food * 0.5 + water * 0.3) * 0.1;
          growth += feedingBoost;
          
          // Update with smooth organic variation
          float newValue = currentValue + growth * uDeltaTime * 8.0;
          
          // Add subtle organic noise
          float noise = sin(uTime + vUv.x * 30.0 + vUv.y * 30.0) * 0.005;
          newValue += noise;
          
          newValue = clamp(newValue, 0.0, 1.0);
          
          gl_FragColor = vec4(newValue, currentState.gba);
        }
      `
    });
    
    // Environment update shader
    this.environmentMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uCurrentEnvironment: { value: null },
        uDeltaTime: { value: 0.0 },
        uTime: { value: 0.0 },
        uResolution: { value: new THREE.Vector2(this.highResolution.width, this.highResolution.height) },
        uFoodAmount: { value: 0.5 },
        uWaterAmount: { value: 0.5 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        precision highp float;
        
        uniform sampler2D uCurrentEnvironment;
        uniform float uDeltaTime;
        uniform float uTime;
        uniform vec2 uResolution;
        uniform float uFoodAmount;
        uniform float uWaterAmount;
        
        varying vec2 vUv;
        
        // Smooth diffusion sampling
        vec2 diffuseResources() {
          vec2 texelSize = 1.0 / uResolution;
          vec4 center = texture2D(uCurrentEnvironment, vUv);
          
          vec2 sum = center.rg * 4.0;
          
          // 8-point sampling for smooth diffusion
          for (int i = 0; i < 8; i++) {
            float angle = float(i) * 6.28318 / 8.0;
            vec2 offset = vec2(cos(angle), sin(angle)) * texelSize;
            vec4 neighbor = texture2D(uCurrentEnvironment, vUv + offset);
            sum += neighbor.rg;
          }
          
          sum /= 12.0;
          return mix(center.rg, sum, 0.05 * uDeltaTime);
        }
        
        void main() {
          vec4 currentEnv = texture2D(uCurrentEnvironment, vUv);
          float landType = currentEnv.b;
          
          // Apply smooth diffusion
          vec2 diffused = diffuseResources();
          float food = diffused.r;
          float water = diffused.g;
          
          // Generate resources with smooth variation
          float timeOffset = uTime + vUv.x * 20.0 + vUv.y * 20.0;
          float foodVariation = 0.8 + 0.4 * sin(timeOffset * 0.3);
          float waterVariation = 0.8 + 0.4 * cos(timeOffset * 0.5);
          
          float foodGenRate = (landType > 0.5 ? 0.012 : 0.004) * uFoodAmount;
          float waterGenRate = (landType > 0.5 ? 0.004 : 0.016) * uWaterAmount;
          
          food += foodGenRate * foodVariation * uDeltaTime;
          water += waterGenRate * waterVariation * uDeltaTime;
          
          food = clamp(food, 0.0, 1.0);
          water = clamp(water, 0.0, 1.0);
          
          gl_FragColor = vec4(food, water, landType, currentEnv.a);
        }
      `
    });
  }
  
  private initializeGeometry(): void {
    // Full-screen quad for shader rendering
    const geometry = new THREE.PlaneGeometry(2, 2);
    this.fullscreenQuad = new THREE.Mesh(geometry);
    
    // Orthographic camera for full-screen rendering
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.scene = new THREE.Scene();
  }
  
  private initializeParticleSystem(): void {
    // Initialize particle geometry for GPU rendering
    const maxParticles = 1000;
    this.particleGeometry = new THREE.BufferGeometry();
    
    const positions = new Float32Array(maxParticles * 3);
    const velocities = new Float32Array(maxParticles * 3);
    const properties = new Float32Array(maxParticles * 4); // energy, age, type, mass
    
    this.particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.particleGeometry.setAttribute('velocity', new THREE.BufferAttribute(velocities, 3));
    this.particleGeometry.setAttribute('properties', new THREE.BufferAttribute(properties, 4));
    
    // Particle rendering material with Gaussian splatting
    this.particleMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0.0 },
        uSize: { value: 8.0 },
        uWorldSize: { value: new THREE.Vector2(this.worldSize.width, this.worldSize.height) }
      },
      vertexShader: `
        attribute vec3 velocity;
        attribute vec4 properties;
        
        uniform float uTime;
        uniform float uSize;
        uniform vec2 uWorldSize;
        
        varying float vEnergy;
        varying float vAge;
        varying float vType;
        
        void main() {
          vEnergy = properties.x;
          vAge = properties.y;
          vType = properties.z;
          
          // Convert world position to clip space
          vec3 worldPos = position;
          vec2 normalizedPos = (worldPos.xy / uWorldSize) * 2.0 - 1.0;
          
          gl_Position = vec4(normalizedPos, 0.0, 1.0);
          gl_PointSize = uSize * (0.5 + vEnergy * 0.01);
        }
      `,
      fragmentShader: `
        precision highp float;
        
        uniform float uTime;
        
        varying float vEnergy;
        varying float vAge;
        varying float vType;
        
        void main() {
          vec2 center = gl_PointCoord - 0.5;
          float dist = length(center);
          
          // Gaussian splat shape
          float intensity = exp(-dist * dist * 8.0);
          if (intensity < 0.01) discard;
          
          // Organic color variation
          float flicker = 0.9 + 0.1 * sin(uTime * 3.0 + vAge);
          vec3 color = vec3(1.0, 0.5, 0.1) * flicker;
          
          gl_FragColor = vec4(color, intensity);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending
    });
    
    this.particleSystem = new THREE.Points(this.particleGeometry, this.particleMaterial);
  }
  
  updateLenia(deltaTime: number, time: number, settings: any): void {
    if (!this.leniaMaterial) return;
    
    const currentTarget = this.leniaTargets[this.currentLeniaIndex];
    const nextTarget = this.leniaTargets[1 - this.currentLeniaIndex];
    const envTarget = this.environmentTargets[this.currentEnvironmentIndex];
    
    // Update uniforms
    this.leniaMaterial.uniforms.uCurrentState.value = currentTarget.texture;
    this.leniaMaterial.uniforms.uEnvironment.value = envTarget.texture;
    this.leniaMaterial.uniforms.uDeltaTime.value = deltaTime;
    this.leniaMaterial.uniforms.uTime.value = time;
    
    // Render to next target
    this.fullscreenQuad.material = this.leniaMaterial;
    this.scene.clear();
    this.scene.add(this.fullscreenQuad);
    
    this.renderer.setRenderTarget(nextTarget);
    this.renderer.render(this.scene, this.camera);
    
    // Swap targets
    this.currentLeniaIndex = 1 - this.currentLeniaIndex;
  }
  
  updateEnvironment(deltaTime: number, time: number, settings: any): void {
    if (!this.environmentMaterial) return;
    
    const currentTarget = this.environmentTargets[this.currentEnvironmentIndex];
    const nextTarget = this.environmentTargets[1 - this.currentEnvironmentIndex];
    
    // Update uniforms
    this.environmentMaterial.uniforms.uCurrentEnvironment.value = currentTarget.texture;
    this.environmentMaterial.uniforms.uDeltaTime.value = deltaTime;
    this.environmentMaterial.uniforms.uTime.value = time;
    this.environmentMaterial.uniforms.uFoodAmount.value = settings.foodAmount || 0.5;
    this.environmentMaterial.uniforms.uWaterAmount.value = settings.waterAmount || 0.5;
    
    // Render to next target
    this.fullscreenQuad.material = this.environmentMaterial;
    this.scene.clear();
    this.scene.add(this.fullscreenQuad);
    
    this.renderer.setRenderTarget(nextTarget);
    this.renderer.render(this.scene, this.camera);
    
    // Swap targets
    this.currentEnvironmentIndex = 1 - this.currentEnvironmentIndex;
  }
  
  updateParticles(deltaTime: number, time: number, particleData: any[]): void {
    if (!this.particleGeometry || !this.particleMaterial) return;
    
    // Update particle attributes
    const positions = this.particleGeometry.attributes.position as THREE.BufferAttribute;
    const velocities = this.particleGeometry.attributes.velocity as THREE.BufferAttribute;
    const properties = this.particleGeometry.attributes.properties as THREE.BufferAttribute;
    
    for (let i = 0; i < Math.min(particleData.length, positions.count); i++) {
      const particle = particleData[i];
      
      positions.setXYZ(i, particle.position.x, particle.position.y, 0);
      velocities.setXYZ(i, particle.velocity?.x || 0, particle.velocity?.y || 0, 0);
      properties.setXYZW(i, particle.energy || 100, particle.age || 0, particle.type || 0, 1);
    }
    
    positions.needsUpdate = true;
    velocities.needsUpdate = true;
    properties.needsUpdate = true;
    
    // Update particle material uniforms
    this.particleMaterial.uniforms.uTime.value = time;
    
    // Set draw range
    this.particleGeometry.setDrawRange(0, particleData.length);
  }
  
  // Get current textures for main rendering
  getCurrentLeniaTexture(): THREE.Texture {
    return this.leniaTargets[this.currentLeniaIndex].texture;
  }
  
  getCurrentEnvironmentTexture(): THREE.Texture {
    return this.environmentTargets[this.currentEnvironmentIndex].texture;
  }
  
  getParticleSystem(): THREE.Points | null {
    return this.particleSystem;
  }
  
  // Initialize with data
  initializeLeniaData(data: Float32Array): void {
    const target = this.leniaTargets[this.currentLeniaIndex];
    const texture = new THREE.DataTexture(
      data, 
      this.highResolution.width, 
      this.highResolution.height, 
      THREE.RGBAFormat, 
      THREE.FloatType
    );
    texture.needsUpdate = true;
    
    // Copy to render target using temporary material
    const copyMaterial = new THREE.MeshBasicMaterial({ map: texture });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), copyMaterial);
    const copyScene = new THREE.Scene();
    copyScene.add(quad);
    
    this.renderer.setRenderTarget(target);
    this.renderer.render(copyScene, this.camera);
    this.renderer.setRenderTarget(null);
    
    copyMaterial.dispose();
    quad.geometry.dispose();
    texture.dispose();
  }
  
  initializeEnvironmentData(data: Float32Array): void {
    const target = this.environmentTargets[this.currentEnvironmentIndex];
    const texture = new THREE.DataTexture(
      data, 
      this.highResolution.width, 
      this.highResolution.height, 
      THREE.RGBAFormat, 
      THREE.FloatType
    );
    texture.needsUpdate = true;
    
    // Copy to render target using temporary material
    const copyMaterial = new THREE.MeshBasicMaterial({ map: texture });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), copyMaterial);
    const copyScene = new THREE.Scene();
    copyScene.add(quad);
    
    this.renderer.setRenderTarget(target);
    this.renderer.render(copyScene, this.camera);
    this.renderer.setRenderTarget(null);
    
    copyMaterial.dispose();
    quad.geometry.dispose();
    texture.dispose();
  }
  
  dispose(): void {
    this.leniaTargets.forEach(target => target.dispose());
    this.environmentTargets.forEach(target => target.dispose());
    
    if (this.leniaMaterial) this.leniaMaterial.dispose();
    if (this.environmentMaterial) this.environmentMaterial.dispose();
    if (this.particleMaterial) this.particleMaterial.dispose();
    if (this.particleGeometry) this.particleGeometry.dispose();
  }
}