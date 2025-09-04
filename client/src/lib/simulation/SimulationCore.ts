import { Environment } from './Environment';
import { LeniaOrganism } from './LeniaOrganisms';
import { ParticleOrganism } from './ParticleOrganisms';
import { randomInRange } from '../utils/MathUtils';

export class SimulationCore {
  public environment: Environment;
  public leniaOrganisms: LeniaOrganism[];
  public particleOrganisms: ParticleOrganism[];
  
  constructor(environment: Environment) {
    this.environment = environment;
    this.leniaOrganisms = [];
    this.particleOrganisms = [];
  }

  initializeLeniaOrganisms(count: number): void {
    this.leniaOrganisms = [];
    
    for (let i = 0; i < count; i++) {
      const position = {
        x: Math.random() * this.environment.width,
        y: Math.random() * this.environment.height
      };
      
      const organism = new LeniaOrganism(position);
      this.leniaOrganisms.push(organism);
    }
  }

  initializeParticleOrganisms(count: number): void {
    this.particleOrganisms = [];
    
    for (let i = 0; i < count; i++) {
      const position = {
        x: Math.random() * this.environment.width,
        y: Math.random() * this.environment.height
      };
      
      const organism = new ParticleOrganism(position);
      this.particleOrganisms.push(organism);
    }
  }

  adjustLeniaPopulation(targetCount: number): void {
    const currentCount = this.leniaOrganisms.length;
    
    if (targetCount > currentCount) {
      // Add organisms
      for (let i = currentCount; i < targetCount; i++) {
        const position = {
          x: Math.random() * this.environment.width,
          y: Math.random() * this.environment.height
        };
        this.leniaOrganisms.push(new LeniaOrganism(position));
      }
    } else if (targetCount < currentCount) {
      // Remove organisms (remove the weakest ones)
      this.leniaOrganisms.sort((a, b) => a.energy - b.energy);
      this.leniaOrganisms = this.leniaOrganisms.slice(0, targetCount);
    }
  }

  adjustParticlePopulation(targetCount: number): void {
    const currentCount = this.particleOrganisms.length;
    
    if (targetCount > currentCount) {
      // Add organisms
      for (let i = currentCount; i < targetCount; i++) {
        const position = {
          x: Math.random() * this.environment.width,
          y: Math.random() * this.environment.height
        };
        this.particleOrganisms.push(new ParticleOrganism(position));
      }
    } else if (targetCount < currentCount) {
      // Remove organisms (remove the weakest ones)
      this.particleOrganisms.sort((a, b) => a.energy - b.energy);
      this.particleOrganisms = this.particleOrganisms.slice(0, targetCount);
    }
  }

  update(deltaTime: number, settings: any): void {
    // Update environment
    this.environment.update(deltaTime, settings);
    
    // Update organisms
    this.updateLeniaOrganisms(deltaTime, settings);
    this.updateParticleOrganisms(deltaTime, settings);
    
    // Handle interactions
    if (settings.enableCompetition) {
      this.handleCompetition(deltaTime);
    }
    
    // Handle reproduction
    if (settings.enableReproduction) {
      this.handleReproduction(settings);
    }
    
    // Remove dead organisms
    this.removeDeadOrganisms();
  }

  private updateLeniaOrganisms(deltaTime: number, settings: any): void {
    const worldSize = { width: this.environment.width, height: this.environment.height };
    
    for (const organism of this.leniaOrganisms) {
      organism.update(deltaTime, worldSize);
      
      // Feeding
      const cell = this.environment.getCell(organism.position.x, organism.position.y);
      const resourcePreference = Math.random() < 0.7 ? 'R1' : 'R2'; // Prefer R1 (food)
      const consumeAmount = 0.1 * deltaTime;
      const consumed = this.environment.consumeResource(
        organism.position.x,
        organism.position.y,
        resourcePreference,
        consumeAmount
      );
      organism.feedOnResource(consumed);
    }
  }

  private updateParticleOrganisms(deltaTime: number, settings: any): void {
    const worldSize = { width: this.environment.width, height: this.environment.height };
    
    for (const organism of this.particleOrganisms) {
      organism.update(deltaTime, worldSize);
      
      // Feeding - particle organisms feed at their center of mass
      const cell = this.environment.getCell(organism.centerOfMass.x, organism.centerOfMass.y);
      const resourcePreference = Math.random() < 0.5 ? 'R1' : 'R2'; // Equal preference
      const consumeAmount = 0.08 * deltaTime;
      const consumed = this.environment.consumeResource(
        organism.centerOfMass.x,
        organism.centerOfMass.y,
        resourcePreference,
        consumeAmount
      );
      organism.feedOnResource(consumed);
    }
  }

  private handleCompetition(deltaTime: number): void {
    // Simple competition: organisms near each other compete for resources
    const competitionRadius = 20;
    
    // Lenia vs Lenia competition
    for (let i = 0; i < this.leniaOrganisms.length; i++) {
      for (let j = i + 1; j < this.leniaOrganisms.length; j++) {
        const org1 = this.leniaOrganisms[i];
        const org2 = this.leniaOrganisms[j];
        
        const dx = org1.position.x - org2.position.x;
        const dy = org1.position.y - org2.position.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < competitionRadius) {
          const energyLoss = deltaTime * 0.5;
          org1.energy -= energyLoss;
          org2.energy -= energyLoss;
        }
      }
    }
    
    // Particle vs Particle competition
    for (let i = 0; i < this.particleOrganisms.length; i++) {
      for (let j = i + 1; j < this.particleOrganisms.length; j++) {
        const org1 = this.particleOrganisms[i];
        const org2 = this.particleOrganisms[j];
        
        const dx = org1.centerOfMass.x - org2.centerOfMass.x;
        const dy = org1.centerOfMass.y - org2.centerOfMass.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < competitionRadius) {
          const energyLoss = deltaTime * 0.4;
          org1.energy -= energyLoss;
          org2.energy -= energyLoss;
        }
      }
    }
  }

  private handleReproduction(settings: any): void {
    const newLeniaOrganisms: LeniaOrganism[] = [];
    const newParticleOrganisms: ParticleOrganism[] = [];
    
    // Lenia reproduction
    for (const organism of this.leniaOrganisms) {
      if (organism.canReproduce() && Math.random() < 0.01) { // 1% chance per frame
        const offspring = organism.reproduce();
        if (offspring) {
          // Apply mutation if enabled
          if (settings.enableMutation && Math.random() < settings.mutationRate) {
            this.applyMutationToLenia(offspring, settings.mutationRate);
          }
          newLeniaOrganisms.push(offspring);
        }
      }
    }
    
    // Particle reproduction
    for (const organism of this.particleOrganisms) {
      if (organism.canReproduce() && Math.random() < 0.008) { // 0.8% chance per frame
        const offspring = organism.reproduce();
        if (offspring) {
          // Apply mutation if enabled
          if (settings.enableMutation && Math.random() < settings.mutationRate) {
            this.applyMutationToParticle(offspring, settings.mutationRate);
          }
          newParticleOrganisms.push(offspring);
        }
      }
    }
    
    // Add offspring to populations
    this.leniaOrganisms.push(...newLeniaOrganisms);
    this.particleOrganisms.push(...newParticleOrganisms);
  }

  private applyMutationToLenia(organism: LeniaOrganism, mutationRate: number): void {
    const strength = mutationRate * 10; // Scale mutation strength
    
    organism.genome.kernelRadius += randomInRange(-strength, strength);
    organism.genome.kernelRadius = Math.max(5, Math.min(20, organism.genome.kernelRadius));
    
    organism.genome.growthMean += randomInRange(-strength * 0.01, strength * 0.01);
    organism.genome.growthMean = Math.max(0.1, Math.min(0.2, organism.genome.growthMean));
    
    organism.genome.feedingEfficiency += randomInRange(-strength * 0.1, strength * 0.1);
    organism.genome.feedingEfficiency = Math.max(0.5, Math.min(1.5, organism.genome.feedingEfficiency));
  }

  private applyMutationToParticle(organism: ParticleOrganism, mutationRate: number): void {
    const strength = mutationRate * 10; // Scale mutation strength
    
    organism.genome.springStrength += randomInRange(-strength * 0.1, strength * 0.1);
    organism.genome.springStrength = Math.max(0.5, Math.min(2.0, organism.genome.springStrength));
    
    organism.genome.maxSpeed += randomInRange(-strength * 5, strength * 5);
    organism.genome.maxSpeed = Math.max(20, Math.min(80, organism.genome.maxSpeed));
    
    organism.genome.feedingEfficiency += randomInRange(-strength * 0.1, strength * 0.1);
    organism.genome.feedingEfficiency = Math.max(0.5, Math.min(1.8, organism.genome.feedingEfficiency));
  }

  private removeDeadOrganisms(): void {
    this.leniaOrganisms = this.leniaOrganisms.filter(organism => !organism.isDead());
    this.particleOrganisms = this.particleOrganisms.filter(organism => !organism.isDead());
  }
}
