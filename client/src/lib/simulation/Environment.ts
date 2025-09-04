import { randomInRange } from '../utils/MathUtils';

export interface Cell {
  type: 'land' | 'water';
  resources: {
    R1: number; // Food resource
    R2: number; // Water resource
  };
  generationRate: {
    R1: number;
    R2: number;
  };
}

export interface ResourceStats {
  totalR1: number;
  totalR2: number;
  avgR1: number;
  avgR2: number;
}

export class Environment {
  public readonly width: number;
  public readonly height: number;
  public readonly waterPercentage: number;
  private grid: Cell[][];
  private diffusionRate = 0.1;
  
  constructor(width: number, height: number, waterPercentage: number = 0.3) {
    this.width = width;
    this.height = height;
    this.waterPercentage = waterPercentage;
    this.grid = [];
    
    this.generateTerrain();
    this.initializeResources();
  }

  private generateTerrain(): void {
    // Initialize grid
    for (let y = 0; y < this.height; y++) {
      this.grid[y] = [];
      for (let x = 0; x < this.width; x++) {
        this.grid[y][x] = {
          type: 'land',
          resources: { R1: 0, R2: 0 },
          generationRate: { R1: 0, R2: 0 }
        };
      }
    }
    
    // Generate water patches using simple noise-like approach
    const numWaterPatches = Math.floor(this.width * this.height * this.waterPercentage / 100);
    
    for (let i = 0; i < numWaterPatches; i++) {
      const centerX = Math.floor(Math.random() * this.width);
      const centerY = Math.floor(Math.random() * this.height);
      const radius = Math.floor(randomInRange(3, 8));
      
      // Create circular water patches
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const x = Math.floor((centerX + dx + this.width) % this.width);
          const y = Math.floor((centerY + dy + this.height) % this.height);
          const dist = Math.sqrt(dx * dx + dy * dy);
          
          if (dist <= radius && Math.random() < 0.7) {
            this.grid[y][x].type = 'water';
          }
        }
      }
    }
    
    // Set generation rates based on terrain type
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const cell = this.grid[y][x];
        if (cell.type === 'land') {
          // Land generates more R1 (food)
          cell.generationRate.R1 = randomInRange(0.008, 0.015);
          cell.generationRate.R2 = randomInRange(0.002, 0.006);
        } else {
          // Water generates more R2 (water resource)
          cell.generationRate.R1 = randomInRange(0.002, 0.005);
          cell.generationRate.R2 = randomInRange(0.010, 0.020);
        }
      }
    }
  }

  private initializeResources(): void {
    // Initialize with some base resource levels
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const cell = this.grid[y][x];
        cell.resources.R1 = randomInRange(0.1, 0.3);
        cell.resources.R2 = randomInRange(0.1, 0.3);
      }
    }
  }

  update(deltaTime: number, settings: any): void {
    // Generate resources
    this.generateResources(deltaTime, settings);
    
    // Diffuse resources
    this.diffuseResources(deltaTime);
    
    // Clamp values
    this.clampResources();
  }

  private generateResources(deltaTime: number, settings: any): void {
    const foodMultiplier = settings.foodAmount || 0.5;
    const waterMultiplier = settings.waterAmount || 0.5;
    
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const cell = this.grid[y][x];
        
        // Generate resources based on terrain and settings
        cell.resources.R1 += cell.generationRate.R1 * deltaTime * foodMultiplier;
        cell.resources.R2 += cell.generationRate.R2 * deltaTime * waterMultiplier;
        
        // Add some randomness
        cell.resources.R1 += randomInRange(-0.001, 0.001) * deltaTime;
        cell.resources.R2 += randomInRange(-0.001, 0.001) * deltaTime;
      }
    }
  }

  private diffuseResources(deltaTime: number): void {
    const diffusion = this.diffusionRate * deltaTime;
    
    // Create temporary arrays for new values
    const newR1: number[][] = [];
    const newR2: number[][] = [];
    
    for (let y = 0; y < this.height; y++) {
      newR1[y] = [];
      newR2[y] = [];
      
      for (let x = 0; x < this.width; x++) {
        let r1Sum = 0;
        let r2Sum = 0;
        let count = 0;
        
        // Sample neighbors (including self)
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = (x + dx + this.width) % this.width;
            const ny = (y + dy + this.height) % this.height;
            
            r1Sum += this.grid[ny][nx].resources.R1;
            r2Sum += this.grid[ny][nx].resources.R2;
            count++;
          }
        }
        
        const avgR1 = r1Sum / count;
        const avgR2 = r2Sum / count;
        
        // Blend current value with neighbor average
        newR1[y][x] = this.grid[y][x].resources.R1 * (1 - diffusion) + avgR1 * diffusion;
        newR2[y][x] = this.grid[y][x].resources.R2 * (1 - diffusion) + avgR2 * diffusion;
      }
    }
    
    // Apply new values
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        this.grid[y][x].resources.R1 = newR1[y][x];
        this.grid[y][x].resources.R2 = newR2[y][x];
      }
    }
  }

  private clampResources(): void {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const cell = this.grid[y][x];
        cell.resources.R1 = Math.max(0, Math.min(1, cell.resources.R1));
        cell.resources.R2 = Math.max(0, Math.min(1, cell.resources.R2));
      }
    }
  }

  getCell(x: number, y: number): Cell {
    const wrappedX = ((x % this.width) + this.width) % this.width;
    const wrappedY = ((y % this.height) + this.height) % this.height;
    return this.grid[Math.floor(wrappedY)][Math.floor(wrappedX)];
  }

  consumeResource(x: number, y: number, resourceType: 'R1' | 'R2', amount: number): number {
    const cell = this.getCell(x, y);
    const available = cell.resources[resourceType];
    const consumed = Math.min(available, amount);
    cell.resources[resourceType] -= consumed;
    return consumed;
  }

  getResourceStats(): ResourceStats {
    let totalR1 = 0;
    let totalR2 = 0;
    let count = 0;
    
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const cell = this.grid[y][x];
        totalR1 += cell.resources.R1;
        totalR2 += cell.resources.R2;
        count++;
      }
    }
    
    return {
      totalR1,
      totalR2,
      avgR1: totalR1 / count,
      avgR2: totalR2 / count
    };
  }
}
