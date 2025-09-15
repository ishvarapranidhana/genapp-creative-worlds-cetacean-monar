
"use client";

import { WorldConfig, LevelConfig, LevelObjectConfig } from "@/lib/world-config";
import {
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
} from "@/components/ui/sidebar";
import {
  Accordion,
  AccordionItem,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { saveWorldConfiguration } from "@/app/actions";
import { WandSparkles, HardDriveDownload, Camera } from "lucide-react";
import LevelConfigControl from "./LevelConfigControl";
import { ScrollArea } from "../ui/scroll-area";
import { Separator } from "../ui/separator";
import { Switch } from "../ui/switch";

interface ConfigPanelProps {
  config: WorldConfig;
  onConfigChange: (config: WorldConfig) => void;
  onCapture: () => void;
}

export default function ConfigPanel({ config, onConfigChange, onCapture }: ConfigPanelProps) {
  const { toast } = useToast();

  const handleGlobalChange = <K extends keyof WorldConfig['global']>(key: K, value: WorldConfig['global'][K]) => {
    onConfigChange({ ...config, global: { ...config.global, [key]: value } });
  };
  
  const handleGridChange = <K extends keyof WorldConfig['global']['grid']>(key: K, value: WorldConfig['global']['grid'][K]) => {
    const newGrid = { ...config.global.grid, [key]: value };
    handleGlobalChange('grid', newGrid);
  };

  const handleLevelChange = (updatedLevel: LevelConfig) => {
    const newLevels = config.levels.map(l => l.id === updatedLevel.id ? updatedLevel : l);
    onConfigChange({ ...config, levels: newLevels });
  };

  const handleFreeze = async () => {
    const result = await saveWorldConfiguration(config);
    if (result.success) {
      toast({
        title: "World Frozen",
        description: "Your world configuration has been saved.",
      });
    }
  };

  return (
    <>
      <SidebarHeader>
        <div className="flex items-center gap-2">
          <WandSparkles className="size-6 text-primary" />
          <h2 className="text-xl font-semibold font-headline">World Weaver</h2>
        </div>
      </SidebarHeader>

      <ScrollArea className="h-full">
        <SidebarContent className="pb-4">
          <SidebarGroup>
            <SidebarGroupLabel>Global Settings</SidebarGroupLabel>
            <div className="space-y-4 p-2">
              <div className="space-y-2">
                <Label htmlFor="ambient-light">Ambient Light</Label>
                <Slider
                  id="ambient-light"
                  value={[config.global.ambientLightIntensity]}
                  onValueChange={([val]) => handleGlobalChange('ambientLightIntensity', val)}
                  min={0}
                  max={5}
                  step={0.1}
                />
              </div>
              <div className="space-y-2">
                <Label>Cluster Separation</Label>
                 <Slider
                  value={[config.global.clusterSeparation]}
                  onValueChange={([val]) => handleGlobalChange('clusterSeparation', val)}
                  min={0}
                  max={20}
                  step={0.5}
                />
              </div>
               <div className="space-y-2">
                <Label>Camera Frustum</Label>
                 <Slider
                  value={[config.global.cameraFrustum]}
                  onValueChange={([val]) => handleGlobalChange('cameraFrustum', val)}
                  min={10}
                  max={200}
                  step={1}
                />
              </div>
              <div className="space-y-2">
                <Label>Camera Near</Label>
                 <Slider
                  value={[config.global.cameraNear]}
                  onValueChange={([val]) => handleGlobalChange('cameraNear', val)}
                  min={0.1}
                  max={50}
                  step={0.1}
                />
              </div>
              <div className="space-y-2">
                <Label>Camera Far</Label>
                 <Slider
                  value={[config.global.cameraFar]}
                  onValueChange={([val]) => handleGlobalChange('cameraFar', val)}
                  min={50}
                  max={4000}
                  step={10}
                />
              </div>
               <div className="flex items-center justify-between">
                <Label htmlFor="debug-camera">Debug Camera</Label>
                <Switch
                  id="debug-camera"
                  checked={config.global.debugCamera}
                  onCheckedChange={(checked) => handleGlobalChange('debugCamera', checked)}
                />
              </div>
              <Separator />
              <div className="space-y-2">
                <Label htmlFor="bg-color">Background Color 1</Label>
                <Input
                  id="bg-color"
                  type="color"
                  value={config.global.backgroundColor}
                  onChange={(e) => handleGlobalChange('backgroundColor', e.target.value)}
                  className="w-full"
                />
              </div>
               <div className="space-y-2">
                <Label htmlFor="bg-color-2">Background Color 2</Label>
                <Input
                  id="bg-color-2"
                  type="color"
                  value={config.global.backgroundColor2}
                  onChange={(e) => handleGlobalChange('backgroundColor2', e.target.value)}
                  className="w-full"
                  disabled={!config.global.backgroundAnimated}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="bg-animated">Animate Background</Label>
                <Switch
                  id="bg-animated"
                  checked={config.global.backgroundAnimated}
                  onCheckedChange={(checked) => handleGlobalChange('backgroundAnimated', checked)}
                />
              </div>

              <Separator />

              <div className="space-y-4">
                <h4 className="text-sm font-medium">Grid Settings</h4>
                 <div className="flex items-center justify-between">
                  <Label htmlFor="grid-enabled">Enable Grid</Label>
                   <Switch
                    id="grid-enabled"
                    checked={config.global.grid.enabled}
                    onCheckedChange={(checked) => handleGridChange('enabled', checked)}
                  />
                </div>
                <div className={`space-y-4 transition-opacity ${!config.global.grid.enabled ? 'opacity-50 pointer-events-none' : ''}`}>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="grid-animated">Animate Color</Label>
                    <Switch
                      id="grid-animated"
                      checked={config.global.grid.animated}
                      onCheckedChange={(checked) => handleGridChange('animated', checked)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="grid-color-1">Color 1</Label>
                    <Input
                      id="grid-color-1"
                      type="color"
                      value={config.global.grid.color1}
                      onChange={(e) => handleGridChange('color1', e.target.value)}
                      className="w-full"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="grid-color-2">Color 2</Label>
                    <Input
                      id="grid-color-2"
                      type="color"
                      value={config.global.grid.color2}
                      onChange={(e) => handleGridChange('color2', e.target.value)}
                      className="w-full"
                      disabled={!config.global.grid.animated}
                    />
                  </div>
                </div>
              </div>
            </div>
          </SidebarGroup>

          <Accordion type="multiple" defaultValue={['level-1']} className="w-full">
            {config.levels.map(level => (
              <AccordionItem value={`level-${level.id}`} key={level.id} className="border-b-0">
                <LevelConfigControl level={level} onLevelChange={handleLevelChange} />
              </AccordionItem>
            ))}
          </Accordion>

        </SidebarContent>
      </ScrollArea>

      <SidebarFooter>
        <div className="flex flex-col gap-2">
          <Button onClick={onCapture} variant="outline">
            <Camera />
            Capture
          </Button>
          <Button onClick={handleFreeze}>
            <HardDriveDownload />
            Freeze World
          </Button>
        </div>
      </SidebarFooter>
    </>
  );
}

    