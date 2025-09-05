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
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Particle Life Controls</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Play Controls */}
        <div className="flex gap-2">
          <Button onClick={isRunning ? pause : play} variant="default">
            {isRunning ? 'Pause' : 'Play'}
          </Button>
          <Button onClick={reset} variant="outline">
            Reset
          </Button>
          <Button onClick={randomizeRules} variant="outline">
            Random Rules
          </Button>
        </div>

        {/* Basic Settings */}
        <div className="space-y-3">
          <div>
            <Label>Number of Colors: {settings.numColors}</Label>
            <Slider
              value={[settings.numColors]}
              onValueChange={(value) => updateSettings({ numColors: value[0] })}
              min={1}
              max={7}
              step={1}
              className="mt-2"
            />
          </div>

          <div>
            <Label>Atoms per Color: {settings.atomsPerColor}</Label>
            <Slider
              value={[settings.atomsPerColor]}
              onValueChange={(value) => updateSettings({ atomsPerColor: value[0] })}
              min={50}
              max={500}
              step={10}
              className="mt-2"
            />
          </div>

          <div>
            <Label>Time Scale: {settings.timeScale.toFixed(2)}</Label>
            <Slider
              value={[settings.timeScale]}
              onValueChange={(value) => updateSettings({ timeScale: value[0] })}
              min={0.1}
              max={3.0}
              step={0.1}
              className="mt-2"
            />
          </div>

          <div>
            <Label>Viscosity: {settings.viscosity.toFixed(2)}</Label>
            <Slider
              value={[settings.viscosity]}
              onValueChange={(value) => updateSettings({ viscosity: value[0] })}
              min={0.1}
              max={1.0}
              step={0.05}
              className="mt-2"
            />
          </div>

          <div>
            <Label>Gravity: {settings.gravity.toFixed(2)}</Label>
            <Slider
              value={[settings.gravity]}
              onValueChange={(value) => updateSettings({ gravity: value[0] })}
              min={0.0}
              max={1.0}
              step={0.05}
              className="mt-2"
            />
          </div>

          <div>
            <Label>Atom Size: {settings.atomRadius}</Label>
            <Slider
              value={[settings.atomRadius]}
              onValueChange={(value) => updateSettings({ atomRadius: value[0] })}
              min={1}
              max={8}
              step={0.5}
              className="mt-2"
            />
          </div>
        </div>

        {/* Environmental Settings */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">Environment</Label>
          
          <div>
            <Label>Land/Water Ratio: {settings.landWaterRatio.toFixed(2)}</Label>
            <Slider
              value={[settings.landWaterRatio]}
              onValueChange={(value) => updateSettings({ landWaterRatio: value[0] })}
              min={0.1}
              max={0.9}
              step={0.05}
              className="mt-2"
            />
          </div>

          <div>
            <Label>Lenia Population: {settings.leniaPopulation}</Label>
            <Slider
              value={[settings.leniaPopulation]}
              onValueChange={(value) => updateSettings({ leniaPopulation: value[0] })}
              min={0}
              max={10}
              step={1}
              className="mt-2"
            />
          </div>

          <div>
            <Label>Lenia Viscosity: {settings.leniaViscosity.toFixed(2)}</Label>
            <Slider
              value={[settings.leniaViscosity]}
              onValueChange={(value) => updateSettings({ leniaViscosity: value[0] })}
              min={0.01}
              max={0.5}
              step={0.01}
              className="mt-2"
            />
          </div>
        </div>

        {/* Color Rules Matrix */}
        <div className="space-y-2">
          <Label className="text-sm font-medium">Attraction/Repulsion Rules</Label>
          <div className="text-xs text-muted-foreground mb-2">
            Click Random Rules to generate new interactions
          </div>
          
          {/* Show current active colors */}
          <div className="grid grid-cols-4 gap-1 text-xs">
            {colors.slice(0, settings.numColors).map((color, i) => (
              <div 
                key={color}
                className="w-4 h-4 rounded border"
                style={{ backgroundColor: color }}
                title={color}
              />
            ))}
          </div>
        </div>

        {/* Instructions */}
        <div className="text-xs text-muted-foreground space-y-1">
          <div className="mb-2 text-xs font-medium">Environment Features:</div>
          <p>• Brown areas = Land (less gravity)</p>
          <p>• Blue areas = Water (more gravity)</p>
          <p>• Cyan blobs = Lenia organisms</p>
          <p>• Particles get trapped in Lenia!</p>
          
          <div className="mt-3 text-xs font-medium">Controls:</div>
          <p><strong>Click:</strong> Attract particles</p>
          <p><strong>Shift+Click:</strong> Repel particles</p>
          <p><strong>R key:</strong> Random rules</p>
          <p><strong>O key:</strong> Reset positions</p>
        </div>
      </CardContent>
    </Card>
  );
};