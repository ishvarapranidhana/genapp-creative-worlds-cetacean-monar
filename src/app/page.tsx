"use client";

import { useState } from "react";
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

export default function Home() {
  const [config, setConfig] = useState<WorldConfig>(DEFAULT_WORLD_CONFIG);
  const isMobile = useIsMobile();

  return (
    <SidebarProvider defaultOpen={!isMobile}>
      <div className="relative min-h-screen w-full bg-background">
        <Sidebar side="right" collapsible="icon" className="border-l bg-card/95 backdrop-blur-lg">
          <ConfigPanel config={config} onConfigChange={setConfig} />
          {!isMobile && <SidebarRail />}
        </Sidebar>

        <SidebarInset>
          <div className="absolute top-4 right-4 z-20">
            <SidebarTrigger asChild>
              <Button variant="outline" size="icon" className="shadow-md">
                <PanelRight />
                <span className="sr-only">Toggle Panel</span>
              </Button>
            </SidebarTrigger>
          </div>
          <ThreeCanvas config={config} />
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
