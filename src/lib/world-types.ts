

// Base type for all 3D objects in the world
export interface InkexObject {
    uuid: string;
    type: 'shape' | 'llmBasedImage' | 'localImage' | 'svg' | 'glb';
    position: [number, number, number];
    rotation: [number, number, number];
    scale: [number, number, number];
}

export type ShapeType = 'sphere' | 'box' | 'cylinder' | 'icosahedron' | 'torus' | 'triangle' | 'circle' | 'square';
export type SurfaceType = 'liquidPlastic' | 'mirror' | 'wireframe';
export type RotationMode = 'layer' | 'subcluster' | 'object';
export type WorldMode = 'abstract' | 'builder';

// Specific object types
export interface Shape extends InkexObject {
    type: 'shape';
    shapeType: ShapeType;
    colorRGBA: [number, number, number, number];
}

export interface GLBModel extends InkexObject {
    type: 'glb';
    url: string;
}

export interface LLMBasedImage extends InkexObject {
    type: 'llmBasedImage';
    model: string;
    llmPrompt: string;
    apiRequestKeywords: string;
    apiKey?: string;
    generatedImageUrl?: string;
}

// Cluster and Level types
export interface Cluster {
    uuid: string;
    position: [number, number, number];
    rotation: [number, number, number];
    scale: [number, number, number];
    clusterParameters: {
        minProximityBetweenInkexObjects: number;
        maxProximityBetweenInkexObjects: number;
        minProximityBetweenClusters: number;
        maxProximityBetweenClusters: number;
        rotationMode: RotationMode;
        minObjectsPerCluster: number;
        maxObjectsPerCluster: number;
        minObjectsPerSubCluster: number;
        maxObjectsPerSubCluster: number;
    };
    objects: InkexObject[];
    clusters: Cluster[]; // For sub-clusters
}

export interface Level {
    uuid: string;
    levelParameters: {
        enabled: boolean;
        llmPrompt: string;
        apiRequestKeywords: string;
        apiKey?: string;
        verticalScatter: number;
        shapeType: ShapeType;
        surfaceType: SurfaceType;
        minObjectScale: number;
        maxObjectScale: number;
    };
    clusters: Cluster[];
}

export interface GeneralParameters {
    pagePaddingPercent: number;
    backgroundColor: string;
}

export interface Centerpiece {
    enabled: boolean;
    url: string;
    position: [number, number, number];
    scale: [number, number, number];
}

// Main world configuration structure
export interface WorldConfiguration {
    uuid: string;
    frozen: boolean;
    timestamp: string;

    extension: {
        generalParameters: GeneralParameters;
        levels: Level[];
        backgroundLevel: Level | null;
        centerpiece?: Centerpiece;
    };
}
