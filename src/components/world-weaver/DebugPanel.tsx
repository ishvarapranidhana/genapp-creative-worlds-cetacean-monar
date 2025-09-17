
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ChevronDown, Bug, Eye, EyeOff, Layers, AlertCircle, Clipboard, RefreshCw, Terminal } from 'lucide-react';
import { useWorldState } from '../../stores/useWorldState';
import { Button } from '../ui/button';
import { useToast } from '@/hooks/use-toast';

interface LogEntry {
    timestamp: string;
    message: string;
    context: any;
}

export const DebugPanel: React.FC = () => {
  const { configuration, updateLevelParameters, uiErrors } = useWorldState();
  const [isOpen, setIsOpen] = useState(false);
  const [serverLogs, setServerLogs] = useState<LogEntry[]>([]);
  const { toast } = useToast();

  const fetchLogs = async () => {
    try {
      const response = await fetch('/api/logs');
      if (response.ok) {
        const logs = await response.json();
        setServerLogs(logs);
      }
    } catch (error) {
      console.error("Failed to fetch server logs:", error);
    }
  };

  useEffect(() => {
    if (!isOpen) return;

    fetchLogs(); // Initial fetch
    const interval = setInterval(fetchLogs, 5000); // Poll every 5 seconds

    return () => clearInterval(interval);
  }, [isOpen]);

  const copyLogToClipboard = (logs: LogEntry[], logType: string) => {
    if (logs.length === 0) {
      toast({
        title: "Log is Empty",
        description: `There are no ${logType} logs to copy.`,
        variant: "destructive"
      });
      return;
    }
    const logText = logs.map((log, index) => 
        `[${logType} Log ${index + 1} at ${new Date(log.timestamp).toLocaleString()}]:\n` +
        `Message: ${log.message}\n` +
        `Context: ${JSON.stringify(log.context, null, 2)}`
    ).join('\n\n---\n\n');
    navigator.clipboard.writeText(logText).then(() => {
      toast({
        title: "Log Copied",
        description: `The ${logType} log has been copied to your clipboard.`,
      });
    });
  };

  if (!configuration) return null;

  const getTotalObjectsForLevel = (levelIndex: number) => {
    const level = configuration.extension.levels[levelIndex];
    if (!level) return 0;
    return level.clusters.reduce((acc, cluster) => {
      const countObjectsRecursive = (cluster: any): number => {
        if (!cluster) return 0;
        return (cluster.objects?.length || 0) + (cluster.clusters?.reduce((subAcc: number, subCluster: any) => 
          subAcc + countObjectsRecursive(subCluster), 0) || 0);
      };
      return acc + countObjectsRecursive(cluster);
    }, 0);
  };
  
  const totalErrors = serverLogs.length + uiErrors.length;

  return (
    <div className="fixed bottom-4 left-4 z-40">
      <Card className="w-96 bg-black/30 backdrop-blur-md border-white/20">
        <Collapsible open={isOpen} onOpenChange={setIsOpen}>
          <CollapsibleTrigger asChild>
            <CardHeader className="pb-2 cursor-pointer hover:bg-white/5">
              <div className="flex items-center justify-between">
                <CardTitle className="text-white flex items-center gap-2 text-sm">
                  <Bug className="w-4 h-4" />
                  Debug Panel
                  {totalErrors > 0 && (
                    <span className="flex items-center gap-1 text-red-400">
                      <AlertCircle className="w-4 h-4" />
                      {totalErrors}
                    </span>
                  )}
                </CardTitle>
                <ChevronDown className={`w-4 h-4 text-white transition-transform ${
                  isOpen ? 'rotate-180' : ''
                }`} />
              </div>
            </CardHeader>
          </CollapsibleTrigger>
          
          <CollapsibleContent>
            <CardContent className="space-y-4 pt-2">
               {/* Server-side Errors */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-red-400 text-sm font-medium flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" /> Server-Side Errors ({serverLogs.length})
                  </Label>
                  <div className="flex items-center">
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-gray-400 hover:text-white hover:bg-white/10" onClick={fetchLogs}>
                      <RefreshCw className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-gray-400 hover:text-white hover:bg-white/10" onClick={() => copyLogToClipboard(serverLogs, 'Server')}>
                      <Clipboard className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                <ScrollArea className="h-28 w-full bg-black/30 rounded-md p-2">
                  {serverLogs.length > 0 ? (
                    <div className="space-y-2">
                      {serverLogs.map((log, index) => (
                        <div key={log.timestamp}>
                          <pre className="text-xs text-red-300 whitespace-pre-wrap font-mono break-all">
                            {`[${index + 1} - ${new Date(log.timestamp).toLocaleTimeString()}] ${log.message}`}
                          </pre>
                          <details>
                            <summary className="text-xs text-gray-400 cursor-pointer">View Context</summary>
                            <pre className="text-xs text-gray-400 whitespace-pre-wrap font-mono break-all mt-1 p-2 bg-black/50 rounded">
                                {JSON.stringify(log.context, null, 2)}
                            </pre>
                          </details>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex items-center justify-center h-full text-xs text-gray-500">
                        No server errors logged.
                    </div>
                  )}
                </ScrollArea>
              </div>
              
              {/* Client-side Errors */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-amber-400 text-sm font-medium flex items-center gap-2">
                    <Terminal className="w-4 h-4" /> Client-Side Errors ({uiErrors.length})
                  </Label>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-gray-400 hover:text-white hover:bg-white/10" onClick={() => copyLogToClipboard(uiErrors, 'Client')}>
                      <Clipboard className="w-4 h-4" />
                  </Button>
                </div>
                <ScrollArea className="h-28 w-full bg-black/30 rounded-md p-2">
                  {uiErrors.length > 0 ? (
                    <div className="space-y-2">
                      {uiErrors.map((log, index) => (
                        <div key={log.timestamp}>
                          <pre className="text-xs text-amber-300 whitespace-pre-wrap font-mono break-all">
                            {`[${index + 1} - ${new Date(log.timestamp).toLocaleTimeString()}] ${log.message}`}
                          </pre>
                           <details>
                            <summary className="text-xs text-gray-400 cursor-pointer">View Context</summary>
                            <pre className="text-xs text-gray-400 whitespace-pre-wrap font-mono break-all mt-1 p-2 bg-black/50 rounded">
                                {JSON.stringify(log.context, null, 2)}
                            </pre>
                          </details>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex items-center justify-center h-full text-xs text-gray-500">
                        No client-side errors logged.
                    </div>
                  )}
                </ScrollArea>
              </div>

              {/* World Stats */}
              <div className="space-y-2">
                <Label className="text-white text-sm font-medium">World Statistics</Label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-white/10 p-2 rounded">
                    <div className="text-white font-medium">
                      {configuration.extension.levels.reduce((acc, level) => acc + (level.clusters?.length || 0), 0)}
                    </div>
                    <div className="text-gray-400">Total Clusters</div>
                  </div>
                  <div className="bg-white/10 p-2 rounded">
                    <div className="text-white font-medium">
                      {configuration.extension.levels.reduce((acc, _, index) => acc + getTotalObjectsForLevel(index), 0)}
                    </div>
                    <div className="text-gray-400">Total Objects</div>
                  </div>
                </div>
              </div>

              {/* Layer Visibility Controls */}
              <div className="space-y-2">
                <Label className="text-white text-sm font-medium">Layer Visibility</Label>
                <div className="space-y-2">
                  {configuration.extension.levels.map((level, index) => (
                    <div key={level.uuid} className="flex items-center justify-between p-2 bg-white/5 rounded">
                      <div className="flex items-center gap-2">
                        <Layers className="w-3 h-3 text-gray-400" />
                        <span className="text-white text-sm">Level {index + 1}</span>
                        <span className="text-gray-400 text-xs">
                          ({getTotalObjectsForLevel(index)} objects)
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={level.levelParameters.enabled}
                          onCheckedChange={(enabled) => {
                            updateLevelParameters(index, { enabled });
                          }}
                        />
                        {level.levelParameters.enabled ? (
                          <Eye className="w-3 h-3 text-green-400" />
                        ) : (
                          <EyeOff className="w-3 h-3 text-gray-400" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </CollapsibleContent>
        </Collapsible>
      </Card>
    </div>
  );
};
