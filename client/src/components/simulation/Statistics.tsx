import React, { useState } from 'react';
import { useSimulation } from '../../lib/stores/useSimulation';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Progress } from '../ui/progress';
import { Button } from '../ui/button';
import { LeniaOrganism } from '../../lib/simulation/LeniaOrganisms';
import { ParticleOrganism } from '../../lib/simulation/ParticleOrganisms';

interface OrganismProfile {
  type: 'lenia' | 'particle';
  organism: LeniaOrganism | ParticleOrganism;
}

const Statistics: React.FC = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [selectedOrganism, setSelectedOrganism] = useState<OrganismProfile | null>(null);
  
  const {
    leniaOrganisms,
    particleOrganisms,
    environment,
    simulationTime
  } = useSimulation();

  // Calculate statistics
  const leniaStats = {
    count: leniaOrganisms.length,
    avgEnergy: leniaOrganisms.length > 0 
      ? leniaOrganisms.reduce((sum, org) => sum + org.energy, 0) / leniaOrganisms.length 
      : 0,
    avgAge: leniaOrganisms.length > 0 
      ? leniaOrganisms.reduce((sum, org) => sum + org.age, 0) / leniaOrganisms.length 
      : 0
  };

  const particleStats = {
    count: particleOrganisms.length,
    avgParticles: particleOrganisms.length > 0 
      ? particleOrganisms.reduce((sum, org) => sum + org.particles.length, 0) / particleOrganisms.length 
      : 0,
    avgEnergy: particleOrganisms.length > 0 
      ? particleOrganisms.reduce((sum, org) => sum + org.energy, 0) / particleOrganisms.length 
      : 0
  };

  // Calculate resource totals
  const resourceStats = environment.getResourceStats();

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatNumber = (num: number): string => {
    return num.toFixed(1);
  };

  // Render organism profile section
  const renderOrganismProfile = () => {
    if (!selectedOrganism) return null;

    const { type, organism } = selectedOrganism;

    return (
      <div className="mt-4 p-3 bg-gray-800/50 rounded border border-gray-600">
        <div className="flex justify-between items-center mb-2">
          <h4 className="text-sm font-semibold text-yellow-400">
            {type === 'lenia' ? 'Lenia Profile' : 'Particle Blob Analysis'}
          </h4>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelectedOrganism(null)}
            className="text-gray-400 hover:text-white h-6 w-6 p-0"
          >
            ×
          </Button>
        </div>

        {type === 'lenia' && (
          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-gray-400">ID:</span>
              <span className="text-white font-mono">{(organism as LeniaOrganism).id.slice(0, 8)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Energy:</span>
              <span className="text-white">{formatNumber(organism.energy)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Age:</span>
              <span className="text-white">{formatNumber(organism.age)}s</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Radius:</span>
              <span className="text-white">{formatNumber((organism as LeniaOrganism).radius)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Growth:</span>
              <span className="text-white">{formatNumber((organism as LeniaOrganism).genome.growthRate * 100)}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Mutation:</span>
              <span className="text-white">{formatNumber((organism as LeniaOrganism).genome.mutationRate * 100)}%</span>
            </div>
          </div>
        )}

        {type === 'particle' && (
          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-gray-400">ID:</span>
              <span className="text-white font-mono">{(organism as ParticleOrganism).id.slice(0, 8)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Energy:</span>
              <span className="text-white">{formatNumber(organism.energy)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Age:</span>
              <span className="text-white">{formatNumber(organism.age)}s</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Particles:</span>
              <span className="text-white">{(organism as ParticleOrganism).particles.length}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Cohesion:</span>
              <span className="text-white">{formatNumber((organism as ParticleOrganism).genome.cohesionRadius)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Max Speed:</span>
              <span className="text-white">{formatNumber((organism as ParticleOrganism).genome.maxSpeed)}</span>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col">
      <Card className="bg-black/90 text-white border-gray-600 shadow-xl backdrop-blur-sm flex-1 flex flex-col">
        <CardHeader className="pb-2 px-3 py-2 flex-shrink-0">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-bold">Stats</CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="text-white hover:bg-white/20 h-6 w-6 p-0"
            >
              {isCollapsed ? '▼' : '▲'}
            </Button>
          </div>
        </CardHeader>
        
        {!isCollapsed && (
          <CardContent className="pt-0 px-3 pb-2 flex-1 overflow-y-auto">
            {/* Simulation Time */}
            <div className="text-center mb-3 pb-2 border-b border-gray-700">
              <div className="text-lg font-mono text-white">{formatTime(simulationTime)}</div>
              <div className="text-xs text-gray-400">Simulation Time</div>
            </div>

            {/* Lenia Organisms */}
            <div className="mb-3 pb-2 border-b border-gray-700">
              <div className="text-xs font-semibold text-cyan-400 mb-1">Lenia Organisms</div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-400">Count:</span>
                  <span className="text-white font-bold">{leniaStats.count}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-400">Avg Energy:</span>
                  <span className="text-white">{formatNumber(leniaStats.avgEnergy)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-400">Avg Age:</span>
                  <span className="text-white">{formatNumber(leniaStats.avgAge)}s</span>
                </div>
              </div>
            </div>

            {/* Particle Organisms */}
            <div className="mb-3 pb-2 border-b border-gray-700">
              <div className="text-xs font-semibold text-orange-400 mb-1">Particle Organisms</div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-400">Count:</span>
                  <span className="text-white font-bold">{particleStats.count}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-400">Avg Particles:</span>
                  <span className="text-white">{formatNumber(particleStats.avgParticles)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-400">Avg Energy:</span>
                  <span className="text-white">{formatNumber(particleStats.avgEnergy)}</span>
                </div>
              </div>
            </div>

            {/* Environment Resources */}
            <div className="mb-3">
              <div className="text-xs font-semibold text-green-400 mb-1">Resources</div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-400">R1 (Food):</span>
                  <span className="text-white">{formatNumber(resourceStats.totalR1)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-400">R2 (Water):</span>
                  <span className="text-white">{formatNumber(resourceStats.totalR2)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-gray-400">Land/Water:</span>
                  <span className="text-white">{formatNumber(resourceStats.landPercentage)}%</span>
                </div>
              </div>
            </div>

            {/* Click Instructions */}
            <div className="text-xs text-gray-500 italic mt-3 pt-2 border-t border-gray-700">
              Click organisms to view details
            </div>

            {/* Organism Profile */}
            {renderOrganismProfile()}
          </CardContent>
        )}
      </Card>
    </div>
  );
};

// Export function to set selected organism (to be called from SimulationCanvas)
export const setSelectedOrganism = (organism: LeniaOrganism | ParticleOrganism | null) => {
  // This will be handled via a global state or ref
  console.log('Selected organism:', organism);
};

export default Statistics;