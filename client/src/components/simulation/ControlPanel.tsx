import React, { useState } from 'react';
import { useSimulation } from '../../lib/stores/useSimulation';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Slider } from '../ui/slider';
import { Switch } from '../ui/switch';
import { Label } from '../ui/label';

const ControlPanel: React.FC = () => {
  const [isCollapsed, setIsCollapsed] = useState(false);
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
    <Card className="w-80 bg-black/90 text-white border-gray-600 shadow-xl backdrop-blur-sm">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-bold">Controls</CardTitle>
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
            <Button onClick={reset} variant="outline" className="flex-1 text-white border-white hover:bg-white/20">
              Reset
            </Button>
          </div>

          {/* Speed Control */}
          <div className="space-y-2">
            <Label className="text-xs text-white">Speed: {settings.simulationSpeed.toFixed(1)}x</Label>
            <div className="relative">
              <Slider
                value={[settings.simulationSpeed]}
                onValueChange={([value]) => handleSettingChange('simulationSpeed', value)}
                min={0.1}
                max={5.0}
                step={0.1}
                className="w-full [&_[data-orientation=horizontal]]:bg-white/30 [&_[role=slider]]:bg-white [&_[role=slider]]:border-white"
              />
            </div>
          </div>

          {/* Resource Settings */}
          <div className="space-y-3">
            <h4 className="font-semibold text-sm text-white">Resources</h4>
            
            <div className="space-y-2">
              <Label className="text-xs text-white">Food (R1): {settings.foodAmount.toFixed(2)}</Label>
              <div className="relative">
                <Slider
                  value={[settings.foodAmount]}
                  onValueChange={([value]) => handleSettingChange('foodAmount', value)}
                  min={0}
                  max={1}
                  step={0.01}
                  className="w-full [&_[data-orientation=horizontal]]:bg-white/30 [&_[role=slider]]:bg-white [&_[role=slider]]:border-white"
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label className="text-xs text-white">Water (R2): {settings.waterAmount.toFixed(2)}</Label>
              <div className="relative">
                <Slider
                  value={[settings.waterAmount]}
                  onValueChange={([value]) => handleSettingChange('waterAmount', value)}
                  min={0}
                  max={1}
                  step={0.01}
                  className="w-full [&_[data-orientation=horizontal]]:bg-white/30 [&_[role=slider]]:bg-white [&_[role=slider]]:border-white"
                />
              </div>
            </div>
          </div>

          {/* Organism Settings */}
          <div className="space-y-3">
            <h4 className="font-semibold text-sm text-white">Organisms</h4>
            
            <div className="space-y-2">
              <Label className="text-xs text-white">Lenia Population: {settings.leniaPopulation}</Label>
              <div className="relative">
                <Slider
                  value={[settings.leniaPopulation]}
                  onValueChange={([value]) => handleSettingChange('leniaPopulation', Math.round(value))}
                  min={0}
                  max={50}
                  step={1}
                  className="w-full [&_[data-orientation=horizontal]]:bg-white/30 [&_[role=slider]]:bg-white [&_[role=slider]]:border-white"
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label className="text-xs text-white">Particle Population: {settings.particlePopulation}</Label>
              <div className="relative">
                <Slider
                  value={[settings.particlePopulation]}
                  onValueChange={([value]) => handleSettingChange('particlePopulation', Math.round(value))}
                  min={0}
                  max={30}
                  step={1}
                  className="w-full [&_[data-orientation=horizontal]]:bg-white/30 [&_[role=slider]]:bg-white [&_[role=slider]]:border-white"
                />
              </div>
            </div>
          </div>

          {/* Evolution Settings */}
          <div className="space-y-3">
            <h4 className="font-semibold text-sm text-white">Evolution</h4>
            
            <div className="flex items-center space-x-2">
              <Switch
                checked={settings.enableMutation}
                onCheckedChange={(checked) => handleSettingChange('enableMutation', checked)}
                className="data-[state=checked]:bg-white data-[state=unchecked]:bg-gray-600"
              />
              <Label className="text-xs text-white">Enable Mutation</Label>
            </div>
            
            <div className="space-y-2">
              <Label className="text-xs text-white">Mutation Rate: {settings.mutationRate.toFixed(3)}</Label>
              <div className="relative">
                <Slider
                  value={[settings.mutationRate]}
                  onValueChange={([value]) => handleSettingChange('mutationRate', value)}
                  min={0}
                  max={0.1}
                  step={0.001}
                  className="w-full [&_[data-orientation=horizontal]]:bg-white/30 [&_[role=slider]]:bg-white [&_[role=slider]]:border-white"
                />
              </div>
            </div>
          </div>

          {/* Interaction Settings */}
          <div className="space-y-3">
            <h4 className="font-semibold text-sm text-white">Interactions</h4>
            
            <div className="flex items-center space-x-2">
              <Switch
                checked={settings.enableCompetition}
                onCheckedChange={(checked) => handleSettingChange('enableCompetition', checked)}
                className="data-[state=checked]:bg-white data-[state=unchecked]:bg-gray-600"
              />
              <Label className="text-xs text-white">Enable Competition</Label>
            </div>
            
            <div className="flex items-center space-x-2">
              <Switch
                checked={settings.enableReproduction}
                onCheckedChange={(checked) => handleSettingChange('enableReproduction', checked)}
                className="data-[state=checked]:bg-white data-[state=unchecked]:bg-gray-600"
              />
              <Label className="text-xs text-white">Enable Reproduction</Label>
            </div>
          </div>
        </CardContent>
      )}
    </Card>
  );
};

export default ControlPanel;