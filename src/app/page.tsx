
"use client";

import { useState, useEffect } from "react";
import { WorldConfig, DEFAULT_WORLD_CONFIG } from "@/lib/world-config";
import ConfigPanel from "@/components/world-weaver/ConfigPanel";
import ThreeCanvas from "@/components/world-weaver/ThreeCanvas";
import {
  SidebarProvider,
  Sidebar,
  SidebarInset,
  SidebarTrigger,
  SidebarRail,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { PanelRight } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";

function generateInitialConfig(): WorldConfig {
  const randomColors = Array.from({ length: 5 }, () => {
    const hue = Math.random() * 360;
    const saturation = 70 + Math.random() * 30;
    const lightness = 50 + Math.random() * 10;
    return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
  });

  const randomizedLevels = DEFAULT_WORLD_CONFIG.levels.map((level, i) => ({
    ...level,
    verticalScatter: Math.random() * 4,
    objectSeparation: 0.2 + Math.random() * 0.8,
    objectConfig: {
      ...level.objectConfig,
      color: randomColors[i],
    },
  }));

  return {
    ...DEFAULT_WORLD_CONFIG,
    levels: randomizedLevels,
  };
}


export default function Home() {
  const [config, setConfig] = useState<WorldConfig>(DEFAULT_WORLD_CONFIG);
  const isMobile = useIsMobile();

  useEffect(() => {
    setConfig(generateInitialConfig());
  }, []);

  return (
    <SidebarProvider defaultOpen={!isMobile}>
      <div className="relative flex min-h-screen w-full bg-background">
        <Sidebar side="right" collapsible="icon" className="border-l bg-card/95 backdrop-blur-lg">
          <ConfigPanel config={config} onConfigChange={setConfig} />
          {!isMobile && <SidebarRail />}
        </Sidebar>

        <div className="flex flex-col flex-1 min-w-0">
          <SidebarInset className="flex-1">
            <div className="absolute top-4 right-4 z-20">
              <SidebarTrigger variant="outline" size="icon" className="shadow-md">
                <PanelRight />
              </SidebarTrigger>
            </div>
            <ThreeCanvas config={config} />
          </SidebarInset>
        </div>
      </div>
    </SidebarProvider>
  );
}
