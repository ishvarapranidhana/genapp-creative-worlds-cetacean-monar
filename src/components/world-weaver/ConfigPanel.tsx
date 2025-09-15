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
import { WandSparkles, HardDriveDownload } from "lucide-react";
import LevelConfigControl from "./LevelConfigControl";
import { ScrollArea } from "../ui/scroll-area";

interface ConfigPanelProps {
  config: WorldConfig;
  onConfigChange: (config: WorldConfig) => void;
}

export default function ConfigPanel({ config, onConfigChange }: ConfigPanelProps) {
  const { toast } = useToast();

  const handleGlobalChange = <K extends keyof WorldConfig['global']>(key: K, value: WorldConfig['global'][K]) => {
    onConfigChange({ ...config, global: { ...config.global, [key]: value } });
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
                <Label htmlFor="bg-color">Background Color</Label>
                <Input
                  id="bg-color"
                  type="color"
                  value={config.global.backgroundColor}
                  onChange={(e) => handleGlobalChange('backgroundColor', e.target.value)}
                  className="w-full"
                />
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
        <Button onClick={handleFreeze}>
          <HardDriveDownload />
          Freeze World
        </Button>
      </SidebarFooter>
    </>
  );
}
