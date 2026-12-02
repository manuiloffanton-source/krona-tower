import * as THREE from 'three';
import { CameraPathSampler } from '../config/cameraPath';
import {
  FINAL_FRAME_SEQUENCE,
  FINAL_VIDEO_ASSET,
  SCENE_SOURCE_MODE,
  type SceneSourceMode,
} from '../config/sceneMaterials';
import { buildDraftTowerScene } from './buildDraftTowerScene';

/**
 * Единый адаптер отображения первого экрана.
 * Поддерживает 3 режима из src/config/sceneMaterials.ts:
 * - 'draft-3d'       — интерактивный 3D-пролёт (по умолчанию)
 * - 'frame-sequence' — финальная покадровая секвенция рендеров из public/frames/
 * - 'video-scrub'    — финальный MP4/WebM ролик из public/media/
 *
 * Кадр перерисовывается строго по прогрессу скролла (0..1):
 * при остановке прокрутки картинка мгновенно замирает,
 * при прокрутке вверх — точно отматывается назад.
 */
export class HeroSceneController {
  private readonly mode: SceneSourceMode = SCENE_SOURCE_MODE;
  private progress = 0;

  // Draft 3D state
  private renderer: THREE.WebGLRenderer | null = null;
  private scene: THREE.Scene | null = null;
  private camera: THREE.PerspectiveCamera | null = null;
  private pathSampler: CameraPathSampler | null = null;

  // Frame sequence state
  private ctx2d: CanvasRenderingContext2D | null = null;
  private frames: Array<HTMLImageElement | null> = [];
  private lastDrawnFrame = -1;

  // Video scrub state
  private videoReady = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly video: HTMLVideoElement
  ) {}

  init(): void {
    if (this.mode === 'draft-3d') {
      this.initDraft3D();
    } else if (this.mode === 'frame-sequence') {
      this.initFrameSequence();
    } else {
      this.initVideoScrub();
    }
    this.resize();
    this.renderAt(0, true);
  }

  getModeLabel(): string {
    if (this.mode === 'draft-3d') return 'DRAFT 3D';
    if (this.mode === 'frame-sequence') return 'FINAL FRAMES';
    return 'VIDEO SCRUB';
  }

  resize(): void {
    const parent = this.canvas.parentElement;
    const width = parent ? parent.clientWidth : window.innerWidth;
    const height = parent ? parent.clientHeight : window.innerHeight;
    if (width <= 0 || height <= 0) return;

    if (this.mode === 'draft-3d' && this.renderer && this.camera) {
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(width, height, false);
      this.camera.aspect = width / height;
      this.renderAt(this.progress, true);
    } else if (this.mode === 'frame-sequence') {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.round(width * dpr);
      this.canvas.height = Math.round(height * dpr);
      this.lastDrawnFrame = -1;
      this.renderAt(this.progress, true);
    }
  }

  renderAt(progress: number, force = false): void {
    const clamped = Math.min(1, Math.max(0, progress));
    if (!force && Math.abs(clamped - this.progress) < 0.00001) return;
    this.progress = clamped;

    if (this.mode === 'draft-3d') {
      this.renderDraft3D(clamped);
    } else if (this.mode === 'frame-sequence') {
      this.renderFrameSequence(clamped, force);
    } else {
      this.renderVideoScrub(clamped);
    }
  }

  private initDraft3D(): void {
    this.canvas.style.display = 'block';
    this.video.style.display = 'none';

    const renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.2, 420);
    const scene = buildDraftTowerScene(() => {
      this.renderAt(this.progress, true);
    });

    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.pathSampler = new CameraPathSampler();
  }

  private renderDraft3D(progress: number): void {
    if (!this.renderer || !this.scene || !this.camera || !this.pathSampler) return;
    const sampled = this.pathSampler.sample(progress, this.camera.aspect);

    this.camera.position.copy(sampled.position);
    this.camera.lookAt(sampled.lookAt);
    if (Math.abs(this.camera.fov - sampled.fov) > 0.01) {
      this.camera.fov = sampled.fov;
      this.camera.updateProjectionMatrix();
    }

    this.renderer.render(this.scene, this.camera);
  }

  private initFrameSequence(): void {
    this.canvas.style.display = 'block';
    this.video.style.display = 'none';
    this.ctx2d = this.canvas.getContext('2d');

    const { baseUrl, filePrefix, extension, frameCount, padLength, startIndex } =
      FINAL_FRAME_SEQUENCE;
    this.frames = new Array(frameCount).fill(null);

    for (let i = 0; i < frameCount; i++) {
      const idxStr = String(startIndex + i).padStart(padLength, '0');
      const img = new Image();
      img.decoding = 'async';
      img.src = `${baseUrl}/${filePrefix}${idxStr}.${extension}`;
      img.onload = () => {
        this.frames[i] = img;
        const currentIdx = Math.round(this.progress * (frameCount - 1));
        if (i === currentIdx || this.lastDrawnFrame === -1) {
          this.renderFrameSequence(this.progress, true);
        }
      };
    }
  }

  private renderFrameSequence(progress: number, force: boolean): void {
    if (!this.ctx2d) return;
    const total = FINAL_FRAME_SEQUENCE.frameCount;
    const targetIdx = Math.min(total - 1, Math.max(0, Math.round(progress * (total - 1))));
    if (!force && targetIdx === this.lastDrawnFrame) return;

    // Берём целевой кадр или ближайший уже загруженный
    let img = this.frames[targetIdx];
    if (!img) {
      for (let offset = 1; offset < total; offset++) {
        if (targetIdx - offset >= 0 && this.frames[targetIdx - offset]) {
          img = this.frames[targetIdx - offset];
          break;
        }
        if (targetIdx + offset < total && this.frames[targetIdx + offset]) {
          img = this.frames[targetIdx + offset];
          break;
        }
      }
    }

    const cw = this.canvas.width;
    const ch = this.canvas.height;
    this.ctx2d.clearRect(0, 0, cw, ch);

    if (!img) {
      this.ctx2d.fillStyle = '#0e1015';
      this.ctx2d.fillRect(0, 0, cw, ch);
      return;
    }

    // Object-fit: cover без искажения пропорций
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const canvasRatio = cw / ch;
    let drawW = cw;
    let drawH = ch;
    let offsetX = 0;
    let offsetY = 0;

    if (imgRatio > canvasRatio) {
      drawH = ch;
      drawW = ch * imgRatio;
      offsetX = (cw - drawW) / 2;
    } else {
      drawW = cw;
      drawH = cw / imgRatio;
      offsetY = (ch - drawH) / 2;
    }

    this.ctx2d.drawImage(img, offsetX, offsetY, drawW, drawH);
    this.lastDrawnFrame = targetIdx;
  }

  private initVideoScrub(): void {
    this.canvas.style.display = 'none';
    this.video.style.display = 'block';
    this.video.src = FINAL_VIDEO_ASSET.url;
    this.video.pause();
    this.video.addEventListener('loadedmetadata', () => {
      this.videoReady = true;
      this.renderVideoScrub(this.progress);
    });
  }

  private renderVideoScrub(progress: number): void {
    if (!this.videoReady || !Number.isFinite(this.video.duration) || this.video.duration <= 0) {
      return;
    }
    const targetTime = progress * this.video.duration;
    if (Math.abs(this.video.currentTime - targetTime) > 0.008) {
      this.video.currentTime = targetTime;
    }
  }
}
