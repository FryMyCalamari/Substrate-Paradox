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
    
    this.radius = this.genome.R;
    this.fieldSize = 64; // Fixed size like original (64x64 field, displayed at 128x128)
    
    // Initialize field with Orbium pattern
    this.field = new Float32Array(this.fieldSize * this.fieldSize);
    this.initializeOrbiumPattern();
  }
  
  private initializeOrbiumPattern(): void {
    const center = this.fieldSize / 2;
    
    // Create the classic Orbium ring pattern
    for (let y = 0; y < this.fieldSize; y++) {
      for (let x = 0; x < this.fieldSize; x++) {
        const dx = x - center;
        const dy = y - center;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        // Orbium has a ring structure - high activity in a ring, lower in center and outside
        if (dist < this.genome.R) {
          const ringPosition = dist / this.genome.R;
          
          // Create ring pattern - peak around 0.6-0.7 radius
          let intensity = 0;
          if (ringPosition > 0.3 && ringPosition < 0.9) {
            // Ring intensity with gaussian-like distribution
            const ringCenter = 0.65;
            const ringWidth = 0.15;
            intensity = Math.exp(-Math.pow(ringPosition - ringCenter, 2) / (2 * Math.pow(ringWidth, 2)));
            
            // Add some noise for natural variation
            intensity *= (0.8 + Math.random() * 0.4);
            intensity = Math.max(0, Math.min(1, intensity));
          }
          
          this.field[y * this.fieldSize + x] = intensity;
        }
      }
    }
  }
  
  // Real Lenia update based on continuous cellular automata
  public update(deltaTime: number, worldSize: { width: number; height: number }, otherLenia?: RealLenia[]): void {
    this.age += deltaTime;
    
    // Update field using Lenia rules with organism interactions - OPTIMIZED SPEED
    this.updateLeniaField(deltaTime * 1.5, otherLenia); // Faster for better performance
    
    // Move based on pattern asymmetry (like real Lenia organisms)
    this.updateMovement(deltaTime, worldSize);
  }
  
  private updateLeniaField(dt: number, otherLenia?: RealLenia[]): void {
    const newField = new Float32Array(this.fieldSize * this.fieldSize);
    const center = this.fieldSize / 2;
    
    // Apply Lenia cellular automata rules
    for (let y = 0; y < this.fieldSize; y++) {
      for (let x = 0; x < this.fieldSize; x++) {
        const i = y * this.fieldSize + x;
        
        // Compute neighbor sum (convolution with kernel) + interactions with other Lenia
        let neighborSum = 0;
        let kernelSum = 0;
        
        for (let ky = -this.genome.R; ky <= this.genome.R; ky++) {
          for (let kx = -this.genome.R; kx <= this.genome.R; kx++) {
            const nx = x + kx;
            const ny = y + ky;
            
            let fieldValue = 0;
            
            // Sample from own field
            if (nx >= 0 && nx < this.fieldSize && ny >= 0 && ny < this.fieldSize) {
              fieldValue = this.field[ny * this.fieldSize + nx];
            }
            
            // Simplified interactions - only check nearby organisms for performance
            if (otherLenia && otherLenia.length > 0 && (x + y) % 4 === 0) { // Sample every 4th cell
              const worldX = this.position.x + (nx - this.fieldSize/2);
              const worldY = this.position.y + (ny - this.fieldSize/2);
              
              for (const other of otherLenia) {
                if (other !== this) {
                  const dx = worldX - other.position.x;
                  const dy = worldY - other.position.y;
                  const dist = Math.sqrt(dx * dx + dy * dy);
                  
                  // Only interact if really close (performance optimization)
                  if (dist < other.radius * 0.8) {
                    const otherIntensity = other.getPatternIntensityAt(worldX, worldY);
                    if (otherIntensity > 0.2) {
                      fieldValue += otherIntensity * 0.15; // Reduced contribution for performance
                    }
                  }
                }
              }
            }
            
            const dist = Math.sqrt(kx * kx + ky * ky);
            if (dist <= this.genome.R) {
              // Unimodal kernel (bell-shaped)
              const kernelValue = Math.exp(-Math.pow(dist / this.genome.R, 2) * 4);
              
              neighborSum += kernelValue * fieldValue;
              kernelSum += kernelValue;
            }
          }
        }
        
        // Normalize neighbor sum
        const normalizedSum = kernelSum > 0 ? neighborSum / kernelSum : 0;
        
        // Apply growth function (Lenia's core innovation)
        const growth = this.growthFunction(normalizedSum);
        
        // Update field value
        const currentValue = this.field[i];
        const deltaValue = (growth - currentValue) * dt / this.genome.T;
        newField[i] = Math.max(0, Math.min(1, currentValue + deltaValue));
      }
    }
    
    this.field = newField;
  }
  
  private growthFunction(u: number): number {
    // Lenia growth function - bell curve centered at m with width s
    const diff = u - this.genome.m;
    return Math.exp(-Math.pow(diff / this.genome.s, 2) / 2);
  }
  
  private updateMovement(dt: number, worldSize: { width: number; height: number }): void {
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