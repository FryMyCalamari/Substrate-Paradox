import { create } from 'zustand';
import { ParticleLife, ParticleLifeSettings } from '../simulation/ParticleLife';

interface ParticleLifeState {
  // Simulation instance
  particleLife: ParticleLife | null;
  isRunning: boolean;
  
  // Settings
  settings: ParticleLifeSettings;
  
  // Actions
  initialize: (width: number, height: number) => void;
  play: () => void;
  pause: () => void;
  reset: () => void;
  randomizeRules: () => void;
  updateSettings: (newSettings: Partial<ParticleLifeSettings>) => void;
  addPulse: (x: number, y: number, strength?: number) => void;
}

const defaultSettings: ParticleLifeSettings = {
  atomsPerColor: 100, // Further reduced for better performance
  numColors: 4,
  timeScale: 1.0,
  viscosity: 0.7,
  gravity: 0.0,
  wallRepel: 40,
  atomRadius: 2,
  rules: [], // Will be generated
  radii: [], // Will be generated
  // Environmental settings
  landWaterRatio: 0.3,
  terrainViscosity: 0.2,
  leniaPopulation: 1, // Just 1 for now to test performance
  leniaViscosity: 0.1, // Very viscous inside Lenia (0.1 = 10x slower)
};

export const useParticleLife = create<ParticleLifeState>((set, get) => ({
  // Initial state
  particleLife: null,
  isRunning: false,
  settings: defaultSettings,

  initialize: (width: number, height: number) => {
    const particleLife = new ParticleLife(width, height, defaultSettings);
    
    set({
      particleLife,
      isRunning: false,
    });
  },

  play: () => {
    set({ isRunning: true });
  },

  pause: () => {
    set({ isRunning: false });
  },

  reset: () => {
    const { particleLife } = get();
    if (particleLife) {
      particleLife.reset();
    }
  },

  randomizeRules: () => {
    const { particleLife } = get();
    if (particleLife) {
      particleLife.randomizeRules();
    }
  },

  updateSettings: (newSettings: Partial<ParticleLifeSettings>) => {
    const { particleLife, settings } = get();
    const updatedSettings = { ...settings, ...newSettings };
    
    if (particleLife) {
      particleLife.updateSettings(updatedSettings);
    }
    
    set({ settings: updatedSettings });
  },

  addPulse: (x: number, y: number, strength = 10) => {
    const { particleLife } = get();
    if (particleLife) {
      particleLife.addPulse(x, y, strength);
    }
  },
}));