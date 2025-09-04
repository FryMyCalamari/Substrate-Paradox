import React from 'react';
import { useSimulation } from '../../lib/stores/useSimulation';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Progress } from '../ui/progress';

const Statistics: React.FC = () => {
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

  return (
    <Card className="w-80 bg-black/80 text-white border-gray-700">
      <CardHeader>
        <CardTitle className="text-lg font-bold">Statistics</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Simulation Time */}
        <div className="text-center">
          <div className="text-2xl font-mono">{formatTime(simulationTime)}</div>
          <div className="text-xs text-gray-400">Simulation Time</div>
        </div>

        {/* Lenia Organisms */}
        <div className="space-y-2">
          <h4 className="font-semibold text-sm text-cyan-400">Lenia Organisms</h4>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <div className="text-gray-400">Population</div>
              <div className="font-bold text-lg">{leniaStats.count}</div>
            </div>
            <div>
              <div className="text-gray-400">Avg Energy</div>
              <div className="font-bold">{leniaStats.avgEnergy.toFixed(1)}</div>
            </div>
          </div>
          <div>
            <div className="text-gray-400 text-xs">Avg Age: {leniaStats.avgAge.toFixed(1)} cycles</div>
            <Progress 
              value={(leniaStats.avgEnergy / 100) * 100} 
              className="h-2 mt-1"
            />
          </div>
        </div>

        {/* Particle Organisms */}
        <div className="space-y-2">
          <h4 className="font-semibold text-sm text-orange-400">Particle Organisms</h4>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div>
              <div className="text-gray-400">Population</div>
              <div className="font-bold text-lg">{particleStats.count}</div>
            </div>
            <div>
              <div className="text-gray-400">Avg Energy</div>
              <div className="font-bold">{particleStats.avgEnergy.toFixed(1)}</div>
            </div>
          </div>
          <div>
            <div className="text-gray-400 text-xs">Avg Particles: {particleStats.avgParticles.toFixed(1)}</div>
            <Progress 
              value={(particleStats.avgEnergy / 100) * 100} 
              className="h-2 mt-1"
            />
          </div>
        </div>

        {/* Resources */}
        <div className="space-y-2">
          <h4 className="font-semibold text-sm text-green-400">Resources</h4>
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-gray-400">Food (R1)</span>
              <span>{resourceStats.totalR1.toFixed(0)}</span>
            </div>
            <Progress 
              value={(resourceStats.avgR1 / 1.0) * 100} 
              className="h-2"
            />
            
            <div className="flex justify-between text-xs">
              <span className="text-gray-400">Water (R2)</span>
              <span>{resourceStats.totalR2.toFixed(0)}</span>
            </div>
            <Progress 
              value={(resourceStats.avgR2 / 1.0) * 100} 
              className="h-2"
            />
          </div>
        </div>

        {/* Environment */}
        <div className="space-y-2">
          <h4 className="font-semibold text-sm text-blue-400">Environment</h4>
          <div className="text-xs">
            <div className="flex justify-between">
              <span className="text-gray-400">Land Coverage</span>
              <span>{((1 - environment.waterPercentage) * 100).toFixed(1)}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400">Water Coverage</span>
              <span>{(environment.waterPercentage * 100).toFixed(1)}%</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default Statistics;
