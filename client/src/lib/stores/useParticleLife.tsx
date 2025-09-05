import { create } from 'zustand';
import { OriginalParticleLife, ParticleLifeSettings } from '../simulation/OriginalParticleLife';

interface ParticleLifeState {
  // Simulation instance
  particleLife: OriginalParticleLife | null;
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
  atomsPerColor: 200, // Back to original amount for proper testing
  numColors: 4,
  timeScale: 1.0,
  viscosity: 0.7,
  gravity: 0.0,
  wallRepel: 40,
  atomRadius: 2,
  rules: [], // Will be generated properly
  radii: [], // Will be generated properly
};

export const useParticleLife = create<ParticleLifeState>((set, get) => ({
  // Initial state
  particleLife: null,
  isRunning: false,
  settings: defaultSettings,

  initialize: (width: number, height: number) => {
    const particleLife = new OriginalParticleLife(width, height, defaultSettings);
    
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