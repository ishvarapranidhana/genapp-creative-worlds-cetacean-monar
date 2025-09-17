
import React from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ChevronLeft,
  Settings,
  Snowflake,
  Shuffle,
  Camera,
  Download,
  Sparkles,
  Layers,
  Palette,
  Diamond,
  Building,
  Atom,
  AlertTriangle,
  Car,
} from 'lucide-react';
import { useWorldState } from '../../stores/useWorldState';
import { clusterGenerator } from '../../lib/cluster-generator';
import { ShapeType, SurfaceType, RotationMode } from '../../lib/world-types';

export const ConfigPanel: React.FC = () => {
  const {
    configuration,
    isConfigPanelOpen,
    isGenerating,
    clusterSeparation,
    animationSpeed,
    worldMode,
    updateGeneralParameters,
    updateLevelParameters,
    updateClusterParameters,
    toggleConfigPanel,
    freezeWorld,
    generateNewWorld,
    setIsGenerating,
    setConfiguration,
    setClusterSeparation,
    setAnimationSpeed,
    regenerateWithCircularClusters,
    updateCenterpiece,
    toggleCenterpiece,
    setWorldMode,
    startManualCarControl,
  } = useWorldState();
  
  const selectedObject = useWorldState(state => state.selectedObject);
  const selectedLevel = useWorldState(state => state.selectedLevel);
  
  const [errorModalOpen, setErrorModalOpen] = React.useState(false);

  if (!configuration) return null;

  const centerpiece = configuration.extension.centerpiece;
  const isCarSelected = selectedObject?.startsWith('car-');

  const handleGenerateClustersForLevel = async (levelIndex: number) => {
    setIsGenerating(true);

    try {
      const level = configuration.extension.levels[levelIndex];
      if (level && level.levelParameters.enabled) {
        const clusterParams =
          level.clusters[0]?.clusterParameters || {
            minProximityBetweenInkexObjects: 2,
            maxProximityBetweenInkexObjects: 5,
            minProximityBetweenClusters: 8,
            maxProximityBetweenClusters: 15,
            rotationMode: 'object',
            minObjectsPerCluster: 3,
            maxObjectsPerCluster: 8,
            minObjectsPerSubCluster: 1,
            maxObjectsPerSubCluster: 3,
          };
        
        const levelParams = level.levelParameters;

        const newClusters = clusterGenerator.generateClustersForLevel(
          clusterParams,
          levelParams,
          3, // Number of clusters
          clusterSeparation
        );

        const updatedLevels = [...configuration.extension.levels];
        updatedLevels[levelIndex] = {
          ...updatedLevels[levelIndex],
          clusters: newClusters,
        };

        setConfiguration({
          ...configuration,
          extension: {
            ...configuration.extension,
            levels: updatedLevels,
          },
        });
      }
    } catch (error) {
      console.error('Error generating clusters:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCapture = () => {
    const canvas = document.querySelector('canvas');
    if (canvas) {
      const link = document.createElement('a');
      link.download = `world-weaver-capture-${Date.now()}.png`;
      link.href = canvas.toDataURL('image/png', 1.0);
      link.click();
    }
  };

  const handleExportWorld = () => {
    const exportData = {
      configuration,
      clusterSeparation,
      animationSpeed,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], {
      type: 'application/json',
    });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `world-weaver-export-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  };
  
  const handleShapeChange = (levelIndex: number, newShape: ShapeType) => {
    if (worldMode === 'builder' && newShape !== 'box') {
      setErrorModalOpen(true);
    } else {
      updateLevelParameters(levelIndex, { shapeType: newShape });
    }
  };


  return (
    <>
    <div
      className={`fixed top-4 left-4 z-50 transition-all duration-300 ${
        isConfigPanelOpen ? 'translate-x-0' : '-translate-x-full w-96'
      }`}
    >
      <Card className="max-h-[90vh] overflow-y-auto bg-black/20 backdrop-blur-sm border-white/20 text-white">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              World Weaver
            </CardTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleConfigPanel}
              className="text-white hover:bg-white/10"
            >
              <ChevronLeft
                className={`w-4 h-4 transition-transform ${
                  isConfigPanelOpen ? '' : 'rotate-180'
                }`}
              />
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
           {isCarSelected && (
            <div className="p-2 border border-cyan-400 rounded-lg bg-cyan-900/50">
              <h3 className="font-semibold text-cyan-300 mb-2">Car Selected</h3>
              <Button 
                className="w-full bg-cyan-500 hover:bg-cyan-600 text-black"
                onClick={() => selectedObject && startManualCarControl(selectedObject)}
              >
                <Car className="w-4 h-4 mr-2" />
                Drive Car
              </Button>
            </div>
           )}

          {/* World Mode Toggle */}
          <div className="space-y-2">
             <Label>World Mode</Label>
             <Tabs defaultValue={worldMode} onValueChange={(value) => setWorldMode(value as 'abstract' | 'builder')} className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="abstract" className="flex gap-2"><Atom className="w-4 h-4"/>Abstract</TabsTrigger>
                    <TabsTrigger value="builder" className="flex gap-2"><Building className="w-4 h-4"/>Builder</TabsTrigger>
                </TabsList>
             </Tabs>
          </div>
          
          {/* Main Actions */}
          <div className="grid grid-cols-2 gap-2">
            <Button
              onClick={freezeWorld}
              disabled={configuration.frozen}
              className="bg-blue-500 hover:bg-blue-600 text-black text-sm font-semibold"
            >
              <Snowflake className="w-4 h-4 mr-1" />
              {configuration.frozen ? 'Frozen' : 'Freeze'}
            </Button>
            <Button
              onClick={generateNewWorld}
              variant="outline"
              className="text-sm bg-gray-200 text-black hover:bg-gray-300 border-gray-300 font-semibold"
            >
              <Shuffle className="w-4 h-4 mr-1" />
              New World
            </Button>
            <Button
              onClick={handleCapture}
              variant="outline"
              className="text-sm bg-gray-200 text-black hover:bg-gray-300 border-gray-300 font-semibold"
            >
              <Camera className="w-4 h-4 mr-1" />
              Capture
            </Button>
            <Button
              onClick={handleExportWorld}
              variant="outline"
              className="text-sm bg-gray-200 text-black hover:bg-gray-300 border-gray-300 font-semibold"
            >
              <Download className="w-4 h-4 mr-1" />
              Export
            </Button>
          </div>

          <Accordion type="single" collapsible defaultValue="scene">
            {/* Scene Parameters */}
            <AccordionItem value="scene">
              <AccordionTrigger>
                <Palette className="w-4 h-4 mr-2" /> Scene
              </AccordionTrigger>
              <AccordionContent className="space-y-6 px-1 pt-4">
                <div>
                  <Label>Background Color</Label>
                  <Input 
                    type="color"
                    value={configuration.extension.generalParameters.backgroundColor}
                    onChange={(e) => updateGeneralParameters({ backgroundColor: e.target.value })}
                    className="mt-2 w-full h-10 p-1"
                  />
                </div>
                <div>
                  <Label>World Scale (%)</Label>
                  <Slider
                    value={[
                      configuration.extension.generalParameters
                        .pagePaddingPercent,
                    ]}
                    onValueChange={([value]) =>
                      updateGeneralParameters({ pagePaddingPercent: value })
                    }
                    min={0}
                    max={50}
                    step={1}
                    className="mt-2 large-slider"
                  />
                  <span className="text-xs text-gray-400">
                    Controls overall padding from viewport edge.
                  </span>
                </div>
                <div>
                  <Label>Cluster Separation</Label>
                  <Slider
                    value={[clusterSeparation]}
                    onValueChange={([value]) => {
                      setClusterSeparation(value);
                      setTimeout(() => regenerateWithCircularClusters(), 100);
                    }}
                    min={5}
                    max={50}
                    step={1}
                    className="mt-2 large-slider"
                  />
                  <span className="text-xs text-gray-400">
                    Distance between cluster centers.
                  </span>
                </div>
                <div>
                  <Label>Animation Speed</Label>
                  <Slider
                    value={[animationSpeed]}
                    onValueChange={([value]) => setAnimationSpeed(value)}
                    min={0.1}
                    max={3}
                    step={0.1}
                    className="mt-2 large-slider"
                  />
                  <span className="text-xs text-gray-400">
                    Speed of the liquid plastic material effect.
                  </span>
                </div>
              </AccordionContent>
            </AccordionItem>

            {/* Centerpiece */}
            {centerpiece && (
              <AccordionItem value="centerpiece">
                <AccordionTrigger>
                  <Diamond className="w-4 h-4 mr-2" /> Centerpiece
                </AccordionTrigger>
                <AccordionContent className="space-y-4 px-1 pt-4">
                   <div className="flex items-center justify-between">
                      <Label htmlFor="centerpiece-switch">Enable GLB Model</Label>
                      <Switch
                        id="centerpiece-switch"
                        checked={centerpiece.enabled}
                        onCheckedChange={toggleCenterpiece}
                      />
                   </div>
                   {centerpiece.enabled && (
                     <div className="space-y-4">
                        <div>
                            <Label>GLB Model URL</Label>
                            <Input
                                value={centerpiece.url || ''}
                                onChange={(e) => updateCenterpiece({ url: e.target.value })}
                                className="mt-1 bg-white/10 border-white/20 text-white text-xs"
                                placeholder="https://..."
                            />
                        </div>
                        <div>
                            <Label>Scale ({centerpiece.scale[0].toFixed(2)})</Label>
                            <Slider
                                value={[centerpiece.scale[0]]}
                                onValueChange={([value]) => updateCenterpiece({ scale: [value, value, value] })}
                                min={0.1}
                                max={10}
                                step={0.1}
                                className="mt-2 large-slider"
                            />
                        </div>
                        <div>
                            <Label>Position X ({centerpiece.position[0].toFixed(2)})</Label>
                            <Slider
                                value={[centerpiece.position[0]]}
                                onValueChange={([value]) => updateCenterpiece({ position: [value, centerpiece.position[1], centerpiece.position[2]] })}
                                min={-20}
                                max={20}
                                step={0.5}
                                className="mt-2"
                            />
                        </div>
                        <div>
                            <Label>Position Y ({centerpiece.position[1].toFixed(2)})</Label>
                            <Slider
                                value={[centerpiece.position[1]]}
                                onValueChange={([value]) => updateCenterpiece({ position: [centerpiece.position[0], value, centerpiece.position[2]] })}
                                min={-20}
                                max={20}
                                step={0.5}
                                className="mt-2"
                            />
                        </div>
                        <div>
                            <Label>Position Z ({centerpiece.position[2].toFixed(2)})</Label>
                            <Slider
                                value={[centerpiece.position[2]]}
                                onValueChange={([value]) => updateCenterpiece({ position: [centerpiece.position[0], centerpiece.position[1], value] })}
                                min={-20}
                                max={20}
                                step={0.5}
                                className="mt-2"
                            />
                        </div>
                    </div>
                   )}
                </AccordionContent>
              </AccordionItem>
            )}


            {/* Layer Parameters */}
            <AccordionItem value="layers">
              <AccordionTrigger>
                <Layers className="w-4 h-4 mr-2" /> Layers
              </AccordionTrigger>
              <AccordionContent>
                <Accordion
                  type="multiple"
                  className="space-y-2"
                  defaultValue={[`level-${selectedLevel}`]}
                >
                  {configuration.extension.levels.map((level, index) => {
                    const clusterParams = level.clusters[0]?.clusterParameters;
                    return (
                      <AccordionItem
                        key={level.uuid}
                        value={`level-${index}`}
                        className="border-b-0"
                      >
                        <div className="flex items-center justify-between p-2 bg-white/5 rounded-t-md">
                          <Label
                            htmlFor={`level-switch-${index}`}
                            className="flex items-center gap-2 cursor-pointer"
                          >
                            <span
                              className={`font-semibold ${
                                level.levelParameters.enabled
                                  ? 'text-white'
                                  : 'text-gray-400'
                              }`}
                            >
                              Level {index + 1}
                            </span>
                          </Label>
                          <div className="flex items-center gap-3">
                            <AccordionTrigger className="p-0 [&[data-state=open]>svg]:rotate-180" />
                            <Switch
                              id={`level-switch-${index}`}
                              checked={level.levelParameters.enabled}
                              onCheckedChange={(enabled) => {
                                updateLevelParameters(index, { enabled });
                              }}
                            />
                          </div>
                        </div>
                        <AccordionContent className="p-4 bg-black/20 rounded-b-md space-y-6">
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <Label>Object Shape</Label>
                              <Select
                                value={level.levelParameters.shapeType}
                                onValueChange={(value: ShapeType) =>
                                  handleShapeChange(index, value)
                                }
                              >
                                <SelectTrigger className="mt-1 bg-white/10 border-white/20 text-white">
                                  <SelectValue placeholder="Select a shape" />
                                </SelectTrigger>
                                <SelectContent className="bg-gray-800 text-white border-gray-700">
                                  <SelectItem value="sphere">Sphere</SelectItem>
                                  <SelectItem value="box">Box</SelectItem>
                                  <SelectItem value="cylinder">Cylinder</SelectItem>
                                  <SelectItem value="icosahedron">Icosahedron</SelectItem>
                                  <SelectItem value="torus">Torus</SelectItem>
                                  <SelectItem value="square">Square</SelectItem>
                                  <SelectItem value="circle">Circle</SelectItem>
                                  <SelectItem value="triangle">Triangle</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                             <div>
                              <Label>Surface Type</Label>
                              <Select
                                value={level.levelParameters.surfaceType}
                                onValueChange={(value: SurfaceType) =>
                                  updateLevelParameters(index, { surfaceType: value })
                                }
                              >
                                <SelectTrigger className="mt-1 bg-white/10 border-white/20 text-white">
                                  <SelectValue placeholder="Select a surface" />
                                </SelectTrigger>
                                <SelectContent className="bg-gray-800 text-white border-gray-700">
                                  <SelectItem value="liquidPlastic">Liquid Plastic</SelectItem>
                                  <SelectItem value="mirror">Mirror</SelectItem>
                                  <SelectItem value="wireframe">Wireframe</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                           <div>
                            <Label>Vertical Scatter</Label>
                            <Slider
                              value={[level.levelParameters.verticalScatter]}
                              onValueChange={([value]) =>
                                updateLevelParameters(index, { verticalScatter: value })
                              }
                              min={0}
                              max={20}
                              step={0.5}
                              className="mt-2 large-slider"
                            />
                          </div>
                          <div>
                            <div>Object Scale: {level.levelParameters.minObjectScale.toFixed(2)} - {level.levelParameters.maxObjectScale.toFixed(2)}</div>
                            <Slider
                              value={[
                                level.levelParameters.minObjectScale,
                                level.levelParameters.maxObjectScale,
                              ]}
                              onValueChange={([min, max]) =>
                                updateLevelParameters(index, {
                                    minObjectScale: min,
                                    maxObjectScale: max,
                                })
                              }
                              min={0.1}
                              max={5}
                              step={0.1}
                              className="mt-2 large-slider"
                            />
                          </div>
                          <div>
                            <Label>LLM Prompt</Label>
                            <Textarea
                              value={level.levelParameters.llmPrompt}
                              onChange={(e) =>
                                updateLevelParameters(index, {
                                  llmPrompt: e.target.value,
                                })
                              }
                              className="mt-1 bg-white/10 border-white/20 text-white text-xs"
                              placeholder="Describe the visual style for this level..."
                            />
                          </div>
                          {clusterParams && worldMode === 'abstract' && (
                            <div className="space-y-6 pt-2">
                              <Label className="flex items-center gap-2">
                                <Sparkles className="w-4 h-4 text-amber-400" />
                                Randomness & Clustering
                              </Label>
                              <div className="grid grid-cols-1 gap-y-6 text-xs">
                                <div>
                                    <div>Objects/Cluster: {clusterParams.minObjectsPerCluster} - {clusterParams.maxObjectsPerCluster}</div>
                                    <Slider
                                      value={[
                                        clusterParams.minObjectsPerCluster,
                                        clusterParams.maxObjectsPerCluster,
                                      ]}
                                      onValueChange={([min, max]) =>
                                        updateClusterParameters(
                                          index,
                                          level.clusters[0].uuid,
                                          {
                                            minObjectsPerCluster: min,
                                            maxObjectsPerCluster: max,
                                          }
                                        )
                                      }
                                      min={1}
                                      max={20}
                                      step={1}
                                      className="mt-2 large-slider"
                                    />
                                </div>
                                
                                <div>
                                    <div>Sub-Cluster Objects: {clusterParams.minObjectsPerSubCluster} - {clusterParams.maxObjectsPerSubCluster}</div>
                                    <Slider
                                      value={[
                                        clusterParams.minObjectsPerSubCluster,
                                        clusterParams.maxObjectsPerSubCluster,
                                      ]}
                                      onValueChange={([min, max]) =>
                                        updateClusterParameters(
                                          index,
                                          level.clusters[0].uuid,
                                          {
                                            minObjectsPerSubCluster: min,
                                            maxObjectsPerSubCluster: max,
                                          }
                                        )
                                      }
                                      min={0}
                                      max={10}
                                      step={1}
                                      className="mt-2 large-slider"
                                    />
                                </div>

                                <div>
                                    <div>Object Proximity: {clusterParams.minProximityBetweenInkexObjects} - {clusterParams.maxProximityBetweenInkexObjects}</div>
                                    <Slider
                                      value={[
                                        clusterParams.minProximityBetweenInkexObjects,
                                        clusterParams.maxProximityBetweenInkexObjects,
                                      ]}
                                      onValueChange={([min, max]) =>
                                        updateClusterParameters(
                                          index,
                                          level.clusters[0].uuid,
                                          {
                                            minProximityBetweenInkexObjects: min,
                                            maxProximityBetweenInkexObjects: max,
                                          }
                                        )
                                      }
                                      min={1}
                                      max={10}
                                      step={1}
                                      className="mt-2 large-slider"
                                    />
                                </div>
                                
                                <div className="flex items-center col-span-2 justify-between pt-2">
                                  <Label>Rotation Mode</Label>
                                  <Select
                                    value={clusterParams.rotationMode}
                                    onValueChange={(value: RotationMode) =>
                                      updateClusterParameters(
                                        index,
                                        level.clusters[0].uuid,
                                        { rotationMode: value }
                                      )
                                    }
                                  >
                                    <SelectTrigger className="w-[180px] bg-white/10 border-white/20 text-white">
                                      <SelectValue placeholder="Rotation Mode" />
                                    </SelectTrigger>
                                    <SelectContent className="bg-gray-800 text-white border-gray-700">
                                      <SelectItem value="object">Object</SelectItem>
                                      <SelectItem value="subcluster">Sub-Cluster</SelectItem>
                                      <SelectItem value="layer">Layer</SelectItem>
                                    </SelectContent>
                                  </Select>
                                </div>
                              </div>
                            </div>
                          )}
                          {worldMode === 'abstract' && (
                            <Button
                                onClick={() => handleGenerateClustersForLevel(index)}
                                disabled={isGenerating || !level.levelParameters.enabled}
                                className="w-full bg-green-600 hover:bg-green-700 mt-2"
                            >
                                {isGenerating
                                ? 'Generating...'
                                : 'Regenerate Layer'}
                            </Button>
                          )}
                        </AccordionContent>
                      </AccordionItem>
                    );
                  })}
                </Accordion>
              </AccordionContent>
            </AccordionItem>

            {/* API Key */}
            <AccordionItem value="api-key" className="border-b-0">
              <AccordionTrigger>API Configuration</AccordionTrigger>
              <AccordionContent className="px-1">
                <div>
                  <Label>LLM API Key</Label>
                  <Input
                    type="password"
                    placeholder="sk-..."
                    className="mt-1 bg-white/10 border-white/20 text-white"
                  />
                  <div className="text-xs text-gray-400 mt-1">
                    Used for LLM-based image generation.
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </CardContent>
      </Card>
    </div>
    
    <Dialog open={errorModalOpen} onOpenChange={setErrorModalOpen}>
        <DialogContent className="bg-gray-900 border-amber-500 text-white">
            <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
                <AlertTriangle className="text-amber-400" />
                Builder Mode Restriction
            </DialogTitle>
            <DialogDescription className="pt-4 text-gray-300">
                Currently, Builder Mode only supports the 'Box' object type to ensure structural integrity. Support for other object types is planned for a future update.
                <br /><br />
                Please select 'Box' to continue building.
            </DialogDescription>
            </DialogHeader>
            <DialogFooter>
                <Button onClick={() => setErrorModalOpen(false)} className="bg-amber-500 hover:bg-amber-600 text-black">
                    Understood
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>

    </>
  );
};
