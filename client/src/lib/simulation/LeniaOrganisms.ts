import { Vector2, randomInRange, wrap } from '../utils/MathUtils';

export interface LeniaGenome {
  kernelRadius: number;
  kernelPeaks: number[];
  growthMean: number;
  growthStd: number;
  feedingEfficiency: number;
  reproductionThreshold: number;
}

export class LeniaOrganism {
  id: string;
  position: Vector2;
  genome: LeniaGenome;
  energy: number;
  age: number;
  radius: number;
  pattern: Float32Array; // Internal cellular automaton pattern
  patternSize: number;
  
  constructor(position: Vector2, genome?: Partial<LeniaGenome>) {
    this.id = Math.random().toString(36).substr(2, 9);
    this.position = { ...position };
    this.energy = 80 + Math.random() * 40; // 80-120 energy
    this.age = 0;
    this.patternSize = 32;
    this.pattern = new Float32Array(this.patternSize * this.patternSize);
    
    // Default genome with some randomization
    this.genome = {
      kernelRadius: genome?.kernelRadius ?? randomInRange(8, 16),
      kernelPeaks: genome?.kernelPeaks ?? [randomInRange(0.1, 0.3), randomInRange(0.6, 0.9)],
      growthMean: genome?.growthMean ?? randomInRange(0.12, 0.18),
      growthStd: genome?.growthStd ?? randomInRange(0.01, 0.03),
      feedingEfficiency: genome?.feedingEfficiency ?? randomInRange(0.8, 1.2),
      reproductionThreshold: genome?.reproductionThreshold ?? randomInRange(120, 150)
    };
    
    this.radius = this.genome.kernelRadius;
    this.initializePattern();
  }

  private initializePattern(): void {
    // Initialize with a simple circular pattern
    const centerX = this.patternSize / 2;
    const centerY = this.patternSize / 2;
    const radius = this.patternSize / 4;
    
    for (let y = 0; y < this.patternSize; y++) {
      for (let x = 0; x < this.patternSize; x++) {
        const dx = x - centerX;
        const dy = y - centerY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < radius) {
          const intensity = 1.0 - (distance / radius);
          this.pattern[y * this.patternSize + x] = intensity * (0.5 + Math.random() * 0.5);
        } else {
          this.pattern[y * this.patternSize + x] = 0;
        }
      }
    }
  }

  update(deltaTime: number, worldSize: { width: number; height: number }): void {
    this.age += deltaTime;
    
    // Update internal pattern using Lenia-like rules
    this.updatePattern();
    
    // Simple movement based on pattern asymmetry
    this.updateMovement(deltaTime, worldSize);
    
    // Energy consumption
    this.energy -= deltaTime * 2; // Base metabolism
    
    // Die if energy is too low
    if (this.energy <= 0) {
      this.energy = 0;
    }
  }

  private updatePattern(): void {
    const newPattern = new Float32Array(this.pattern.length);
    const radius = this.genome.kernelRadius; // Keep as float for smoother calculations
    
    for (let y = 0; y < this.patternSize; y++) {
      for (let x = 0; x < this.patternSize; x++) {
        let sum = 0;
        let weightSum = 0;
        
        // Use higher resolution kernel sampling for smoother results
        const kernelSamples = Math.ceil(radius * 2 + 1);
        for (let dy = -radius; dy <= radius; dy += 0.5) {
          for (let dx = -radius; dx <= radius; dx += 0.5) {
            const nx = ((x + dx) + this.patternSize) % this.patternSize;
            const ny = ((y + dy) + this.patternSize) % this.patternSize;
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            if (dist <= radius) {
              const weight = this.getKernelWeight(dist / radius);
              // Bilinear interpolation for smoother sampling
              const value = this.samplePatternBilinear(nx, ny);
              sum += value * weight;
              weightSum += weight;
            }
          }
        }
        
        if (weightSum > 0) {
          const u = sum / weightSum;
          const growth = this.growthFunction(u);
          // Apply temporal smoothing for more stable patterns
          newPattern[y * this.patternSize + x] = this.pattern[y * this.patternSize + x] * 0.1 + growth * 0.9;
        } else {
          newPattern[y * this.patternSize + x] = this.pattern[y * this.patternSize + x] * 0.95; // Gradual decay
        }
      }
    }
    
    this.pattern = newPattern;
  }

  private samplePatternBilinear(x: number, y: number): number {
    const x0 = Math.floor(x) % this.patternSize;
    const y0 = Math.floor(y) % this.patternSize;
    const x1 = (x0 + 1) % this.patternSize;
    const y1 = (y0 + 1) % this.patternSize;
    
    const fx = x - Math.floor(x);
    const fy = y - Math.floor(y);
    
    const v00 = this.pattern[y0 * this.patternSize + x0];
    const v10 = this.pattern[y0 * this.patternSize + x1];
    const v01 = this.pattern[y1 * this.patternSize + x0];
    const v11 = this.pattern[y1 * this.patternSize + x1];
    
    const v0 = v00 * (1 - fx) + v10 * fx;
    const v1 = v01 * (1 - fx) + v11 * fx;
    
    return v0 * (1 - fy) + v1 * fy;
  }

  private getKernelWeight(normalizedDistance: number): number {
    // Multi-peak kernel based on genome - more sophisticated than simple gaussian
    let weight = 0;
    for (const peak of this.genome.kernelPeaks) {
      const diff = normalizedDistance - peak;
      weight += Math.exp(-diff * diff / 0.015); // Slightly wider for smoother blending
    }
    // Add some oscillation for more interesting patterns
    weight *= (1 + 0.1 * Math.sin(normalizedDistance * Math.PI * 6));
    return Math.max(0, weight);
  }

  private growthFunction(u: number): number {
    // Gaussian growth function
    const diff = u - this.genome.growthMean;
    const growth = Math.exp(-diff * diff / (2 * this.genome.growthStd * this.genome.growthStd));
    return Math.max(0, Math.min(1, growth));
  }

  private updateMovement(deltaTime: number, worldSize: { width: number; height: number }): void {
    // Calculate movement direction based on pattern asymmetry
    let dirX = 0;
    let dirY = 0;
    const centerX = this.patternSize / 2;
    const centerY = this.patternSize / 2;
    
    for (let y = 0; y < this.patternSize; y++) {
      for (let x = 0; x < this.patternSize; x++) {
        const intensity = this.pattern[y * this.patternSize + x];
        dirX += (x - centerX) * intensity;
        dirY += (y - centerY) * intensity;
      }
    }
    
    // Normalize and apply movement
    const magnitude = Math.sqrt(dirX * dirX + dirY * dirY);
    if (magnitude > 0) {
      const speed = 8 * deltaTime; // Movement speed (reduced for smoother motion)
      this.position.x += (dirX / magnitude) * speed;
      this.position.y += (dirY / magnitude) * speed;
      
      // Wrap around world boundaries (toroidal topology)
      this.position.x = wrap(this.position.x, 0, worldSize.width);
      this.position.y = wrap(this.position.y, 0, worldSize.height);
    }
  }

  feedOnResource(amount: number): number {
    const consumed = Math.min(amount, 10 * this.genome.feedingEfficiency);
    this.energy += consumed * 0.8; // Convert resource to energy with efficiency
    return consumed;
  }

  canReproduce(): boolean {
    return this.energy > this.genome.reproductionThreshold;
  }

  reproduce(): LeniaOrganism | null {
    if (!this.canReproduce()) return null;
    
    // Create mutated genome
    const mutatedGenome: LeniaGenome = {
      kernelRadius: Math.max(5, this.genome.kernelRadius + randomInRange(-1, 1)),
      kernelPeaks: this.genome.kernelPeaks.map(peak => 
        Math.max(0.1, Math.min(0.9, peak + randomInRange(-0.05, 0.05)))
      ),
      growthMean: Math.max(0.1, Math.min(0.2, this.genome.growthMean + randomInRange(-0.01, 0.01))),
      growthStd: Math.max(0.005, Math.min(0.05, this.genome.growthStd + randomInRange(-0.002, 0.002))),
      feedingEfficiency: Math.max(0.5, Math.min(1.5, this.genome.feedingEfficiency + randomInRange(-0.1, 0.1))),
      reproductionThreshold: Math.max(100, this.genome.reproductionThreshold + randomInRange(-10, 10))
    };
    
    // Create offspring near parent
    const offsetAngle = Math.random() * 2 * Math.PI;
    const offsetDistance = this.radius * 1.5;
    const offspringPosition: Vector2 = {
      x: this.position.x + Math.cos(offsetAngle) * offsetDistance,
      y: this.position.y + Math.sin(offsetAngle) * offsetDistance
    };
    
    // Both parent and offspring lose energy
    this.energy -= 40;
    
    const offspring = new LeniaOrganism(offspringPosition, mutatedGenome);
    offspring.energy = 60; // Start with moderate energy
    
    return offspring;
  }

  isDead(): boolean {
    return this.energy <= 0;
  }

  getPatternIntensityAt(x: number, y: number): number {
    // Get pattern intensity at world coordinates relative to organism position
    const localX = Math.floor((x - this.position.x + this.patternSize / 2) % this.patternSize);
    const localY = Math.floor((y - this.position.y + this.patternSize / 2) % this.patternSize);
    
    if (localX < 0 || localX >= this.patternSize || localY < 0 || localY >= this.patternSize) {
      return 0;
    }
    
    return this.pattern[localY * this.patternSize + localX];
  }
}
