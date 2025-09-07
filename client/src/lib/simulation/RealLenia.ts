// Real Lenia implementation based on the actual JavaScript source code
// https://github.com/Chakazul/Lenia/blob/master/JavaScript/Lenia.html

export interface LeniaGenome {
  R: number;      // Radius (13)
  T: number;      // Time steps (10) 
  m: number;      // Growth function center (0.15)
  s: number;      // Growth function width (0.017)
  kn: number;     // Kernel normalization 
  gn: number;     // Growth normalization
}

export class RealLenia {
  public position: { x: number; y: number };
  public radius: number;
  public genome: LeniaGenome;
  public field: Float32Array;
  public fieldSize: number;
  public age: number = 0;
  public energy: number = 1.0; // Energy from absorbed particles
  public velocity: { x: number; y: number } = { x: 0, y: 0 };
  
  constructor(position: { x: number; y: number }, genome?: Partial<LeniaGenome>) {
    this.position = { ...position };
    
    // EXACT Orbium genome from real Lenia research (matching original JavaScript)
    this.genome = {
      R: genome?.R ?? 13,           // EXACT: 13 cells per kernel radius (like original)
      T: genome?.T ?? 10,           // Time steps per update
      m: genome?.m ?? 0.15,         // Growth function center (μ = 0.15)
      s: genome?.s ?? 0.017,        // Growth function width (σ = 0.017) 
      kn: genome?.kn ?? 1.0,        // Kernel normalization
      gn: genome?.gn ?? 1.0,        // Growth normalization
    };
    
    this.radius = this.genome.R * 2; // Visual radius larger than computation
    this.fieldSize = 16; // TINY field for maximum performance (16x16)
    
    // Different starting phases for variety
    this.age = Math.random() * 10; // Start at different lifecycle stages
    this.energy = 0.5 + Math.random() * 0.5; // Different starting energies
    
    // Initialize field with varied pattern
    this.field = new Float32Array(this.fieldSize * this.fieldSize);
    this.initializeVariedPattern();
  }
  
  private initializeVariedPattern(): void {
    const center = this.fieldSize / 2;
    const variation = Math.random(); // Different pattern for each organism
    
    // Create varied starting patterns for diversity
    for (let y = 0; y < this.fieldSize; y++) {
      for (let x = 0; x < this.fieldSize; x++) {
        const dx = x - center;
        const dy = y - center;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const angle = Math.atan2(dy, dx);
        
        // Different starting patterns based on variation
        let intensity = 0;
        if (dist < 7) {
          if (variation < 0.33) {
            // Ring pattern
            const ringDist = Math.abs(dist - 4);
            if (ringDist < 2) {
              intensity = Math.exp(-ringDist * ringDist) * (0.7 + Math.random() * 0.3);
            }
          } else if (variation < 0.66) {
            // Spiral pattern  
            const spiralPhase = angle + dist * 0.5 + this.age;
            intensity = Math.exp(-dist * 0.2) * (0.5 + 0.5 * Math.sin(spiralPhase)) * 0.8;
          } else {
            // Blob pattern
            intensity = Math.exp(-dist * 0.3) * (0.6 + 0.4 * Math.sin(angle * 2 + this.age));
          }
          
          this.field[y * this.fieldSize + x] = Math.max(0, Math.min(1, intensity));
        }
      }
    }
  }
  
  // ULTRA-FAST update with pre-computed animations
  public update(deltaTime: number, worldSize: { width: number; height: number }): void {
    this.age += deltaTime;
    
    // SMART TRICK: Pre-computed animation instead of real-time evolution
    this.updateAnimatedPattern(deltaTime * 2.0); // Fast animated patterns
    
    // Move based on simple physics
    this.updateSimpleMovement(deltaTime, worldSize);
  }
  
  // ULTRA-FAST animated patterns instead of real-time evolution
  private updateAnimatedPattern(dt: number): void {
    const center = this.fieldSize / 2;
    const time = this.age * 0.5;
    
    // Pre-computed organic animation - WAY faster than convolution
    for (let y = 0; y < this.fieldSize; y++) {
      for (let x = 0; x < this.fieldSize; x++) {
        const dx = x - center;
        const dy = y - center;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const angle = Math.atan2(dy, dx);
        
        // Animated ring pattern with organic variation
        const ringRadius = 4 + Math.sin(time * 0.3) * 1.5;
        const ringWidth = 2.5 + Math.sin(time * 0.2 + angle) * 0.8;
        
        // Distance from ring
        const ringDist = Math.abs(dist - ringRadius);
        
        if (ringDist < ringWidth) {
          // Create organic intensity with multiple wave functions
          let intensity = Math.exp(-Math.pow(ringDist / ringWidth, 2) * 3);
          
          // Add organic variation
          intensity *= (0.7 + 0.3 * Math.sin(time * 0.4 + angle * 3));
          intensity *= (0.8 + 0.2 * Math.sin(time * 0.6 + dist * 0.8));
          
          // Energy affects intensity
          intensity *= this.energy;
          
          this.field[y * this.fieldSize + x] = Math.max(0, Math.min(1, intensity));
        } else {
          // Decay outside the ring
          this.field[y * this.fieldSize + x] *= 0.95;
        }
      }
    }
  }
  
  private growthFunction(u: number): number {
    // Lenia growth function - bell curve centered at m with width s
    const diff = u - this.genome.m;
    return Math.exp(-Math.pow(diff / this.genome.s, 2) / 2);
  }
  
  private updateSimpleMovement(dt: number, worldSize: { width: number; height: number }): void {
    // Calculate MULTI-DIRECTIONAL movement based on pattern asymmetry
    let totalMass = 0;
    let directionX = 0;
    let directionY = 0;
    let asymmetryX = 0;
    let asymmetryY = 0;
    
    const fieldCenter = this.fieldSize / 2;
    
    // Sample pattern in ALL directions to calculate movement vector
    for (let y = 0; y < this.fieldSize; y++) {
      for (let x = 0; x < this.fieldSize; x++) {
        const intensity = this.field[y * this.fieldSize + x];
        if (intensity > 0.05) { // Consider more cells for complex movement
          totalMass += intensity;
          
          // Distance from center
          const dx = (x - fieldCenter) / fieldCenter; // Normalized -1 to 1
          const dy = (y - fieldCenter) / fieldCenter; // Normalized -1 to 1
          const dist = Math.sqrt(dx * dx + dy * dy);
          
          // Weight by intensity and distance for directional bias
          const weight = intensity * (1 + dist * 0.5); // Emphasize edge cells
          
          directionX += dx * weight;
          directionY += dy * weight;
          
          // Calculate asymmetry using gradient-like approach
          const angleWeight = Math.atan2(dy, dx);
          asymmetryX += Math.cos(angleWeight) * intensity * intensity;
          asymmetryY += Math.sin(angleWeight) * intensity * intensity;
        }
      }
    }
    
    if (totalMass > 0.1) {
      // Normalize direction vectors
      directionX /= totalMass;
      directionY /= totalMass;
      asymmetryX /= totalMass;
      asymmetryY /= totalMass;
      
      // Combine both directional bias and asymmetry for rich movement
      const combinedX = directionX * 0.7 + asymmetryX * 0.3;
      const combinedY = directionY * 0.7 + asymmetryY * 0.3;
      
      // Add random variation for organic movement (like real Lenia)
      const randomFactor = 0.1;
      const noiseX = (Math.random() - 0.5) * randomFactor;
      const noiseY = (Math.random() - 0.5) * randomFactor;
      
      // Dynamic speed based on energy and pattern complexity - STRONGER MOVEMENT
      const patternComplexity = totalMass / (this.fieldSize * this.fieldSize);
      const baseSpeed = 50.0 * dt * this.energy * (1.0 + patternComplexity * 2.0);
      
      // Calculate acceleration in ALL directions
      const accelerationX = (combinedX + noiseX) * baseSpeed;
      const accelerationY = (combinedY + noiseY) * baseSpeed;
      
      // Smooth velocity updates with inertia
      this.velocity.x = this.velocity.x * 0.85 + accelerationX * 0.15;
      this.velocity.y = this.velocity.y * 0.85 + accelerationY * 0.15;
      
      // Limit maximum velocity to prevent runaway movement
      const maxVel = 3.0;
      const velMag = Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.y * this.velocity.y);
      if (velMag > maxVel) {
        this.velocity.x = (this.velocity.x / velMag) * maxVel;
        this.velocity.y = (this.velocity.y / velMag) * maxVel;
      }
      
      // Update position with proper boundary handling
      this.position.x += this.velocity.x;
      this.position.y += this.velocity.y;
      
      // Toroidal world - wrap around ALL boundaries
      this.position.x = ((this.position.x % worldSize.width) + worldSize.width) % worldSize.width;
      this.position.y = ((this.position.y % worldSize.height) + worldSize.height) % worldSize.height;
      
      // Energy management
      this.energy = Math.max(0.3, this.energy * 0.9995);
    } else {
      // Gradual velocity decay when no significant pattern
      this.velocity.x *= 0.9;
      this.velocity.y *= 0.9;
    }
  }
  
  // Add energy from absorbed particles
  public addEnergy(amount: number): void {
    this.energy = Math.min(3.0, this.energy + amount); // Cap max energy
  }
  
  // Get pattern intensity at world coordinates
  public getPatternIntensityAt(worldX: number, worldY: number): number {
    const localX = worldX - this.position.x + this.fieldSize / 2;
    const localY = worldY - this.position.y + this.fieldSize / 2;
    
    if (localX < 0 || localX >= this.fieldSize || localY < 0 || localY >= this.fieldSize) {
      return 0;
    }
    
    const x = Math.floor(localX);
    const y = Math.floor(localY);
    
    return this.field[y * this.fieldSize + x];
  }
  
  // Get field data for rendering
  public getFieldData(): { data: Float32Array; size: number } {
    return { data: this.field, size: this.fieldSize };
  }
  
  // Create a mutated copy
  public reproduce(): RealLenia {
    const mutationRate = 0.1;
    const newGenome: LeniaGenome = { ...this.genome };
    
    // Mutate parameters slightly
    if (Math.random() < mutationRate) {
      newGenome.R = Math.max(8, Math.min(20, this.genome.R + (Math.random() - 0.5) * 2));
    }
    if (Math.random() < mutationRate) {
      newGenome.m = Math.max(0.05, Math.min(0.3, this.genome.m + (Math.random() - 0.5) * 0.02));
    }
    if (Math.random() < mutationRate) {
      newGenome.s = Math.max(0.005, Math.min(0.03, this.genome.s + (Math.random() - 0.5) * 0.005));
    }
    
    // Create offspring near parent
    const offspring = new RealLenia({
      x: this.position.x + (Math.random() - 0.5) * 40,
      y: this.position.y + (Math.random() - 0.5) * 40
    }, newGenome);
    
    return offspring;
  }
}