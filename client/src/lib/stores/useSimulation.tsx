import { create } from 'zustand';
import { SimulationCore } from '../simulation/SimulationCore';
import { LeniaOrganism } from '../simulation/LeniaOrganisms';
import { ParticleOrganism } from '../simulation/ParticleOrganisms';
import { Environment } from '../simulation/Environment';

interface SimulationSettings {
  foodAmount: number;
  waterAmount: number;
  leniaPopulation: number;
  particlePopulation: number;
  enableMutation: boolean;
  mutationRate: number;
  enableCompetition: boolean;
  enableReproduction: boolean;
  simulationSpeed: number;
}

interface SimulationState {
  // Core simulation
  core: SimulationCore | null;
  environment: Environment;
  leniaOrganisms: LeniaOrganism[];
  particleOrganisms: ParticleOrganism[];
  
  // State
  isRunning: boolean;
  simulationTime: number;
  settings: SimulationSettings;
  
  // Actions
  initialize: () => void;
  play: () => void;
  pause: () => void;
  reset: () => void;
  update: (deltaTime: number) => void;
  updateSettings: (newSettings: Partial<SimulationSettings>) => void;
}

const defaultSettings: SimulationSettings = {
  foodAmount: 0.5,
  waterAmount: 0.5,
  leniaPopulation: 10,
  particlePopulation: 8,
  enableMutation: true,
  mutationRate: 0.01,
  enableCompetition: true,
  enableReproduction: true,
  simulationSpeed: 1.0
};

export const useSimulation = create<SimulationState>((set, get) => ({
  // Initial state
  core: null,
  environment: new Environment(256, 256, 0.3),
  leniaOrganisms: [],
  particleOrganisms: [],
  isRunning: false,
  simulationTime: 0,
  settings: defaultSettings,

  initialize: () => {
    const environment = new Environment(256, 256, 0.3);
    const core = new SimulationCore(environment);
    
    // Initialize organisms
    core.initializeLeniaOrganisms(defaultSettings.leniaPopulation);
    core.initializeParticleOrganisms(defaultSettings.particlePopulation);
    
    set({
      core,
      environment,
      leniaOrganisms: core.leniaOrganisms,
      particleOrganisms: core.particleOrganisms,
      simulationTime: 0
    });
  },

  play: () => {
    set({ isRunning: true });
  },

  pause: () => {
    set({ isRunning: false });
  },

  reset: () => {
    const { settings } = get();
    const environment = new Environment(256, 256, 0.3);
    const core = new SimulationCore(environment);
    
    // Reinitialize with current settings
    core.initializeLeniaOrganisms(settings.leniaPopulation);
    core.initializeParticleOrganisms(settings.particlePopulation);
    
    set({
      core,
      environment,
      leniaOrganisms: core.leniaOrganisms,
      particleOrganisms: core.particleOrganisms,
      simulationTime: 0,
      isRunning: false
    });
  },

  update: (deltaTime: number) => {
    const { core, isRunning, settings } = get();
    
    if (!core || !isRunning) return;

    // Apply speed multiplier
    const adjustedDeltaTime = deltaTime * settings.simulationSpeed;

    // Update simulation core
    core.update(adjustedDeltaTime, settings);
    
    set(state => ({
      simulationTime: state.simulationTime + adjustedDeltaTime,
      leniaOrganisms: [...core.leniaOrganisms],
      particleOrganisms: [...core.particleOrganisms],
      environment: core.environment
    }));
  },

  updateSettings: (newSettings: Partial<SimulationSettings>) => {
    const { core } = get();
    
    set(state => {
      const updatedSettings = { ...state.settings, ...newSettings };
      
      // Apply population changes immediately
      if (core) {
        if (newSettings.leniaPopulation !== undefined) {
          core.adjustLeniaPopulation(newSettings.leniaPopulation);
        }
        if (newSettings.particlePopulation !== undefined) {
          core.adjustParticlePopulation(newSettings.particlePopulation);
        }
      }
      
      return {
        settings: updatedSettings,
        leniaOrganisms: core ? [...core.leniaOrganisms] : state.leniaOrganisms,
        particleOrganisms: core ? [...core.particleOrganisms] : state.particleOrganisms
      };
    });
  }
}));
