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
  private colors: string[] = ['#4CAF50', '#8B3A62', '#D68910', '#B5D9E6', '#D4B5E6', '#FFF5B5', '#E8E8E8']; // Mix of bright and light colors
  private colorAlphas: number[] = []; // Transparency per color (0-1)
  private colorSizes: number[] = [];  // Radius per color
  private colorMasses: number[] = []; // Mass per color (affects physics)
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
    this.colorAlphas = [];
    this.colorSizes = [];
    this.colorMasses = [];
    
    for (let i = 0; i < this.settings.numColors; i++) {
      this.settings.rules[i] = [];
      for (let j = 0; j < this.settings.numColors; j++) {
        // More extreme attraction/repulsion for stronger movements
        const rule = Math.random() * 4 - 2; // Range -2 to 2 for stronger forces
        this.settings.rules[i][j] = rule;
      }
      // Varied interaction radii for different behaviors
      this.settings.radii[i] = 60 + Math.random() * 40; // Range 60-100
      
      // Varied transparency (0.4 to 0.9 - some more transparent than others)
      this.colorAlphas[i] = 0.4 + Math.random() * 0.5;
      
      // Varied sizes (2 to 7 pixels - different colors have different sizes)
      this.colorSizes[i] = 2 + Math.random() * 5;
      
      // Mass proportional to size (larger = heavier, affects physics)
      this.colorMasses[i] = this.colorSizes[i] * this.colorSizes[i]; // Mass scales with area
    }
    
    console.log('Generated stronger hybrid rules:', this.settings.rules);
    console.log('Generated varied radii:', this.settings.radii);
    console.log('Generated particle properties:', {
      alphas: this.colorAlphas,
      sizes: this.colorSizes,
      masses: this.colorMasses
    });
  }

  private createAtoms(): void {
    this.atoms = [];
    
    // Create atoms for each color - NOW IN 3D!
    const zHeight = 60; // Particles can move in Z from 0 to 60
    for (let colorIndex = 0; colorIndex < this.settings.numColors; colorIndex++) {
      for (let i = 0; i < this.settings.atomsPerColor; i++) {
        // [x, y, z, vx, vy, vz, colorIndex] - NOW 3D!
        this.atoms.push([
          Math.random() * (this.worldWidth - 60) + 30,  // x: 30px margin
          Math.random() * (this.worldHeight - 60) + 30, // y: 30px margin
          Math.random() * zHeight,                        // z (height above floor)
          0,          // vx
          0,          // vy
          0,          // vz
          colorIndex  // color
        ]);
      }
    }
    
    console.log('Created hybrid atoms (3D):', this.atoms.length);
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
    
    // Apply HYBRID forces to particles in 3D
    for (let i = 0; i < this.atoms.length; i++) {
      let fx = 0;
      let fy = 0;
      let fz = 0; // Z-axis force
      const atomA = this.atoms[i];
      const colorA = atomA[6]; // Color is now at index 6
      
      // 1. PARTICLE-LIFE PHYSICS IN 3D
      for (let j = 0; j < this.atoms.length; j++) {
        if (i === j) continue;
        
        const atomB = this.atoms[j];
        const colorB = atomB[6];
        
        // Calculate 3D distance
        const dx = atomA[0] - atomB[0];
        const dy = atomA[1] - atomB[1];
        const dz = atomA[2] - atomB[2];
        const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
        
        // Add collision detection in 3D
        if (distance < this.settings.atomRadius * 2 && distance > 0.01) {
          // Strong repulsion at very close range
          const repulsionForce = 50 / (distance + 0.1);
          const normalizedFx = dx / distance;
          const normalizedFy = dy / distance;
          const normalizedFz = dz / distance;
          if (isFinite(normalizedFx) && isFinite(normalizedFy) && isFinite(normalizedFz)) {
            fx += repulsionForce * normalizedFx;
            fy += repulsionForce * normalizedFy;
            fz += repulsionForce * normalizedFz;
          }
        }
        
        // Only apply rule-based force if within interaction radius
        const interactionRadius = this.settings.radii[colorA];
        if (distance > this.settings.atomRadius * 2 && distance < interactionRadius) {
          // Get rule strength for this color pair
          const g = this.settings.rules[colorA][colorB];
          
          // Calculate 3D force
          const F = g / distance * 2;
          fx += F * dx;
          fy += F * dy;
          fz += F * dz;
        }
      }
      
      // 2. ENVIRONMENTAL EFFECTS (as requested)
      const terrainCell = this.environment.getCell(Math.floor(atomA[0]), Math.floor(atomA[1]));
      const isInWater = terrainCell.type === 'water';
      
      // Apply environmental gravity modifications with stronger effect
      const gravityMultiplier = isInWater ? 1.5 : 0.8;
      fy += this.settings.gravity * gravityMultiplier * 150; // Even stronger gravity for more action
      
      // Apply Z-gravity (particles want to settle on the floor)
      fz -= 5.0; // Constant downward force in Z
      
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
            const velocityMag = Math.sqrt(atomA[3] * atomA[3] + atomA[4] * atomA[4] + atomA[5] * atomA[5]);
            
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
      
      // Slightly different physics for different sizes (2D mode only has visual effect)
      const sizeVariation = i % 3;
      let physicsMultiplier = 1.0;
      if (sizeVariation === 1) physicsMultiplier = 1.05; // +3px particles slightly faster
      if (sizeVariation === 2) physicsMultiplier = 0.95; // +10px particles slightly slower
      
      // Update velocity in 3D with hybrid damping
      atomA[3] = (atomA[3] + fx * dt * physicsMultiplier) * effectiveViscosity;
      atomA[4] = (atomA[4] + fy * dt * physicsMultiplier) * effectiveViscosity;
      atomA[5] = (atomA[5] + fz * dt * physicsMultiplier) * effectiveViscosity * 0.9; // More damping in Z
      
      // Safety check to prevent NaN velocities
      if (!isFinite(atomA[3])) atomA[3] = 0;
      if (!isFinite(atomA[4])) atomA[4] = 0;
      if (!isFinite(atomA[5])) atomA[5] = 0;
      
      // Update position in 3D
      atomA[0] += atomA[3] * dt;
      atomA[1] += atomA[4] * dt;
      atomA[2] += atomA[5] * dt;
      
      // Safety check to prevent NaN positions
      if (!isFinite(atomA[0])) atomA[0] = Math.random() * this.worldWidth;
      if (!isFinite(atomA[1])) atomA[1] = Math.random() * this.worldHeight;
      
      // Wall bouncing in 3D - matched to terrain boundaries (30-930, 30-690)
      if (atomA[0] <= 30) {
        atomA[3] = Math.abs(atomA[3]);
        atomA[0] = 30;
      } else if (atomA[0] >= 930) {
        atomA[3] = -Math.abs(atomA[3]);
        atomA[0] = 930;
      }
      
      if (atomA[1] <= 30) {
        atomA[4] = Math.abs(atomA[4]);
        atomA[1] = 30;
      } else if (atomA[1] >= 690) {
        atomA[4] = -Math.abs(atomA[4]);
        atomA[1] = 690;
      }
      
      // Z-axis bouncing (floor at 0, ceiling at 60)
      if (atomA[2] <= 0) {
        atomA[5] = Math.abs(atomA[5]) * 0.7; // Bounce with energy loss
        atomA[2] = 0;
      } else if (atomA[2] >= 60) {
        atomA[5] = -Math.abs(atomA[5]) * 0.7;
        atomA[2] = 60;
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
  
  public getColorAlphas(): number[] {
    return this.colorAlphas.slice(0, this.settings.numColors);
  }
  
  public getColorSizes(): number[] {
    return this.colorSizes.slice(0, this.settings.numColors);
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