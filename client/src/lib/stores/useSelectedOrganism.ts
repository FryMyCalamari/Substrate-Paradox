import { create } from 'zustand';
import { LeniaOrganism } from '../simulation/LeniaOrganisms';
import { ParticleOrganism } from '../simulation/ParticleOrganisms';

export interface OrganismProfile {
  type: 'lenia' | 'particle';
  organism: LeniaOrganism | ParticleOrganism;
}

interface SelectedOrganismState {
  selectedOrganism: OrganismProfile | null;
  setSelectedOrganism: (organism: OrganismProfile | null) => void;
  clearSelection: () => void;
}

export const useSelectedOrganism = create<SelectedOrganismState>((set) => ({
  selectedOrganism: null,
  setSelectedOrganism: (organism) => set({ selectedOrganism: organism }),
  clearSelection: () => set({ selectedOrganism: null }),
}));