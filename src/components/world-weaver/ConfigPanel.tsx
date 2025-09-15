import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown, Settings, Snowflake, Shuffle, Camera, Download } from 'lucide-react';
import { useWorldState } from '../../stores/useWorldState';
import { clusterGenerator } from '../../lib/cluster-generator';

export const ConfigPanel: React.FC = () => {
  const {
    configuration,
    isConfigPanelOpen,
    selectedLevel,
    selectedCluster,
    isGenerating,
    clusterSeparation,
    animationSpeed,
    updateGeneralParameters,
    updateLevelParameters,
    updateClusterParameters,
    toggleConfigPanel,
    setSelectedLevel,
    freezeWorld,
    generateNewWorld,
    setIsGenerating,
    setConfiguration,
    setClusterSeparation,
    setAnimationSpeed,
    regenerateWithCircularClusters
  } = useWorldState();

  if (!configuration) return null;

  const handleGenerateCluster = async () => {
    setIsGenerating(true);
    
    try {
      // Generate new clusters for the selected level
      const levelParams = configuration.extension.levels[selectedLevel]?.levelParameters;
      if (levelParams && levelParams.enabled) {
        const defaultClusterParams = {
          minProximityBetweenInkexObjects: 2,
          maxProximityBetweenInkexObjects: 5,
          minProximityBetweenClusters: 8,
          maxProximityBetweenClusters: 15,
          isRotationHomogeneous: false,
          minObjectsPerCluster: 3,
          maxObjectsPerCluster: 8,
          minObjectsPerSubCluster: 1,
          maxObjectsPerSubCluster: 3
        };
        
        const newClusters = clusterGenerator.generateClustersForLevel(
          defaultClusterParams, 
          3, 
          selectedLevel,
          clusterSeparation // Use global cluster separation
        );
        
        // Update the configuration with new clusters
        const updatedLevels = [...configuration.extension.levels];
        updatedLevels[selectedLevel] = {
          ...updatedLevels[selectedLevel],
          clusters: newClusters
        };
        
        setConfiguration({
          ...configuration,
          extension: {
            ...configuration.extension,
            levels: updatedLevels
          }
        });

        // Generate LLM images for objects that need them
        await generateLLMImages(newClusters);
      }
    } catch (error) {
      console.error('Error generating clusters:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const generateLLMImages = async (clusters: any[]) => {
    // This would trigger LLM image generation for LLMBasedImage objects
    // Implementation will be handled by the backend
    console.log('Generating LLM images for clusters:', clusters);
  };

  const handleFreezeWorld = async () => {
    freezeWorld();
    
    // Save to backend
    try {
      const response = await fetch('/api/world/save', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(configuration)
      });
      
      if (!response.ok) {
        throw new Error('Failed to save world configuration');
      }
      
      console.log('World configuration saved successfully');
    } catch (error) {
      console.error('Error saving world:', error);
    }
  };

  function handleCapture() {
    // Canvas capture functionality  
    const canvas = document.querySelector('canvas');
    if (canvas) {
      const link = document.createElement('a');
      link.download = `world-capture-${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png', 1.0);
      link.click();
      console.log('Canvas captured successfully');
    } else {
      console.error('Canvas not found for capture');
    }
  }

  function handleExportWorld() {
    // World configuration export
    const exportData = {
      configuration,
      clusterSeparation,
      animationSpeed,
      exportedAt: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: 'application/json'
    });
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `world-export-${Date.now()}.json`;
    link.click();
    
    URL.revokeObjectURL(link.href);
    console.log('World configuration exported successfully');
  }

  // Debug: Verify functions exist at render time
  console.log('ConfigPanel render - handleCapture type:', typeof handleCapture);
  console.log('ConfigPanel render - handleExportWorld type:', typeof handleExportWorld);

  return (
    <div className={`fixed top-4 right-4 z-50 transition-all duration-300 ${
      isConfigPanelOpen ? 'translate-x-0' : 'translate-x-full'
    }`}>
      <Card className="w-96 max-h-[90vh] overflow-y-auto bg-black/20 backdrop-blur-sm border-white/20">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-white flex items-center gap-2">
              <Settings className="w-5 h-5" />
              World Builder
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleConfigPanel}
              className="text-white hover:bg-white/10"
            >
              <ChevronDown className={`w-4 h-4 transition-transform ${
                isConfigPanelOpen ? 'rotate-180' : ''
              }`} />
            </Button>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2">
            <Button 
              onClick={handleFreezeWorld}
              className="bg-blue-600 hover:bg-blue-700 text-sm"
              disabled={configuration.frozen}
            >
              <Snowflake className="w-4 h-4 mr-1" />
              {configuration.frozen ? 'Frozen' : 'Freeze'}
            </Button>
            <Button 
              onClick={generateNewWorld}
              variant="outline"
              className="text-sm border-white/20 text-white hover:bg-white/10"
            >
              <Shuffle className="w-4 h-4 mr-1" />
              New World
            </Button>
            <Button 
              onClick={handleCapture}
              variant="outline"
              className="text-sm border-white/20 text-white hover:bg-white/10"
            >
              <Camera className="w-4 h-4 mr-1" />
              Capture
            </Button>
            <Button 
              onClick={handleExportWorld}
              variant="outline"
              className="text-sm border-white/20 text-white hover:bg-white/10"
            >
              <Download className="w-4 h-4 mr-1" />
              Export
            </Button>
          </div>

          {/* General Parameters */}
          <Collapsible defaultOpen>
            <CollapsibleTrigger className="flex items-center justify-between w-full p-2 bg-white/10 rounded text-white">
              <span>General Parameters</span>
              <ChevronDown className="w-4 h-4" />
            </CollapsibleTrigger>
            <CollapsibleContent className="p-2 space-y-3">
              <div>
                <Label className="text-white">World Scale (%)</Label>
                <Slider
                  value={[configuration.extension.generalParameters.pagePaddingPercent]}
                  onValueChange={([value]) => updateGeneralParameters({ pagePaddingPercent: value })}
                  min={0}
                  max={50}
                  step={1}
                  className="mt-2"
                />
                <span className="text-sm text-gray-300">
                  {configuration.extension.generalParameters.pagePaddingPercent}% scale
                </span>
              </div>
              
              <div>
                <Label className="text-white">Cluster Separation</Label>
                <Slider
                  value={[clusterSeparation]}
                  onValueChange={([value]) => {
                    setClusterSeparation(value);
                    // Trigger circular regeneration when separation changes
                    setTimeout(() => regenerateWithCircularClusters(), 100);
                  }}
                  min={5}
                  max={50}
                  step={1}
                  className="mt-2"
                />
                <span className="text-sm text-gray-300">
                  {clusterSeparation} units - Distance between cluster centers
                </span>
              </div>
              
              <div>
                <Label className="text-white">Animation Speed</Label>
                <Slider
                  value={[animationSpeed]}
                  onValueChange={([value]) => setAnimationSpeed(value)}
                  min={0.1}
                  max={3}
                  step={0.1}
                  className="mt-2"
                />
                <span className="text-sm text-gray-300">
                  {animationSpeed.toFixed(1)}x - Liquid plastic animation speed
                </span>
              </div>
            </CollapsibleContent>
          </Collapsible>

          {/* Level Configuration */}
          <Tabs value={selectedLevel.toString()} onValueChange={(value) => setSelectedLevel(parseInt(value))}>
            <TabsList className="grid w-full grid-cols-5 bg-white/10">
              {configuration.extension.levels.map((_, index) => (
                <TabsTrigger 
                  key={index} 
                  value={index.toString()}
                  className="text-xs"
                >
                  L{index + 1}
                </TabsTrigger>
              ))}
            </TabsList>
            
            {configuration.extension.levels.map((level, index) => (
              <TabsContent key={index} value={index.toString()} className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-white">Level {index + 1} Enabled</Label>
                  <Switch
                    checked={level.levelParameters.enabled}
                    onCheckedChange={(enabled) => {
                      updateLevelParameters(index, { enabled });
                      // Trigger circular regeneration when level visibility changes
                      setTimeout(() => regenerateWithCircularClusters(), 100);
                    }}
                  />
                </div>
                
                {level.levelParameters.enabled && (
                  <>
                    <div>
                      <Label className="text-white">LLM Prompt</Label>
                      <Textarea
                        value={level.levelParameters.llmPrompt}
                        onChange={(e) => 
                          updateLevelParameters(index, { llmPrompt: e.target.value })
                        }
                        className="mt-2 bg-white/10 border-white/20 text-white"
                        placeholder="Describe the visual style for this level..."
                      />
                    </div>
                    
                    <div>
                      <Label className="text-white">API Request Keywords</Label>
                      <Input
                        value={level.levelParameters.apiRequestKeywords}
                        onChange={(e) => 
                          updateLevelParameters(index, { apiRequestKeywords: e.target.value })
                        }
                        className="mt-2 bg-white/10 border-white/20 text-white"
                        placeholder="keywords, for, api, requests"
                      />
                    </div>
                    
                    <Button 
                      onClick={handleGenerateCluster}
                      disabled={isGenerating}
                      className="w-full bg-green-600 hover:bg-green-700"
                    >
                      {isGenerating ? 'Generating...' : 'Generate Clusters'}
                    </Button>
                    
                    <div className="text-sm text-gray-300">
                      Clusters: {level.clusters.length}
                    </div>
                  </>
                )}
              </TabsContent>
            ))}
          </Tabs>

          {/* Cluster Parameters */}
          {selectedCluster && (
            <Collapsible>
              <CollapsibleTrigger className="flex items-center justify-between w-full p-2 bg-white/10 rounded text-white">
                <span>Selected Cluster</span>
                <ChevronDown className="w-4 h-4" />
              </CollapsibleTrigger>
              <CollapsibleContent className="p-2 space-y-3">
                <div className="text-sm text-gray-300">
                  Cluster ID: {selectedCluster.slice(0, 8)}...
                </div>
                {/* Add cluster-specific parameter controls here */}
              </CollapsibleContent>
            </Collapsible>
          )}
          
          {/* API Key Configuration */}
          <Collapsible>
            <CollapsibleTrigger className="flex items-center justify-between w-full p-2 bg-white/10 rounded text-white">
              <span>API Configuration</span>
              <ChevronDown className="w-4 h-4" />
            </CollapsibleTrigger>
            <CollapsibleContent className="p-2 space-y-3">
              <div>
                <Label className="text-white">OpenAI API Key</Label>
                <Input
                  type="password"
                  placeholder="sk-..."
                  className="mt-2 bg-white/10 border-white/20 text-white"
                />
                <div className="text-xs text-gray-400 mt-1">
                  Used for LLM-based image generation
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>
        </CardContent>
      </Card>
    </div>
  );
};
