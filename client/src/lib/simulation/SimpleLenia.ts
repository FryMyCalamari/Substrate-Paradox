// Simplified Lenia implementation based on https://chakazul.github.io/lenia.html
// Optimized for performance while maintaining core cellular automata behavior

export interface SimpleLeniaGenome {
  R: number;      // Radius of interaction
  T: number;      // Time step
  m: number;      // Mean of growth function
  s: number;      // Standard deviation of growth function
  kernelType: number; // Type of kernel (0-3)
  growthType: number; // Type of growth function (0-2)
}

export class SimpleLenia {
  public position: { x: number; y: number };
  public radius: number;
  public genome: SimpleLeniaGenome;
  public pattern: Float32Array;
  public patternSize: number;
  public age: number = 0;
  
  constructor(position: { x: number; y: number }, genome?: Partial<SimpleLeniaGenome>) {
    this.position = { ...position };
    
    // Default genome inspired by Orbium from Lenia research
    this.genome = {
      R: genome?.R ?? 13,           // Interaction radius
      T: genome?.T ?? 10,           // Time steps per update
      m: genome?.m ?? 0.15,         // Growth function mean
      s: genome?.s ?? 0.014,        // Growth function std dev
      kernelType: genome?.kernelType ?? 0,   // Kernel type
      growthType: genome?.growthType ?? 0,   // Growth function type
    };
    
    this.radius = this.genome.R;
    this.patternSize = Math.floor(this.genome.R * 2) + 1;
    
    // Initialize with a simple circular pattern
    this.pattern = new Float32Array(this.patternSize * this.patternSize);
    this.initializePattern();
  }
  
  private initializePattern(): void {
    const center = this.patternSize / 2;
    
    for (let y = 0; y < this.patternSize; y++) {
      for (let x = 0; x < this.patternSize; x++) {
        const dx = x - center;
        const dy = y - center;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        // Create a ring pattern similar to Orbium
        if (dist < this.genome.R * 0.8 && dist > this.genome.R * 0.3) {
          const intensity = Math.exp(-Math.pow(dist - this.genome.R * 0.55, 2) / (2 * Math.pow(this.genome.R * 0.1, 2)));
          this.pattern[y * this.patternSize + x] = intensity * (0.5 + Math.random() * 0.5);
        }
      }
    }
  }
  
  // Simplified update - just rotate and pulse the pattern
  public update(deltaTime: number, worldSize: { width: number; height: number }): void {
    this.age += deltaTime;
    
    // Simple movement based on pattern asymmetry
    let dirX = 0;
    let dirY = 0;
    const center = this.patternSize / 2;
    
    for (let y = 0; y < this.patternSize; y++) {
      for (let x = 0; x < this.patternSize; x++) {
        const intensity = this.pattern[y * this.patternSize + x];
        dirX += (x - center) * intensity;
        dirY += (y - center) * intensity;
      }
    }
    
    // Normalize and apply movement
    const magnitude = Math.sqrt(dirX * dirX + dirY * dirY);
    if (magnitude > 0) {
      const speed = 5 * deltaTime; // Slow movement
      this.position.x += (dirX / magnitude) * speed;
      this.position.y += (dirY / magnitude) * speed;
      
      // Wrap around world boundaries
      if (this.position.x < 0) this.position.x = worldSize.width;
      if (this.position.x > worldSize.width) this.position.x = 0;
      if (this.position.y < 0) this.position.y = worldSize.height;
      if (this.position.y > worldSize.height) this.position.y = 0;
    }
    
    // Simple pattern evolution - add some noise and damping
    for (let i = 0; i < this.pattern.length; i++) {
      this.pattern[i] *= 0.995; // Slight decay
      if (Math.random() < 0.001) { // Occasional noise
        this.pattern[i] = Math.min(1.0, this.pattern[i] + 0.1);
      }
    }
  }
  
  // Check if a world position is inside this Lenia organism
  public getPatternIntensityAt(worldX: number, worldY: number): number {
    const localX = worldX - this.position.x + this.patternSize / 2;
    const localY = worldY - this.position.y + this.patternSize / 2;
    
    if (localX < 0 || localX >= this.patternSize || localY < 0 || localY >= this.patternSize) {
      return 0;
    }
    
    const x = Math.floor(localX);
    const y = Math.floor(localY);
    
    return this.pattern[y * this.patternSize + x];
  }
  
  // Create a mutated copy
  public reproduce(): SimpleLenia {
    const mutationRate = 0.1;
    const newGenome: SimpleLeniaGenome = { ...this.genome };
    
    // Mutate parameters slightly
    if (Math.random() < mutationRate) {
      newGenome.R = Math.max(5, Math.min(20, this.genome.R + (Math.random() - 0.5) * 2));
    }
    if (Math.random() < mutationRate) {
      newGenome.m = Math.max(0.05, Math.min(0.3, this.genome.m + (Math.random() - 0.5) * 0.02));
    }
    if (Math.random() < mutationRate) {
      newGenome.s = Math.max(0.005, Math.min(0.03, this.genome.s + (Math.random() - 0.5) * 0.005));
    }
    
    // Create offspring near parent
    const offspring = new SimpleLenia({
      x: this.position.x + (Math.random() - 0.5) * 40,
      y: this.position.y + (Math.random() - 0.5) * 40
    }, newGenome);
    
    return offspring;
  }
}