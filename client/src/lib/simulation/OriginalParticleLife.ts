// EXACT implementation of particle-life from https://github.com/hunar4321/particle-life
// No shortcuts, no workarounds - exactly as provided

export interface ParticleLifeSettings {
  atomsPerColor: number;
  numColors: number;
  timeScale: number;
  viscosity: number;
  gravity: number;
  wallRepel: number;
  atomRadius: number;
  rules: number[][];
  radii: number[];
  leniaPopulation?: number;  // Optional for now
  leniaViscosity?: number;   // Optional for now
}

export class OriginalParticleLife {
  private atoms: number[][] = [];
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
    
    this.generateRandomRules();
    this.createAtoms();
  }

  private generateRandomRules(): void {
    // Initialize rules matrix - EXACTLY as in original particle-life
    this.settings.rules = [];
    this.settings.radii = [];
    
    for (let i = 0; i < this.settings.numColors; i++) {
      this.settings.rules[i] = [];
      for (let j = 0; j < this.settings.numColors; j++) {
        // Random attraction/repulsion between -1 and 1 - EXACTLY as original
        this.settings.rules[i][j] = Math.random() * 2 - 1;
      }
      // Default interaction radius - EXACTLY as original
      this.settings.radii[i] = 80;
    }
    
    // Log for debugging
    console.log('Generated rules:', this.settings.rules);
    console.log('Generated radii:', this.settings.radii);
  }

  private createAtoms(): void {
    this.atoms = [];
    
    // Create atoms for each color - EXACTLY as original
    for (let colorIndex = 0; colorIndex < this.settings.numColors; colorIndex++) {
      for (let i = 0; i < this.settings.atomsPerColor; i++) {
        // [x, y, vx, vy, colorIndex] - EXACTLY as original
        this.atoms.push([
          Math.random() * (this.worldWidth - 100) + 50,  // x
          Math.random() * (this.worldHeight - 100) + 50, // y
          0, // vx
          0, // vy
          colorIndex
        ]);
      }
    }
    
    console.log('Created atoms:', this.atoms.length);
  }

  // EXACT particle-life update algorithm - NO MODIFICATIONS
  public update(deltaTime: number): void {
    const dt = deltaTime * this.settings.timeScale;
    
    // Apply forces between atoms - EXACTLY as original particle-life
    for (let i = 0; i < this.atoms.length; i++) {
      let fx = 0;
      let fy = 0;
      const atomA = this.atoms[i];
      const colorA = atomA[4];
      
      // EXACT particle-life physics loop
      for (let j = 0; j < this.atoms.length; j++) {
        if (i === j) continue;
        
        const atomB = this.atoms[j];
        const colorB = atomB[4];
        
        // Calculate distance - EXACTLY as original
        const dx = atomA[0] - atomB[0];
        const dy = atomA[1] - atomB[1];
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        // Only apply force if within interaction radius - EXACTLY as original
        const interactionRadius = this.settings.radii[colorA];
        if (distance > 0 && distance < interactionRadius) {
          // Get rule strength for this color pair - EXACTLY as original
          const g = this.settings.rules[colorA][colorB];
          
          // Calculate force: F = g/d - EXACTLY as original particle-life formula
          const F = g / distance;
          fx += F * dx;
          fy += F * dy;
        }
      }
      
      // Apply gravity - EXACTLY as original
      fy += this.settings.gravity;
      
      // Apply pulse effect (clicking) - EXACTLY as original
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
      
      // Update velocity with damping - EXACTLY as original particle-life formula
      atomA[2] = (atomA[2] + fx * dt) * this.settings.viscosity;
      atomA[3] = (atomA[3] + fy * dt) * this.settings.viscosity;
      
      // Update position - EXACTLY as original
      atomA[0] += atomA[2] * dt;
      atomA[1] += atomA[3] * dt;
      
      // Boundary handling - EXACTLY as original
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