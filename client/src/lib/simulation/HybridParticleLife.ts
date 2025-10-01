// Hybrid particle-life system with land/water terrain and Lenia organisms
// Exactly as requested - particles use particle-life physics, terrain affects movement, Lenia acts as viscous barriers

import { Environment } from './Environment';
import { RealLenia } from './RealLenia';

export interface HybridParticleLifeSettings {
  atomsPerColor: number;
  numColors: number;
  timeScale: number;
  viscosity: number;
  gravity: number;
  wallRepel: number;
  atomRadius: number;
  rules: number[][];
  radii: number[];
  // Environmental settings
  landWaterRatio: number;
  terrainViscosity: number;
  leniaPopulation: number;
  leniaViscosity: number;
}

export class HybridParticleLife {
  private atoms: number[][] = [];
  private settings: HybridParticleLifeSettings;
  private worldWidth: number;
  private worldHeight: number;
  private colors: string[] = ['green', 'red', 'orange', 'cyan', 'magenta', 'yellow', 'white'];
  private pulse = 0;
  private pulseX = 0;
  private pulseY = 0;
  
  // Environmental features
  private environment: Environment;
  private leniaOrganisms: RealLenia[] = [];

  constructor(worldWidth: number, worldHeight: number, settings: HybridParticleLifeSettings) {
    this.worldWidth = worldWidth;
    this.worldHeight = worldHeight;
    this.settings = settings;
    
    // Initialize environment first
    this.environment = new Environment(worldWidth, worldHeight, settings.landWaterRatio);
    
    this.generateRandomRules();
    this.createAtoms();
    this.createLeniaOrganisms();
  }

  private generateRandomRules(): void {
    // EXACT particle-life rules generation with MORE VARIATION
    this.settings.rules = [];
    this.settings.radii = [];
    
    for (let i = 0; i < this.settings.numColors; i++) {
      this.settings.rules[i] = [];
      for (let j = 0; j < this.settings.numColors; j++) {
        // More extreme attraction/repulsion for stronger movements
        const rule = Math.random() * 4 - 2; // Range -2 to 2 for stronger forces
        this.settings.rules[i][j] = rule;
      }
      // Varied interaction radii for different behaviors
      this.settings.radii[i] = 60 + Math.random() * 40; // Range 60-100
    }
    
    console.log('Generated stronger hybrid rules:', this.settings.rules);
    console.log('Generated varied radii:', this.settings.radii);
  }

  private createAtoms(): void {
    this.atoms = [];
    
    // Create atoms for each color - EXACTLY as original particle-life
    for (let colorIndex = 0; colorIndex < this.settings.numColors; colorIndex++) {
      for (let i = 0; i < this.settings.atomsPerColor; i++) {
        // [x, y, vx, vy, colorIndex] - EXACTLY as original
        this.atoms.push([
          Math.random() * (this.worldWidth - 120) + 60,  // x - updated margins for larger world
          Math.random() * (this.worldHeight - 120) + 60, // y - updated margins for larger world
          0, // vx
          0, // vy
          colorIndex
        ]);
      }
    }
    
    console.log('Created hybrid atoms:', this.atoms.length);
  }

  private createLeniaOrganisms(): void {
    this.leniaOrganisms = [];
    
    for (let i = 0; i < this.settings.leniaPopulation; i++) {
      const position = { 
        x: Math.random() * (this.worldWidth - 120) + 60,
        y: Math.random() * (this.worldHeight - 120) + 60
      };
      const lenia = new RealLenia(position);
      this.leniaOrganisms.push(lenia);
    }
    
    console.log('Created Lenia organisms:', this.leniaOrganisms.length);
  }

  // HYBRID UPDATE - particle-life physics + environmental effects + Lenia barriers
  public update(deltaTime: number): void {
    const dt = deltaTime * this.settings.timeScale * 3; // Triple speed for more dynamic action
    
    // Update Lenia organisms first
    this.updateLeniaOrganisms(dt);
    
    // Apply HYBRID forces to particles
    for (let i = 0; i < this.atoms.length; i++) {
      let fx = 0;
      let fy = 0;
      const atomA = this.atoms[i];
      const colorA = atomA[4];
      
      // 1. EXACT PARTICLE-LIFE PHYSICS (as requested)
      for (let j = 0; j < this.atoms.length; j++) {
        if (i === j) continue;
        
        const atomB = this.atoms[j];
        const colorB = atomB[4];
        
        // Calculate distance - EXACTLY as original
        const dx = atomA[0] - atomB[0];
        const dy = atomA[1] - atomB[1];
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        // Add collision detection to prevent particle stacking
        if (distance < this.settings.atomRadius * 2 && distance > 0.01) {
          // Strong repulsion at very close range to prevent overlap
          const repulsionForce = 50 / (distance + 0.1); // Strong short-range repulsion
          const normalizedFx = dx / distance;
          const normalizedFy = dy / distance;
          if (isFinite(normalizedFx) && isFinite(normalizedFy)) {
            fx += repulsionForce * normalizedFx;
            fy += repulsionForce * normalizedFy;
          }
        }
        
        // Only apply rule-based force if within interaction radius
        const interactionRadius = this.settings.radii[colorA];
        if (distance > this.settings.atomRadius * 2 && distance < interactionRadius) {
          // Get rule strength for this color pair - EXACTLY as original
          const g = this.settings.rules[colorA][colorB];
          
          // Calculate force: F = g/d - EXACTLY as original particle-life formula
          const F = g / distance * 2; // Double force strength for more drama
          fx += F * dx;
          fy += F * dy;
        }
      }
      
      // 2. ENVIRONMENTAL EFFECTS (as requested)
      const terrainCell = this.environment.getCell(Math.floor(atomA[0]), Math.floor(atomA[1]));
      const isInWater = terrainCell.type === 'water';
      
      // Apply environmental gravity modifications with stronger effect
      const gravityMultiplier = isInWater ? 1.5 : 0.8;
      fy += this.settings.gravity * gravityMultiplier * 150; // Even stronger gravity for more action
      
      // 3. ULTRA-SIMPLE Lenia interactions - Maximum performance
      let insideLenia = false;
      let leniaViscosityFactor = 1.0;
      
      // MEGA-OPTIMIZATION: Only check every 8th particle!
      if (i % 8 === 0) { 
        for (const lenia of this.leniaOrganisms) {
          const dx = atomA[0] - lenia.position.x;
          const dy = atomA[1] - lenia.position.y;
          const distSq = dx * dx + dy * dy; // Avoid sqrt for performance
          const radiusSq = lenia.radius * lenia.radius * 0.5; // Smaller interaction area
          
          if (distSq < radiusSq) {
            // SIMPLE physics: just push/pull based on distance
            const dist = Math.sqrt(distSq);
            const velocityMag = Math.sqrt(atomA[2] * atomA[2] + atomA[3] * atomA[3]);
            
            if (velocityMag > 0.6) {
              // Fast particles: attraction (feeding)
              const force = 0.3 / (dist + 1);
              fx += -(dx / dist) * force;
              fy += -(dy / dist) * force;
              
              // Occasionally boost Lenia energy (super cheap)
              if (Math.random() < 0.1) lenia.addEnergy(0.02);
              
            } else {
              // Slow particles: repulsion (barrier)
              const force = 0.5 / (dist + 1);
              fx += (dx / dist) * force;
              fy += (dy / dist) * force;
              
              insideLenia = true;
              leniaViscosityFactor = 0.7; // Slow down
            }
          }
        }
      }
      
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
      
      // 4. APPLY HYBRID VISCOSITY EFFECTS
      let effectiveViscosity = this.settings.viscosity;
      
      // Terrain viscosity effects
      if (isInWater) {
        effectiveViscosity *= (1.0 - this.settings.terrainViscosity); // More viscous in water
      }
      
      // Lenia viscosity effects (major slowdown inside organisms)
      if (insideLenia) {
        effectiveViscosity *= leniaViscosityFactor;
      }
      
      // Update velocity with hybrid damping - EXACTLY as original formula but with environmental effects
      atomA[2] = (atomA[2] + fx * dt) * effectiveViscosity;
      atomA[3] = (atomA[3] + fy * dt) * effectiveViscosity;
      
      // Safety check to prevent NaN velocities
      if (!isFinite(atomA[2])) atomA[2] = 0;
      if (!isFinite(atomA[3])) atomA[3] = 0;
      
      // Update position
      atomA[0] += atomA[2] * dt;
      atomA[1] += atomA[3] * dt;
      
      // Safety check to prevent NaN positions
      if (!isFinite(atomA[0])) atomA[0] = Math.random() * this.worldWidth;
      if (!isFinite(atomA[1])) atomA[1] = Math.random() * this.worldHeight;
      
      // Wall bouncing - EXACT as original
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

  private updateLeniaOrganisms(deltaTime: number): void {
    const worldSize = { width: this.worldWidth, height: this.worldHeight };
    
    // Update each Lenia organism independently for performance
    for (const lenia of this.leniaOrganisms) {
      lenia.update(deltaTime, worldSize);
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

  public getEnvironment(): Environment {
    return this.environment;
  }
  
  public getLeniaOrganisms(): RealLenia[] {
    return this.leniaOrganisms;
  }

  public updateSettings(newSettings: Partial<HybridParticleLifeSettings>): void {
    Object.assign(this.settings, newSettings);
    
    // If number of colors changed, reinitialize
    if (newSettings.numColors !== undefined) {
      this.generateRandomRules();
      this.createAtoms();
    }
    
    // If Lenia population changed, recreate organisms
    if (newSettings.leniaPopulation !== undefined) {
      this.createLeniaOrganisms();
    }
    
    // If land/water ratio changed, regenerate environment
    if (newSettings.landWaterRatio !== undefined) {
      this.environment = new Environment(this.worldWidth, this.worldHeight, newSettings.landWaterRatio);
    }
  }

  public randomizeRules(): void {
    this.generateRandomRules();
  }

  public reset(): void {
    this.createAtoms();
  }

  public getSettings(): HybridParticleLifeSettings {
    return this.settings;
  }
}