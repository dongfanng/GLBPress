export type PresetId = 'web-standard' | 'fast-decode' | 'gpu-ktx2' | 'ultra-compact';
export type GeometryFormat = 'draco' | 'meshopt' | 'quantize' | 'none';
export type TextureFormat = 'keep' | 'webp' | 'etc1s' | 'uastc';

export interface CompressionConfig {
  geometry: GeometryFormat;
  simplify: boolean;
  ratio: number;
  error: number;
  textureFormat: TextureFormat;
  maxTextureSize: number | null;
  quality: number;
  positionBits: number;
  normalBits: number;
  texcoordBits: number;
}

export interface ModelStats {
  bytes: number;
  meshes: number;
  vertices: number;
  triangles: number;
  textures: number;
}

export type CompressionStage = 'parse' | 'clean' | 'texture' | 'geometry' | 'serialize';

export interface CompressionRequest {
  type: 'compress';
  id: number;
  buffer: ArrayBuffer;
  config: CompressionConfig;
}

export interface ProgressMessage {
  type: 'progress';
  id: number;
  stage: CompressionStage;
  percent: number;
  textureIndex?: number;
  textureCount?: number;
}

export interface ResultMessage {
  type: 'result';
  id: number;
  buffer: ArrayBuffer;
  before: ModelStats;
  after: ModelStats;
  elapsedMs: number;
}

export interface ErrorMessage {
  type: 'error';
  id: number;
  message: string;
  stage?: CompressionStage;
}

export type WorkerMessage = ProgressMessage | ResultMessage | ErrorMessage;
