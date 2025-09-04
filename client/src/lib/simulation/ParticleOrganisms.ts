import { Vector2, randomInRange, wrap, distance } from '../utils/MathUtils';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  mass: number;
}

export interface Spring {
  p1Index: number;
  p2Index: number;
  restLength: number;
  strength: number;
}

export interface ParticleGenome {
  particleCount: number;
  springStrength: number;
  springDamping: number;
  cohesionRadius: number;
  separationRadius: number;
  alignmentRadius: number;
  maxSpeed: number;
  feedingEfficiency: number;
}

export class ParticleOrganism {
  id: string;
  particles: Particle[];
  springs: Spring[];
  genome: ParticleGenome;
  energy: number;
  age: number;
  centerOfMass: Vector2;
  
  constructor(position: Vector2, genome?: Partial<ParticleGenome>) {
    this.id = Math.random().toString(36).substr(2, 9);
    this.energy = 70 + Math.random() * 30; // 70-100 energy
    this.age = 0;
    this.centerOfMass = { ...position };
    
    // Default genome with randomization
    this.genome = {
      particleCount: genome?.particleCount ?? Math.floor(randomInRange(4, 12)),
      springStrength: genome?.springStrength ?? randomInRange(0.8, 1.5),
      springDamping: genome?.springDamping ?? randomInRange(0.1, 0.3),
      cohesionRadius: genome?.cohesionRadius ?? randomInRange(15, 25),
      separationRadius: genome?.separationRadius ?? randomInRange(5, 10),
      alignmentRadius: genome?.alignmentRadius ?? randomInRange(10, 20),
      maxSpeed: genome?.maxSpeed ?? randomInRange(30, 60),
      feedingEfficiency: genome?.feedingEfficiency ?? randomInRange(0.7, 1.3)
    };
    
    this.particles = [];
    this.springs = [];
    
    this.initializeStructure(position);
  }

  private initializeStructure(center: Vector2): void {
    // Create particles in a circular arrangement
    const radius = this.genome.cohesionRadius * 0.6;
    
    for (let i = 0; i < this.genome.particleCount; i++) {
      const angle = (i / this.genome.particleCount) * 2 * Math.PI;
      const x = center.x + Math.cos(angle) * radius * (0.8 + Math.random() * 0.4);
      const y = center.y + Math.sin(angle) * radius * (0.8 + Math.random() * 0.4);
      
      this.particles.push({
        x,
        y,
        vx: randomInRange(-10, 10),
        vy: randomInRange(-10, 10),
        mass: randomInRange(0.8, 1.2)
      });
    }
    
    // Create springs between nearby particles
    for (let i = 0; i < this.particles.length; i++) {
      for (let j = i + 1; j < this.particles.length; j++) {
        const dist = distance(this.particles[i], this.particles[j]);
        
        // Connect particles that are close enough
        if (dist < this.genome.cohesionRadius) {
          this.springs.push({
            p1Index: i,
            p2Index: j,
            restLength: dist * (0.9 + Math.random() * 0.2),
            strength: this.genome.springStrength * (0.8 + Math.random() * 0.4)
          });
        }
      }
    }
    
    // Ensure minimum connectivity
    this.ensureConnectivity();
  }

  private ensureConnectivity(): void {
    // Make sure each particle has at least one spring connection
    for (let i = 0; i < this.particles.length; i++) {
      let hasConnection = false;
      
      for (const spring of this.springs) {
        if (spring.p1Index === i || spring.p2Index === i) {
          hasConnection = true;
          break;
        }
      }
      
      // If no connection, connect to nearest particle
      if (!hasConnection && this.particles.length > 1) {
        let nearestIndex = -1;
        let nearestDist = Infinity;
        
        for (let j = 0; j < this.particles.length; j++) {
          if (i === j) continue;
          const dist = distance(this.particles[i], this.particles[j]);
          if (dist < nearestDist) {
            nearestDist = dist;
            nearestIndex = j;
          }
        }
        
        if (nearestIndex >= 0) {
          this.springs.push({
            p1Index: i,
            p2Index: nearestIndex,
            restLength: nearestDist,
            strength: this.genome.springStrength
          });
        }
      }
    }
  }

  update(deltaTime: number, worldSize: { width: number; height: number }): void {
    this.age += deltaTime;
    
    // Update particle physics
    this.updatePhysics(deltaTime, worldSize);
    
    // Update center of mass
    this.updateCenterOfMass();
    
    // Apply flocking behaviors
    this.applyFlockingBehaviors(deltaTime);
    
    // Energy consumption
    this.energy -= deltaTime * 1.5; // Base metabolism
    
    // Additional cost based on movement
    const totalSpeed = this.particles.reduce((sum, p) => 
      sum + Math.sqrt(p.vx * p.vx + p.vy * p.vy), 0
    );
    this.energy -= deltaTime * totalSpeed * 0.01;
    
    if (this.energy <= 0) {
      this.energy = 0;
    }
  }

  private updatePhysics(deltaTime: number, worldSize: { width: number; height: number }): void {
    // Apply spring forces
    for (const spring of this.springs) {
      const p1 = this.particles[spring.p1Index];
      const p2 = this.particles[spring.p2Index];
      
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      if (dist > 0) {
        const force = (dist - spring.restLength) * spring.strength;
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        
        // Apply force proportional to mass
        const force1 = deltaTime / p1.mass;
        const force2 = deltaTime / p2.mass;
        
        p1.vx += fx * force1;
        p1.vy += fy * force1;
        p2.vx -= fx * force2;
        p2.vy -= fy * force2;
      }
    }
    
    // Apply damping and update positions
    for (const particle of this.particles) {
      // Damping
      particle.vx *= (1 - this.genome.springDamping * deltaTime);
      particle.vy *= (1 - this.genome.springDamping * deltaTime);
      
      // Speed limiting
      const speed = Math.sqrt(particle.vx * particle.vx + particle.vy * particle.vy);
      if (speed > this.genome.maxSpeed) {
        particle.vx = (particle.vx / speed) * this.genome.maxSpeed;
        particle.vy = (particle.vy / speed) * this.genome.maxSpeed;
      }
      
      // Update position
      particle.x += particle.vx * deltaTime;
      particle.y += particle.vy * deltaTime;
      
      // Toroidal wrapping
      particle.x = wrap(particle.x, 0, worldSize.width);
      particle.y = wrap(particle.y, 0, worldSize.height);
    }
  }

  private updateCenterOfMass(): void {
    let totalMass = 0;
    let weightedX = 0;
    let weightedY = 0;
    
    for (const particle of this.particles) {
      weightedX += particle.x * particle.mass;
      weightedY += particle.y * particle.mass;
      totalMass += particle.mass;
    }
    
    if (totalMass > 0) {
      this.centerOfMass.x = weightedX / totalMass;
      this.centerOfMass.y = weightedY / totalMass;
    }
  }

  private applyFlockingBehaviors(deltaTime: number): void {
    // Simple flocking behaviors for the entire organism
    for (let i = 0; i < this.particles.length; i++) {
      const particle = this.particles[i];
      let cohesionX = 0, cohesionY = 0;
      let separationX = 0, separationY = 0;
      let alignmentX = 0, alignmentY = 0;
      let cohesionCount = 0, separationCount = 0, alignmentCount = 0;
      
      // Check other particles in this organism
      for (let j = 0; j < this.particles.length; j++) {
        if (i === j) continue;
        
        const other = this.particles[j];
        const dist = distance(particle, other);
        
        // Cohesion
        if (dist < this.genome.cohesionRadius) {
          cohesionX += other.x;
          cohesionY += other.y;
          cohesionCount++;
        }
        
        // Separation
        if (dist < this.genome.separationRadius && dist > 0) {
          separationX += (particle.x - other.x) / dist;
          separationY += (particle.y - other.y) / dist;
          separationCount++;
        }
        
        // Alignment
        if (dist < this.genome.alignmentRadius) {
          alignmentX += other.vx;
          alignmentY += other.vy;
          alignmentCount++;
        }
      }
      
      // Apply forces
      const forceStrength = 20 * deltaTime;
      
      if (cohesionCount > 0) {
        cohesionX = cohesionX / cohesionCount - particle.x;
        cohesionY = cohesionY / cohesionCount - particle.y;
        particle.vx += cohesionX * forceStrength * 0.3;
        particle.vy += cohesionY * forceStrength * 0.3;
      }
      
      if (separationCount > 0) {
        particle.vx += separationX * forceStrength * 0.5;
        particle.vy += separationY * forceStrength * 0.5;
      }
      
      if (alignmentCount > 0) {
        alignmentX /= alignmentCount;
        alignmentY /= alignmentCount;
        particle.vx += alignmentX * forceStrength * 0.2;
        particle.vy += alignmentY * forceStrength * 0.2;
      }
    }
  }

  feedOnResource(amount: number): number {
    const consumed = Math.min(amount, 8 * this.genome.feedingEfficiency);
    this.energy += consumed * 0.7; // Convert resource to energy
    return consumed;
  }

  canReproduce(): boolean {
    return this.energy > 120 && this.particles.length >= 4;
  }

  reproduce(): ParticleOrganism | null {
    if (!this.canReproduce()) return null;
    
    // Create mutated genome
    const mutatedGenome: ParticleGenome = {
      particleCount: Math.max(3, Math.min(15, this.genome.particleCount + Math.floor(randomInRange(-1, 2)))),
      springStrength: Math.max(0.5, Math.min(2.0, this.genome.springStrength + randomInRange(-0.1, 0.1))),
      springDamping: Math.max(0.05, Math.min(0.5, this.genome.springDamping + randomInRange(-0.02, 0.02))),
      cohesionRadius: Math.max(10, Math.min(35, this.genome.cohesionRadius + randomInRange(-2, 2))),
      separationRadius: Math.max(3, Math.min(15, this.genome.separationRadius + randomInRange(-1, 1))),
      alignmentRadius: Math.max(5, Math.min(30, this.genome.alignmentRadius + randomInRange(-2, 2))),
      maxSpeed: Math.max(20, Math.min(80, this.genome.maxSpeed + randomInRange(-5, 5))),
      feedingEfficiency: Math.max(0.5, Math.min(1.8, this.genome.feedingEfficiency + randomInRange(-0.1, 0.1)))
    };
    
    // Create offspring near parent
    const offsetAngle = Math.random() * 2 * Math.PI;
    const offsetDistance = this.genome.cohesionRadius * 2;
    const offspringPosition: Vector2 = {
      x: this.centerOfMass.x + Math.cos(offsetAngle) * offsetDistance,
      y: this.centerOfMass.y + Math.sin(offsetAngle) * offsetDistance
    };
    
    // Both parent and offspring lose energy
    this.energy -= 35;
    
    const offspring = new ParticleOrganism(offspringPosition, mutatedGenome);
    offspring.energy = 55; // Start with moderate energy
    
    return offspring;
  }

  isDead(): boolean {
    return this.energy <= 0 || this.particles.length === 0;
  }
}
