/**
 * КОНФИГУРАЦИЯ МАТЕРИАЛОВ И ИСТОЧНИКА СЦЕНЫ
 * =========================================
 * Единая точка замены черновых материалов на финальные кадры,
 * видеопролёт или финальные PBR-текстуры 3D-сцены.
 *
 * Поддерживаются 3 режима работы (SCENE_SOURCE_MODE):
 *
 * 1. 'draft-3d' (активен сейчас):
 *    Интерактивная черновая 3D-сцена с узнаваемым фасадом, лоджией и интерьером.
 *    Для замены отдельных поверхностей положите текстуры в public/textures/
 *    и укажите путь в поле mapUrl нужного материала ниже.
 *
 * 2. 'frame-sequence' (финальная покадровая секвенция рендеров):
 *    Положите отрендеренные кадры (например, из Blender / Unreal / Cinema 4D)
 *    в public/frames/frame_0001.webp ... frame_0240.webp
 *    и переключите SCENE_SOURCE_MODE = 'frame-sequence'.
 *    Прокрутка 0–100% будет точно листать кадры вперёд и назад.
 *
 * 3. 'video-scrub' (финальный видеофайл пролёта):
 *    Положите MP4/WebM с частыми ключевыми кадрами (keyframe каждые 1–2 кадра)
 *    в public/media/flythrough.mp4 и переключите SCENE_SOURCE_MODE = 'video-scrub'.
 */

export type SceneSourceMode = 'draft-3d' | 'frame-sequence' | 'video-scrub';

export const SCENE_SOURCE_MODE: SceneSourceMode = 'draft-3d';

export interface FrameSequenceConfig {
  /** Базовый путь к папке с кадрами в public/ */
  baseUrl: string;
  /** Префикс имени файла, например 'frame_' -> frame_0001.webp */
  filePrefix: string;
  /** Расширение файлов: 'webp' | 'jpg' | 'png' */
  extension: 'webp' | 'jpg' | 'png';
  /** Общее количество кадров в пролёте (0..100%) */
  frameCount: number;
  /** Длина числового индекса с ведущими нулями (4 -> 0001) */
  padLength: number;
  /** Номер первого кадра (обычно 1 или 0) */
  startIndex: number;
}

export const FINAL_FRAME_SEQUENCE: FrameSequenceConfig = {
  baseUrl: './frames',
  filePrefix: 'frame_',
  extension: 'webp',
  frameCount: 240,
  padLength: 4,
  startIndex: 1,
};

export interface VideoScrubConfig {
  /** Путь к финальному ролику пролёта в public/media/ */
  url: string;
}

export const FINAL_VIDEO_ASSET: VideoScrubConfig = {
  url: './media/flythrough.mp4',
};

export interface SurfaceMaterialSpec {
  color: string;
  roughness: number;
  metalness: number;
  emissive?: string;
  emissiveIntensity?: number;
  /**
   * Опциональный путь к финальной текстуре (например '/textures/travertine.jpg').
   * Если null — используется процедурная черновая текстура.
   */
  mapUrl?: string | null;
  repeat?: [number, number];
}

export interface DraftSceneMaterialsConfig {
  atmosphere: {
    skyTop: string;
    skyMid: string;
    skyHorizon: string;
    fogColor: string;
    fogDensity: number;
    sunColor: string;
    sunIntensity: number;
    interiorWarmLight: string;
  };
  facadeStone: SurfaceMaterialSpec;
  facadeStoneDark: SurfaceMaterialSpec;
  bronzeMetal: SurfaceMaterialSpec;
  facadeGlass: SurfaceMaterialSpec;
  loggiaTimber: SurfaceMaterialSpec;
  loggiaDeckStone: SurfaceMaterialSpec;
  interiorFloorWood: SurfaceMaterialSpec;
  interiorFlutedOak: SurfaceMaterialSpec;
  interiorPlasterWall: SurfaceMaterialSpec;
  interiorCeiling: SurfaceMaterialSpec;
  sofaFabric: SurfaceMaterialSpec;
  rugFabric: SurfaceMaterialSpec;
  coffeeTableStone: SurfaceMaterialSpec;
  kitchenWalnut: SurfaceMaterialSpec;
  kitchenCounterStone: SurfaceMaterialSpec;
  cityContextBuilding: SurfaceMaterialSpec;
  streetAsphalt: SurfaceMaterialSpec;
}

export const DRAFT_SCENE_MATERIALS: DraftSceneMaterialsConfig = {
  atmosphere: {
    skyTop: '#162038',
    skyMid: '#3a4666',
    skyHorizon: '#e5a373',
    fogColor: '#8d7a82',
    fogDensity: 0.0052,
    sunColor: '#ffbe82',
    sunIntensity: 2.35,
    interiorWarmLight: '#ffcf96',
  },
  facadeStone: {
    color: '#dfd5c6',
    roughness: 0.78,
    metalness: 0.04,
    mapUrl: null,
    repeat: [2, 6],
  },
  facadeStoneDark: {
    color: '#8f8477',
    roughness: 0.84,
    metalness: 0.05,
    mapUrl: null,
    repeat: [2, 4],
  },
  bronzeMetal: {
    color: '#3a2d24',
    roughness: 0.36,
    metalness: 0.78,
    mapUrl: null,
  },
  facadeGlass: {
    color: '#25354a',
    roughness: 0.14,
    metalness: 0.75,
    mapUrl: null,
  },
  loggiaTimber: {
    color: '#a87446',
    roughness: 0.62,
    metalness: 0.04,
    mapUrl: null,
    repeat: [3, 2],
  },
  loggiaDeckStone: {
    color: '#9c9286',
    roughness: 0.76,
    metalness: 0.05,
    mapUrl: null,
    repeat: [3, 2],
  },
  interiorFloorWood: {
    color: '#8b6342',
    roughness: 0.44,
    metalness: 0.06,
    mapUrl: null,
    repeat: [4, 4],
  },
  interiorFlutedOak: {
    color: '#b7885a',
    roughness: 0.56,
    metalness: 0.04,
    mapUrl: null,
    repeat: [4, 2],
  },
  interiorPlasterWall: {
    color: '#e5ddd0',
    roughness: 0.88,
    metalness: 0.02,
    mapUrl: null,
  },
  interiorCeiling: {
    color: '#ebe4d8',
    roughness: 0.9,
    metalness: 0.0,
    mapUrl: null,
  },
  sofaFabric: {
    color: '#e8e2d8',
    roughness: 0.94,
    metalness: 0.0,
    mapUrl: null,
  },
  rugFabric: {
    color: '#cfc5b6',
    roughness: 0.96,
    metalness: 0.0,
    mapUrl: null,
  },
  coffeeTableStone: {
    color: '#d4c8b8',
    roughness: 0.48,
    metalness: 0.06,
    mapUrl: null,
  },
  kitchenWalnut: {
    color: '#5a3b26',
    roughness: 0.48,
    metalness: 0.06,
    mapUrl: null,
  },
  kitchenCounterStone: {
    color: '#2c2927',
    roughness: 0.34,
    metalness: 0.14,
    mapUrl: null,
  },
  cityContextBuilding: {
    color: '#262d3d',
    roughness: 0.82,
    metalness: 0.12,
    mapUrl: null,
  },
  streetAsphalt: {
    color: '#1b1f29',
    roughness: 0.88,
    metalness: 0.08,
    mapUrl: null,
  },
};
