import { create } from 'zustand';
import { HybridParticleLife, HybridParticleLifeSettings } from '../simulation/HybridParticleLife';

interface ParticleLifeState {
  // Simulation instance
  particleLife: HybridParticleLife | null;
  isRunning: boolean;
  
  // Settings
  settings: HybridParticleLifeSettings;
  
  // Actions
  initialize: (width: number, height: number) => void;
  play: () => void;
  pause: () => void;
  reset: () => void;
  randomizeRules: () => void;
  updateSettings: (newSettings: Partial<HybridParticleLifeSettings>) => void;
  addPulse: (x: number, y: number, strength?: number) => void;
}

const defaultSettings: HybridParticleLifeSettings = {
  atomsPerColor: 400, // WAY more particles for cell formations like real particle-life
  numColors: 6, // More colors for complex interactions
  timeScale: 2.0, // Balanced speed for complex formations
  viscosity: 0.95, // Less viscous for faster movement
  gravity: 0.0,
  wallRepel: 5, // Reduced so particles can go to edges
  atomRadius: 2,
  rules: [], // Will be generated properly
  radii: [], // Will be generated properly
  // Environmental settings
  landWaterRatio: 0.3,
  terrainViscosity: 0.1, // Less terrain resistance
  leniaPopulation: 8, // More organisms for better interactions
  leniaViscosity: 0.8, // Much less viscous inside Lenia
};

export const useParticleLife = create<ParticleLifeState>((set, get) => ({
  // Initial state
  particleLife: null,
  isRunning: false,
  settings: defaultSettings,

  initialize: (width: number, height: number) => {
    const particleLife = new HybridParticleLife(width, height, defaultSettings);
    
    set({
      particleLife,
      isRunning: false,
    });
  },

  play: () => {
    console.log('Play button clicked');
    set({ isRunning: true });
  },

  pause: () => {
    console.log('Pause button clicked');
    set({ isRunning: false });
  },

  reset: () => {
    console.log('Reset button clicked');
    const { particleLife } = get();
    if (particleLife) {
      particleLife.reset();
    }
  },

  randomizeRules: () => {
    console.log('Random rules button clicked');
    const { particleLife, settings } = get();
    if (particleLife) {
      // Randomize the physics rules
      particleLife.randomizeRules();
      
      // Also randomize all slider settings
      const newSettings = {
        ...settings,
        timeScale: Math.random() * 4 + 0.5, // 0.5 to 4.5
        viscosity: Math.random() * 0.5 + 0.5, // 0.5 to 1.0
        gravity: (Math.random() - 0.5) * 2, // -1 to 1
        landWaterRatio: Math.random(), // 0 to 1
        terrainViscosity: Math.random() * 0.5, // 0 to 0.5
        leniaPopulation: Math.floor(Math.random() * 8) + 1, // 1 to 8
        leniaViscosity: Math.random() * 0.8 + 0.2 // 0.2 to 1.0
      };
      
      set({ settings: newSettings });
      particleLife.updateSettings(newSettings);
    }
  },

  updateSettings: (newSettings: Partial<HybridParticleLifeSettings>) => {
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