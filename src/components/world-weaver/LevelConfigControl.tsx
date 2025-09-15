
"use client";

import { LevelConfig, LevelObjectConfig, ObjectShape, SeparationMode } from "@/lib/world-config";
import { AccordionContent, AccordionTrigger } from "@/components/ui/accordion";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import React from "react";
import { RadioGroup, RadioGroupItem } from "../ui/radio-group";

interface LevelConfigControlProps {
  level: LevelConfig;
  onLevelChange: (updatedLevel: LevelConfig) => void;
}

export default function LevelConfigControl({ level, onLevelChange }: LevelConfigControlProps) {
  const handleEnabledChange = (enabled: boolean) => {
    onLevelChange({ ...level, enabled });
  };

  const handleObjectCountChange = (value: number) => {
    onLevelChange({ ...level, objectCount: value });
  };

  const handleClusterRadiusChange = (value: number) => {
    onLevelChange({ ...level, clusterRadius: value });
  };

  const handleObjectSeparationChange = (value: number) => {
    onLevelChange({ ...level, objectSeparation: value });
  };
  
  const handleSeparationModeChange = (mode: SeparationMode) => {
    onLevelChange({ ...level, separationMode: mode });
  };

  const handleVerticalScatterChange = (value: number) => {
    onLevelChange({ ...level, verticalScatter: value });
  };

  const handleShakeIntensityChange = (value: number) => {
    onLevelChange({ ...level, shakeIntensity: value });
  };

  const handleObjectTypeChange = (type: ObjectShape) => {
    const newObjectConfig: LevelObjectConfig = {
        type: type,
        color: level.objectConfig.color,
        scale: level.objectConfig.scale,
    };
    onLevelChange({ ...level, objectConfig: newObjectConfig });
  };

  const handleObjectConfigChange = <K extends keyof LevelObjectConfig>(key: K, value: LevelObjectConfig[K]) => {
    onLevelChange({ ...level, objectConfig: { ...level.objectConfig, [key]: value } });
  };

  return (
    <React.Fragment>
      <div className="flex items-center justify-between w-full px-2">
        <AccordionTrigger className="flex-1 hover:no-underline justify-start py-4">
            <span className="font-medium">{level.label}</span>
        </AccordionTrigger>
        <Switch
            checked={level.enabled}
            onCheckedChange={handleEnabledChange}
            aria-label={`Enable ${level.label}`}
        />
      </div>
      <AccordionContent className="px-2 pt-2">
        <div className={`space-y-4 transition-opacity ${!level.enabled ? 'opacity-50 pointer-events-none' : ''}`}>
          <div className="space-y-2">
            <Label>Object Count: {level.objectCount}</Label>
            <Slider
              value={[level.objectCount]}
              onValueChange={([val]) => handleObjectCountChange(val)}
              min={1}
              max={500}
              step={1}
            />
          </div>

          <div className="space-y-2">
            <Label>Cluster Radius: {level.clusterRadius.toFixed(2)}</Label>
            <Slider
              value={[level.clusterRadius]}
              onValueChange={([val]) => handleClusterRadiusChange(val)}
              min={0}
              max={50}
              step={0.1}
            />
          </div>

          <div className="space-y-2">
            <Label>Object Separation: {level.objectSeparation.toFixed(2)}</Label>
            <Slider
              value={[level.objectSeparation]}
              onValueChange={([val]) => handleObjectSeparationChange(val)}
              min={0.1}
              max={5}
              step={0.05}
            />
          </div>

          <div className="space-y-2">
            <Label>Separation Mode</Label>
            <RadioGroup
              value={level.separationMode}
              onValueChange={(value: SeparationMode) => handleSeparationModeChange(value)}
              className="flex gap-4"
            >
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="random" id={`random-${level.id}`} />
                <Label htmlFor={`random-${level.id}`} className="font-normal">Random</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="linear" id={`linear-${level.id}`} />
                <Label htmlFor={`linear-${level.id}`} className="font-normal">Linear</Label>
              </div>
            </RadioGroup>
          </div>

          <div className="space-y-2">
            <Label>Vertical Scatter: {level.verticalScatter.toFixed(2)}</Label>
            <Slider
              value={[level.verticalScatter]}
              onValueChange={([val]) => handleVerticalScatterChange(val)}
              min={0}
              max={50}
              step={0.1}
            />
          </div>

          <div className="space-y-2">
            <Label>Shake Intensity: {level.shakeIntensity.toFixed(2)}</Label>
            <Slider
              value={[level.shakeIntensity]}
              onValueChange={([val]) => handleShakeIntensityChange(val)}
              min={0}
              max={1}
              step={0.01}
            />
          </div>

          <div className="space-y-2">
            <Label>Object Type</Label>
            <Select value={level.objectConfig.type} onValueChange={handleObjectTypeChange}>
              <SelectTrigger>
                <SelectValue placeholder="Select object type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="sphere">Sphere</SelectItem>
                <SelectItem value="square">Square</SelectItem>
                <SelectItem value="triangle">Triangle</SelectItem>
                <SelectItem value="rhomboid">Rhomboid</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <Separator />

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Color</Label>
              <Input
                type="color"
                value={level.objectConfig.color}
                onChange={(e) => handleObjectConfigChange('color', e.target.value)}
                className="w-full"
              />
            </div>
            <div className="space-y-2">
              <Label>Scale: {level.objectConfig.scale.toFixed(2)}</Label>
              <Slider
                value={[level.objectConfig.scale]}
                onValueChange={([val]) => handleObjectConfigChange('scale', val)}
                min={0.1}
                max={5}
                step={0.1}
              />
            </div>
          </div>
        </div>
      </AccordionContent>
    </React.Fragment>
  );
}
