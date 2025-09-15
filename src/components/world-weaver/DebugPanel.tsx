import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown, Bug, Eye, EyeOff, Layers } from 'lucide-react';
import { useWorldState } from '../../stores/useWorldState';

export const DebugPanel: React.FC = () => {
  const { configuration, updateLevelParameters, regenerateWithCircularClusters } = useWorldState();
  const [isOpen, setIsOpen] = useState(false);

  if (!configuration) return null;

  const getTotalObjectsForLevel = (levelIndex: number) => {
    const level = configuration.extension.levels[levelIndex];
    return level.clusters.reduce((acc, cluster) => {
      const countObjectsRecursive = (cluster: any): number => {
        return cluster.objects.length + cluster.clusters.reduce((subAcc: number, subCluster: any) => 
          subAcc + countObjectsRecursive(subCluster), 0);
      };
      return acc + countObjectsRecursive(cluster);
    }, 0);
  };

  return (
    <div className="fixed bottom-4 left-4 z-40">
      <Card className="w-80 bg-black/30 backdrop-blur-md border-white/20">
        <Collapsible open={isOpen} onOpenChange={setIsOpen}>
          <CollapsibleTrigger asChild>
            <CardHeader className="pb-2 cursor-pointer hover:bg-white/5">
              <div className="flex items-center justify-between">
                <CardTitle className="text-white flex items-center gap-2 text-sm">
                  <Bug className="w-4 h-4" />
                  Debug Panel
                </CardTitle>
                <ChevronDown className={`w-4 h-4 text-white transition-transform ${
                  isOpen ? 'rotate-180' : ''
                }`} />
              </div>
            </CardHeader>
          </CollapsibleTrigger>
          
          <CollapsibleContent>
            <CardContent className="space-y-4">
              {/* World Stats */}
              <div className="space-y-2">
                <Label className="text-white text-sm font-medium">World Statistics</Label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-white/10 p-2 rounded">
                    <div className="text-white font-medium">
                      {configuration.extension.levels.reduce((acc, level) => acc + level.clusters.length, 0)}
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
                            // Trigger circular regeneration when level visibility changes
                            setTimeout(() => regenerateWithCircularClusters(), 100);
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

              {/* Object Log */}
              <div className="space-y-2">
                <Label className="text-white text-sm font-medium">Object Log</Label>
                <div className="max-h-40 overflow-y-auto space-y-1">
                  {configuration.extension.levels.map((level, levelIndex) => 
                    level.levelParameters.enabled && level.clusters.map((cluster) => {
                      const renderClusterObjects = (cluster: any, depth: number = 0) => (
                        <div key={cluster.uuid} style={{ marginLeft: `${depth * 12}px` }}>
                          <div className="text-xs text-gray-400 py-1">
                            Cluster L{levelIndex} ({cluster.objects.length} objects)
                          </div>
                          {cluster.objects.slice(0, 3).map((obj: any) => (
                            <div key={obj.uuid} className="text-xs text-gray-300 pl-2">
                              {obj.type} - {obj.uuid.slice(0, 8)}...
                            </div>
                          ))}
                          {cluster.objects.length > 3 && (
                            <div className="text-xs text-gray-500 pl-2">
                              +{cluster.objects.length - 3} more...
                            </div>
                          )}
                          {cluster.clusters.map((subCluster: any) => 
                            renderClusterObjects(subCluster, depth + 1)
                          )}
                        </div>
                      );
                      return renderClusterObjects(cluster);
                    })
                  )}
                </div>
              </div>

              {/* Performance Info */}
              <div className="space-y-2">
                <Label className="text-white text-sm font-medium">Performance</Label>
                <div className="text-xs text-gray-400 space-y-1">
                  <div>Status: {configuration.frozen ? 'Frozen' : 'Active'}</div>
                  <div>Last Updated: {new Date(configuration.timestamp).toLocaleTimeString()}</div>
                </div>
              </div>
            </CardContent>
          </CollapsibleContent>
        </Collapsible>
      </Card>
    </div>
  );
};
