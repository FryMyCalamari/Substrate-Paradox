import React, { useState } from 'react';
import { useSimulation } from '../../lib/stores/useSimulation';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Progress } from '../ui/progress';
import { Button } from '../ui/button';

const Statistics: React.FC = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);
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
    <Card className="bg-black/90 text-white border-gray-600 shadow-xl backdrop-blur-sm min-w-fit">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-bold">Statistics</CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="text-white hover:bg-white/20"
          >
            {isCollapsed ? '▼' : '▲'}
          </Button>
        </div>
      </CardHeader>
      {!isCollapsed && (
        <CardContent className="pt-0">
          <div className="grid grid-cols-5 gap-4 items-center">
            {/* Simulation Time */}
            <div className="text-center">
              <div className="text-xl font-mono text-white">{formatTime(simulationTime)}</div>
              <div className="text-xs text-gray-400">Time</div>
            </div>

            {/* Lenia Organisms */}
            <div className="space-y-1">
              <div className="text-xs font-semibold text-cyan-400">Lenia</div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold text-white">{leniaStats.count}</span>
                <div className="flex-1">
                  <Progress 
                    value={(leniaStats.avgEnergy / 100) * 100} 
                    className="h-2"
                  />
                </div>
              </div>
              <div className="text-xs text-gray-400">
                Avg: {leniaStats.avgEnergy.toFixed(0)}E, {leniaStats.avgAge.toFixed(0)}A
              </div>
            </div>

            {/* Particle Organisms */}
            <div className="space-y-1">
              <div className="text-xs font-semibold text-orange-400">Particles</div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold text-white">{particleStats.count}</span>
                <div className="flex-1">
                  <Progress 
                    value={(particleStats.avgEnergy / 100) * 100} 
                    className="h-2"
                  />
                </div>
              </div>
              <div className="text-xs text-gray-400">
                Avg: {particleStats.avgEnergy.toFixed(0)}E, {particleStats.avgParticles.toFixed(0)}P
              </div>
            </div>

            {/* Resources */}
            <div className="space-y-1">
              <div className="text-xs font-semibold text-green-400">Food (R1)</div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-white">{resourceStats.totalR1.toFixed(0)}</span>
                <div className="flex-1">
                  <Progress 
                    value={(resourceStats.avgR1 / 1.0) * 100} 
                    className="h-2"
                  />
                </div>
              </div>
              <div className="text-xs text-gray-400">
                Avg: {resourceStats.avgR1.toFixed(2)}
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-xs font-semibold text-blue-400">Water (R2)</div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-white">{resourceStats.totalR2.toFixed(0)}</span>
                <div className="flex-1">
                  <Progress 
                    value={(resourceStats.avgR2 / 1.0) * 100} 
                    className="h-2"
                  />
                </div>
              </div>
              <div className="text-xs text-gray-400">
                Avg: {resourceStats.avgR2.toFixed(2)}, {(environment.waterPercentage * 100).toFixed(0)}% water
              </div>
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
};

export default Statistics;