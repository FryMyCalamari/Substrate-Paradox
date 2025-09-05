// Simple but highly efficient particle life implementation based on 
// https://github.com/hunar4321/particle-life
// Core algorithm is intentionally simple for maximum performance

export interface ParticleLifeSettings {
  atomsPerColor: number;
  numColors: number;
  timeScale: number;
  viscosity: number;
  gravity: number;
  wallRepel: number;
  atomRadius: number;
  // Rules matrix: rules[color1][color2] = attraction/repulsion (-1 to 1)
  rules: number[][];
  // Interaction radius for each color
  radii: number[];
}

export interface Atom {
  // Using array for performance: [x, y, vx, vy, colorIndex]
  data: number[];
}

export class ParticleLife {
  private atoms: number[][] = []; // Array of [x, y, vx, vy, colorIndex]
  private settings: ParticleLifeSettings;
  private worldWidth: number;
  private worldHeight: number;
  private colors: string[] = ['green', 'red', 'orange', 'cyan', 'magenta', 'yellow', 'white'];
  private pulse = 0;
  private pulseX = 0;
  private pulseY = 0;

  constructor(worldWidth: number, worldHeight: number, settings: ParticleLifeSettings) {
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.settings = settings;
    this.initialize();
  }

  private initialize(): void {
    this.atoms = [];
    this.generateRandomRules();
    this.createAtoms();
  }

  private generateRandomRules(): void {
    // Initialize rules matrix
    this.settings.rules = [];
    this.settings.radii = [];
    
    for (let i = 0; i < this.settings.numColors; i++) {
      this.settings.rules[i] = [];
      for (let j = 0; j < this.settings.numColors; j++) {
        // Random attraction/repulsion between -1 and 1
        this.settings.rules[i][j] = Math.random() * 2 - 1;
      }
      // Default interaction radius
      this.settings.radii[i] = 80;
    }
  }

  private randomX(): number {
    return Math.random() * (this.worldWidth - 100) + 50;
  }

  private randomY(): number {
    return Math.random() * (this.worldHeight - 100) + 50;
  }

  private createAtoms(): void {
    this.atoms = [];
    
    // Create atoms for each color
    for (let colorIndex = 0; colorIndex < this.settings.numColors; colorIndex++) {
      for (let i = 0; i < this.settings.atomsPerColor; i++) {
        // [x, y, vx, vy, colorIndex]
        this.atoms.push([
          this.randomX(),
          this.randomY(), 
          0, // vx
          0, // vy
          colorIndex
        ]);
      }
    }
  }

  public update(deltaTime: number): void {
    const dt = deltaTime * this.settings.timeScale;
    
    // Apply forces between atoms
    for (let i = 0; i < this.atoms.length; i++) {
      let fx = 0;
      let fy = 0;
      const atomA = this.atoms[i];
      const colorA = atomA[4];
      
      for (let j = 0; j < this.atoms.length; j++) {
        if (i === j) continue;
        
        const atomB = this.atoms[j];
        const colorB = atomB[4];
        
        // Calculate distance
        const dx = atomA[0] - atomB[0];
        const dy = atomA[1] - atomB[1];
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        // Only apply force if within interaction radius
        const interactionRadius = this.settings.radii[colorA];
        if (distance > 0 && distance < interactionRadius) {
          // Get rule strength for this color pair
          const g = this.settings.rules[colorA][colorB];
          
          // Calculate force: F = g/d
          const F = g / distance;
          fx += F * dx;
          fy += F * dy;
        }
      }
      
      // Apply gravity
      fy += this.settings.gravity;
      
      // Apply pulse effect (clicking)
      if (this.pulse > 0) {
        const pulseDx = atomA[0] - this.pulseX;
        const pulseDy = atomA[1] - this.pulseY;
        const pulseDist = Math.sqrt(pulseDx * pulseDx + pulseDy * pulseDy);
        if (pulseDist > 0 && pulseDist < 100) {
          const pulseForce = this.pulse / pulseDist;
          fx += pulseForce * pulseDx;
          fy += pulseForce * pulseDy;
        }
      }
      
      // Update velocity with damping (viscosity)
      atomA[2] = (atomA[2] + fx * dt) * this.settings.viscosity;
      atomA[3] = (atomA[3] + fy * dt) * this.settings.viscosity;
      
      // Update position
      atomA[0] += atomA[2] * dt;
      atomA[1] += atomA[3] * dt;
      
      // Boundary handling with wall repulsion
      if (atomA[0] <= this.settings.wallRepel) {
        atomA[2] = Math.abs(atomA[2]);
        atomA[0] = this.settings.wallRepel;
      } else if (atomA[0] >= this.worldWidth - this.settings.wallRepel) {
        atomA[2] = -Math.abs(atomA[2]);
        atomA[0] = this.worldWidth - this.settings.wallRepel;
      }
      
      if (atomA[1] <= this.settings.wallRepel) {
        atomA[3] = Math.abs(atomA[3]);
        atomA[1] = this.settings.wallRepel;
      } else if (atomA[1] >= this.worldHeight - this.settings.wallRepel) {
        atomA[3] = -Math.abs(atomA[3]);
        atomA[1] = this.worldHeight - this.settings.wallRepel;
      }
    }
    
    // Decay pulse effect
    if (this.pulse > 0) {
      this.pulse -= dt * 20;
      if (this.pulse < 0) this.pulse = 0;
    }
  }

  public addPulse(x: number, y: number, strength: number = 10): void {
    this.pulse = strength;
    this.pulseX = x;
    this.pulseY = y;
  }

  public getAtoms(): number[][] {
    return this.atoms;
  }

  public getColors(): string[] {
    return this.colors.slice(0, this.settings.numColors);
  }

  public updateSettings(newSettings: Partial<ParticleLifeSettings>): void {
    Object.assign(this.settings, newSettings);
    
    // If number of colors changed, reinitialize
    if (newSettings.numColors !== undefined) {
      this.generateRandomRules();
      this.createAtoms();
    }
  }

  public randomizeRules(): void {
    this.generateRandomRules();
  }

  public reset(): void {
    this.createAtoms();
  }

  public getSettings(): ParticleLifeSettings {
    return this.settings;
  }
}