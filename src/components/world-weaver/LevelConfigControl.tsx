
"use client";

import { LevelConfig, LevelObjectConfig, ObjectShape, ObjectType, SeparationMode } from "@/lib/world-config";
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

  const handleObjectTypeChange = (type: ObjectType) => {
    let newObjectConfig: LevelObjectConfig;
    const existingColor = 'color' in level.objectConfig ? level.objectConfig.color : '#4098EE';
    const existingScale = 'scale' in level.objectConfig ? level.objectConfig.scale : 1;

    if (type === 'glass') {
      newObjectConfig = {
        type: 'glass',
        color: existingColor,
        scale: existingScale
      };
    } else if (type === 'planet') {
        newObjectConfig = {
            type: 'planet',
            color: existingColor,
            scale: existingScale
        }
    } else if (['sphere', 'triangle', 'square', 'rhomboid'].includes(type)) {
      newObjectConfig = {
        type: type as ObjectShape,
        color: existingColor,
        scale: existingScale,
      };
    } else { // llm-image
      newObjectConfig = {
        type: 'llm-image',
        prompt: 'a beautiful landscape',
        model: 'googleai/gemini-2.5-flash-image-preview',
        apiKey: '',
        scale: 1.5,
      };
    }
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
                <Separator />
                <SelectItem value="glass">Glass</SelectItem>
                <SelectItem value="planet">Planet</SelectItem>
                <SelectItem value="llm-image" disabled>LLM Image (soon)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <Separator />

          {('color' in level.objectConfig) && (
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
          )}

          {level.objectConfig.type === 'llm-image' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Prompt</Label>
                <Input
                  value={level.objectConfig.prompt}
                  onChange={(e) => handleObjectConfigChange('prompt', e.target.value)}
                  placeholder="e.g., a vibrant alien jungle"
                />
              </div>
              <div className="space-y-2">
                <Label>API Key</Label>
                <Input
                  type="password"
                  value={level.objectConfig.apiKey}
                  onChange={(e) => handleObjectConfigChange('apiKey', e.target.value)}
                  placeholder="Enter your API key"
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
          )}
        </div>
      </AccordionContent>
    </React.Fragment>
  );
}
