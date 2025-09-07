import React from 'react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Slider } from '../ui/slider';
import { Label } from '../ui/label';
import { useParticleLife } from '../../lib/stores/useParticleLife';

export const ParticleLifeControls: React.FC = () => {
  const {
    settings,
    isRunning,
    play,
    pause,
    reset,
    randomizeRules,
    updateSettings
  } = useParticleLife();

  const colors = ['green', 'red', 'orange', 'cyan', 'magenta', 'yellow', 'white'];

  return (
    <Card className="w-full max-w-sm bg-black border-gray-300 border-2">
      <CardHeader className="bg-black border-b border-gray-300 pb-3">
        <CardTitle 
          className="text-gray-100 text-xl font-black tracking-wider" 
          style={{ fontFamily: 'Orbitron, monospace', textShadow: '0 0 10px rgba(74, 222, 128, 0.5)' }}
        >
          SUBSTRATE PARADOX
        </CardTitle>
        <div className="text-xs text-gray-400 mt-1 italic" style={{ fontFamily: 'Orbitron, monospace' }}>
          a tribute to Lenia and Clusters
        </div>
      </CardHeader>
      <CardContent className="space-y-4 bg-black text-gray-100 p-4">
        {/* Play Controls with Status */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <Button 
              onClick={isRunning ? pause : play} 
              className="bg-gray-700 hover:bg-gray-600 text-white border-gray-400 border flex-1"
            >
              {isRunning ? 'Pause' : 'Play'}
            </Button>
            <div className={`w-3 h-3 rounded-full ${isRunning ? 'bg-green-500 shadow-lg shadow-green-500/50' : 'bg-red-500 shadow-lg shadow-red-500/50'}`}></div>
          </div>
          <div className="flex gap-2">
            <Button 
              onClick={reset} 
              className="bg-gray-800 hover:bg-gray-700 text-white border-gray-400 border"
              style={{ width: '60%' }}
            >
              Reset
            </Button>
            <Button 
              onClick={randomizeRules} 
              className="bg-gray-800 hover:bg-gray-700 text-white border-gray-400 border"
              style={{ width: '60%' }}
            >
              Random
            </Button>
          </div>
        </div>

        {/* Basic Settings */}
        <div className="space-y-3">
          <div>
            <Label className="text-gray-200 font-medium">Number of Colors: {settings.numColors}</Label>
            <Slider
              value={[settings.numColors]}
              onValueChange={(value) => {
                updateSettings({ numColors: value[0] });
                // Reset simulation to apply new color count
                reset();
              }}
              min={1}
              max={7}
              step={1}
              className="mt-2 slider-white"
            />
          </div>

          <div>
            <Label className="text-gray-200 font-medium">Atoms per Color: {settings.atomsPerColor}</Label>
            <Slider
              value={[settings.atomsPerColor]}
              onValueChange={(value) => {
                updateSettings({ atomsPerColor: value[0] });
                // Reset simulation to apply new atom count
                reset();
              }}
              min={100}
              max={800}
              step={20}
              className="mt-2 slider-white"
            />
          </div>

          <div>
            <Label className="text-gray-200 font-medium">Time Scale: {settings.timeScale.toFixed(2)}</Label>
            <Slider
              value={[settings.timeScale]}
              onValueChange={(value) => updateSettings({ timeScale: value[0] })}
              min={0.1}
              max={3.0}
              step={0.1}
              className="mt-2 slider-white"
            />
          </div>

          <div>
            <Label className="text-gray-200 font-medium">Viscosity: {settings.viscosity.toFixed(2)}</Label>
            <Slider
              value={[settings.viscosity]}
              onValueChange={(value) => updateSettings({ viscosity: value[0] })}
              min={0.1}
              max={1.0}
              step={0.05}
              className="mt-2 slider-white"
            />
          </div>

          <div>
            <Label className="text-gray-200 font-medium">Gravity: {settings.gravity.toFixed(2)}</Label>
            <Slider
              value={[settings.gravity]}
              onValueChange={(value) => updateSettings({ gravity: value[0] })}
              min={-0.5}
              max={2.0}
              step={0.1}
              className="mt-2 slider-white"
            />
          </div>

          <div>
            <Label className="text-gray-200 font-medium">Atom Size: {settings.atomRadius}</Label>
            <Slider
              value={[settings.atomRadius]}
              onValueChange={(value) => updateSettings({ atomRadius: value[0] })}
              min={1}
              max={8}
              step={0.5}
              className="mt-2 slider-white"
            />
          </div>
        </div>

        {/* Environmental Settings */}
        <div className="space-y-3 border-t border-gray-600 pt-3">
          <Label className="text-sm font-bold text-gray-100">Environment</Label>
          
          <div>
            <Label className="text-gray-200 font-medium">Land/Water Ratio: {settings.landWaterRatio?.toFixed(2) || '0.30'}</Label>
            <Slider
              value={[settings.landWaterRatio || 0.3]}
              onValueChange={(value) => updateSettings({ landWaterRatio: value[0] })}
              min={0.1}
              max={0.9}
              step={0.05}
              className="mt-2 slider-white"
            />
          </div>

          <div>
            <Label className="text-gray-200 font-medium">Lenia Population: {settings.leniaPopulation || 3}</Label>
            <Slider
              value={[settings.leniaPopulation || 3]}
              onValueChange={(value) => {
                updateSettings({ leniaPopulation: value[0] });
                // Reset to regenerate Lenia organisms
                reset();
              }}
              min={0}
              max={8}
              step={1}
              className="mt-2 slider-white"
            />
          </div>

          <div>
            <Label className="text-gray-200 font-medium">Lenia Viscosity: {settings.leniaViscosity?.toFixed(2) || '0.80'}</Label>
            <Slider
              value={[settings.leniaViscosity || 0.8]}
              onValueChange={(value) => updateSettings({ leniaViscosity: value[0] })}
              min={0.1}
              max={1.0}
              step={0.05}
              className="mt-2 slider-white"
            />
          </div>

          <div>
            <Label className="text-gray-200 font-medium">Terrain Friction: {settings.terrainViscosity?.toFixed(2) || '0.10'}</Label>
            <Slider
              value={[settings.terrainViscosity || 0.1]}
              onValueChange={(value) => updateSettings({ terrainViscosity: value[0] })}
              min={0.01}
              max={0.5}
              step={0.01}
              className="mt-2 slider-white"
            />
          </div>
        </div>

        {/* Color Rules Matrix */}
        <div className="space-y-2 border-t border-gray-600 pt-3">
          <Label className="text-sm font-bold text-gray-100">Attraction/Repulsion Rules</Label>
          <div className="text-xs text-gray-300 mb-2">
            Click Random Rules to generate new interactions
          </div>
          
          {/* Show current active colors */}
          <div className="grid grid-cols-4 gap-1 text-xs">
            {colors.slice(0, settings.numColors).map((color, i) => (
              <div 
                key={color}
                className="w-4 h-4 rounded border-2 border-gray-400"
                style={{ backgroundColor: color }}
                title={color}
              />
            ))}
          </div>
        </div>

        {/* Instructions */}
        <div className="text-xs text-gray-300 space-y-1 border-t border-gray-600 pt-3">
          <div className="mb-2 text-xs font-bold text-gray-100">Hybrid Artificial Life:</div>
          <p>• Brown areas = Land (less gravity)</p>
          <p>• Blue areas = Water (more gravity)</p>
          <p>• Cyan blobs = Lenia organisms (viscous barriers)</p>
          <p>• Particles can be trapped in Lenia!</p>
          
          <div className="mt-3 text-xs font-bold text-gray-100">Controls:</div>
          <p><strong className="text-white">Click:</strong> Attract particles</p>
          <p><strong className="text-white">Shift+Click:</strong> Repel particles</p>
          <p><strong className="text-white">R key:</strong> Random rules</p>
          <p><strong className="text-white">O key:</strong> Reset positions</p>
        </div>
      </CardContent>
    </Card>
  );
};