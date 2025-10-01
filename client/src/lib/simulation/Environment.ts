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
    
    // Generate fewer but larger water bodies for more natural ponds
    const numWaterBodies = Math.floor(this.width * this.height * this.waterPercentage / 400); // Fewer centers
    
    for (let i = 0; i < numWaterBodies; i++) {
      const centerX = Math.floor(Math.random() * this.width);
      const centerY = Math.floor(Math.random() * this.height);
      const baseRadius = randomInRange(15, 30); // Much larger base radius
      
      // Create irregular water bodies using multiple overlapping circles
      const numSubCircles = Math.floor(randomInRange(3, 8));
      for (let j = 0; j < numSubCircles; j++) {
        const offsetX = randomInRange(-baseRadius * 0.5, baseRadius * 0.5);
        const offsetY = randomInRange(-baseRadius * 0.5, baseRadius * 0.5);
        const subRadius = baseRadius * randomInRange(0.6, 1.2);
        
        const subCenterX = centerX + offsetX;
        const subCenterY = centerY + offsetY;
        
        // Fill the sub-circle
        for (let dy = -subRadius; dy <= subRadius; dy++) {
          for (let dx = -subRadius; dx <= subRadius; dx++) {
            const x = Math.floor((subCenterX + dx + this.width) % this.width);
            const y = Math.floor((subCenterY + dy + this.height) % this.height);
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            // Use a more organic shape with noise
            const noise = Math.sin(x * 0.1) * Math.cos(y * 0.1) * 3;
            const effectiveRadius = subRadius + noise;
            
            if (dist <= effectiveRadius && Math.random() < 0.9) { // Higher probability for solid water bodies
              this.grid[y][x].type = 'water';
            }
          }
        }
      }
    }
    
    // Post-process to smooth water edges and create more natural shapes
    this.smoothWaterBodies();
    
    // Adjust to match exact water percentage
    this.adjustWaterPercentage();
  }
  
  private adjustWaterPercentage(): void {
    // Count current water cells
    let waterCount = 0;
    const totalCells = this.width * this.height;
    
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.grid[y][x].type === 'water') {
          waterCount++;
        }
      }
    }
    
    const currentPercentage = waterCount / totalCells;
    const targetWaterCount = Math.floor(totalCells * this.waterPercentage);
    const diff = targetWaterCount - waterCount;
    
    if (diff > 0) {
      // Need more water - convert land cells near water
      for (let i = 0; i < Math.abs(diff); i++) {
        let attempts = 0;
        while (attempts < 100) {
          const x = Math.floor(Math.random() * this.width);
          const y = Math.floor(Math.random() * this.height);
          
          if (this.grid[y][x].type === 'land') {
            // Check if near water
            let hasWaterNeighbor = false;
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                const nx = (x + dx + this.width) % this.width;
                const ny = (y + dy + this.height) % this.height;
                if (this.grid[ny][nx].type === 'water') {
                  hasWaterNeighbor = true;
                  break;
                }
              }
              if (hasWaterNeighbor) break;
            }
            
            if (hasWaterNeighbor || attempts > 50) {
              this.grid[y][x].type = 'water';
              break;
            }
          }
          attempts++;
        }
      }
    } else if (diff < 0) {
      // Need less water - convert water cells on edges
      for (let i = 0; i < Math.abs(diff); i++) {
        let attempts = 0;
        while (attempts < 100) {
          const x = Math.floor(Math.random() * this.width);
          const y = Math.floor(Math.random() * this.height);
          
          if (this.grid[y][x].type === 'water') {
            // Check if on edge of water body
            let hasLandNeighbor = false;
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                const nx = (x + dx + this.width) % this.width;
                const ny = (y + dy + this.height) % this.height;
                if (this.grid[ny][nx].type === 'land') {
                  hasLandNeighbor = true;
                  break;
                }
              }
              if (hasLandNeighbor) break;
            }
            
            if (hasLandNeighbor || attempts > 50) {
              this.grid[y][x].type = 'land';
              break;
            }
          }
          attempts++;
        }
      }
    }
  }

  private smoothWaterBodies(): void {
    // Apply cellular automata-like smoothing to create more natural water shapes
    const newGrid: Cell[][] = [];
    for (let y = 0; y < this.height; y++) {
      newGrid[y] = [];
      for (let x = 0; x < this.width; x++) {
        newGrid[y][x] = { ...this.grid[y][x] };
      }
    }

    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        let waterNeighbors = 0;
        let totalNeighbors = 0;

        // Check 3x3 neighborhood
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = (x + dx + this.width) % this.width;
            const ny = (y + dy + this.height) % this.height;
            
            if (this.grid[ny][nx].type === 'water') {
              waterNeighbors++;
            }
            totalNeighbors++;
          }
        }

        // Apply smoothing rules
        if (this.grid[y][x].type === 'water') {
          // Water stays water if it has enough water neighbors
          if (waterNeighbors < 4) {
            newGrid[y][x].type = 'land';
          }
        } else {
          // Land becomes water if it has many water neighbors
          if (waterNeighbors > 6) {
            newGrid[y][x].type = 'water';
          }
        }
      }
    }

    this.grid = newGrid;
  }

  private initializeResources(): void {
    // Set generation rates and initialize resources based on terrain type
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
        
        // Initialize with some base resource levels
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
    // Safety check for invalid coordinates
    if (!isFinite(x) || !isFinite(y)) {
      return { type: 'land', resources: { R1: 0.5, R2: 0.5 }, generationRate: { R1: 0.01, R2: 0.01 } };
    }
    
    const wrappedX = ((x % this.width) + this.width) % this.width;
    const wrappedY = ((y % this.height) + this.height) % this.height;
    const gridX = Math.floor(wrappedX);
    const gridY = Math.floor(wrappedY);
    
    // Additional safety bounds check
    if (gridX < 0 || gridX >= this.width || gridY < 0 || gridY >= this.height) {
      return { type: 'land', resources: { R1: 0.5, R2: 0.5 }, generationRate: { R1: 0.01, R2: 0.01 } };
    }
    
    return this.grid[gridY][gridX];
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
