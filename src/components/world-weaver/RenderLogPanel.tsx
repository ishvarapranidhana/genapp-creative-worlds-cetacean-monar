
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ChevronDown, ListCollapse, Trash2 } from 'lucide-react';
import { useDebugStore } from '@/stores/useDebugStore';
import { Button } from '@/components/ui/button';

const getLogColor = (type: string) => {
    switch (type) {
        case 'MOUNT': return 'text-green-400';
        case 'RENDER': return 'text-blue-400';
        case 'UNMOUNT': return 'text-red-400';
        default: return 'text-gray-400';
    }
};

export const RenderLogPanel: React.FC = () => {
  const { logs, clearLogs } = useDebugStore();
  const [isOpen, setIsOpen] = useState(true);

  return (
    <div className="fixed bottom-4 left-[25rem] z-40">
      <Card className="w-96 bg-black/30 backdrop-blur-md border-white/20">
        <Collapsible open={isOpen} onOpenChange={setIsOpen}>
          <CollapsibleTrigger asChild>
            <CardHeader className="pb-2 cursor-pointer hover:bg-white/5">
              <div className="flex items-center justify-between">
                <CardTitle className="text-white flex items-center gap-2 text-sm">
                  <ListCollapse className="w-4 h-4" />
                  Render Log
                </CardTitle>
                <div className="flex items-center">
                    <Button variant="ghost" size="icon" className="h-6 w-6 text-white" onClick={(e) => { e.stopPropagation(); clearLogs(); }}>
                        <Trash2 className="w-4 h-4" />
                    </Button>
                    <ChevronDown className={`w-4 h-4 text-white transition-transform ${
                    isOpen ? 'rotate-180' : ''
                    }`} />
                </div>
              </div>
            </CardHeader>
          </CollapsibleTrigger>
          
          <CollapsibleContent>
            <CardContent className="pt-2">
              <ScrollArea className="h-64 w-full bg-black/30 rounded-md p-2">
                <div className="space-y-1">
                  {logs.map((log) => (
                    <div key={log.id} className="text-xs font-mono flex items-start">
                       <span className="text-gray-500 mr-2">{log.timestamp}</span>
                       <span className={`${getLogColor(log.type)} font-bold w-20 shrink-0`}>{log.type}</span>
                       <span className="text-yellow-300 mr-2">{log.component}</span>
                       <span className="text-gray-400 truncate">(id: {log.instanceId})</span>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </CollapsibleContent>
        </Collapsible>
      </Card>
    </div>
  );
};
