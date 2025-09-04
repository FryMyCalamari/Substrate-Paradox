import React from 'react';
import { useSimulation } from '../../lib/stores/useSimulation';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Slider } from '../ui/slider';
import { Switch } from '../ui/switch';
import { Label } from '../ui/label';

const ControlPanel: React.FC = () => {
  const {
    isRunning,
    settings,
    play,
    pause,
    reset,
    updateSettings
  } = useSimulation();

  const handleSettingChange = (key: string, value: number | boolean) => {
    updateSettings({ [key]: value });
  };

  return (
    <Card className="w-80 bg-black/80 text-white border-gray-700">
      <CardHeader>
        <CardTitle className="text-lg font-bold">Simulation Controls</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Playback Controls */}
        <div className="flex gap-2">
          <Button 
            onClick={isRunning ? pause : play}
            variant={isRunning ? "destructive" : "default"}
            className="flex-1"
          >
            {isRunning ? 'Pause' : 'Play'}
          </Button>
          <Button onClick={reset} variant="outline" className="flex-1">
            Reset
          </Button>
        </div>

        {/* Resource Settings */}
        <div className="space-y-3">
          <h4 className="font-semibold text-sm">Resources</h4>
          
          <div className="space-y-2">
            <Label className="text-xs">Food (R1): {settings.foodAmount.toFixed(2)}</Label>
            <Slider
              value={[settings.foodAmount]}
              onValueChange={([value]) => handleSettingChange('foodAmount', value)}
              min={0}
              max={1}
              step={0.01}
              className="w-full"
            />
          </div>
          
          <div className="space-y-2">
            <Label className="text-xs">Water (R2): {settings.waterAmount.toFixed(2)}</Label>
            <Slider
              value={[settings.waterAmount]}
              onValueChange={([value]) => handleSettingChange('waterAmount', value)}
              min={0}
              max={1}
              step={0.01}
              className="w-full"
            />
          </div>
        </div>

        {/* Organism Settings */}
        <div className="space-y-3">
          <h4 className="font-semibold text-sm">Organisms</h4>
          
          <div className="space-y-2">
            <Label className="text-xs">Lenia Population: {settings.leniaPopulation}</Label>
            <Slider
              value={[settings.leniaPopulation]}
              onValueChange={([value]) => handleSettingChange('leniaPopulation', Math.round(value))}
              min={0}
              max={50}
              step={1}
              className="w-full"
            />
          </div>
          
          <div className="space-y-2">
            <Label className="text-xs">Particle Population: {settings.particlePopulation}</Label>
            <Slider
              value={[settings.particlePopulation]}
              onValueChange={([value]) => handleSettingChange('particlePopulation', Math.round(value))}
              min={0}
              max={30}
              step={1}
              className="w-full"
            />
          </div>
        </div>

        {/* Evolution Settings */}
        <div className="space-y-3">
          <h4 className="font-semibold text-sm">Evolution</h4>
          
          <div className="flex items-center space-x-2">
            <Switch
              checked={settings.enableMutation}
              onCheckedChange={(checked) => handleSettingChange('enableMutation', checked)}
            />
            <Label className="text-xs">Enable Mutation</Label>
          </div>
          
          <div className="space-y-2">
            <Label className="text-xs">Mutation Rate: {settings.mutationRate.toFixed(3)}</Label>
            <Slider
              value={[settings.mutationRate]}
              onValueChange={([value]) => handleSettingChange('mutationRate', value)}
              min={0}
              max={0.1}
              step={0.001}
              className="w-full"
            />
          </div>
        </div>

        {/* Interaction Settings */}
        <div className="space-y-3">
          <h4 className="font-semibold text-sm">Interactions</h4>
          
          <div className="flex items-center space-x-2">
            <Switch
              checked={settings.enableCompetition}
              onCheckedChange={(checked) => handleSettingChange('enableCompetition', checked)}
            />
            <Label className="text-xs">Enable Competition</Label>
          </div>
          
          <div className="flex items-center space-x-2">
            <Switch
              checked={settings.enableReproduction}
              onCheckedChange={(checked) => handleSettingChange('enableReproduction', checked)}
            />
            <Label className="text-xs">Enable Reproduction</Label>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ControlPanel;
