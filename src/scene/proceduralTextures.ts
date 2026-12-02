import * as THREE from 'three';
import type { SurfaceMaterialSpec } from '../config/sceneMaterials';

const textureLoader = new THREE.TextureLoader();

function configureTexture(
  tex: THREE.Texture,
  repeat: [number, number] = [1, 1],
  isColor = true
): THREE.Texture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Процедурная текстура светлого травертина с горизонтальной слоистостью */
export function createTravertineTexture(baseHex: string, repeat: [number, number] = [2, 6]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  // Мягкие горизонтальные прожилки камня
  for (let y = 0; y < 512; y += 3) {
    const wave = Math.sin(y * 0.09) * 0.5 + Math.cos(y * 0.23) * 0.5;
    const alpha = 0.03 + Math.abs(wave) * 0.055;
    ctx.fillStyle = wave > 0 ? `rgba(255, 250, 240, ${alpha})` : `rgba(82, 68, 54, ${alpha})`;
    ctx.fillRect(0, y, 512, 2 + (y % 3));
  }

  // Тонкие швы архитектурных плит
  ctx.strokeStyle = 'rgba(72, 60, 48, 0.16)';
  ctx.lineWidth = 1.5;
  for (let y = 128; y < 512; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  for (let row = 0; row < 4; row++) {
    const offset = (row % 2) * 128;
    for (let x = offset; x < 512; x += 256) {
      ctx.beginPath();
      ctx.moveTo(x, row * 128);
      ctx.lineTo(x, (row + 1) * 128);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  return configureTexture(tex, repeat) as THREE.CanvasTexture;
}

/** Процедурная текстура рифлёных деревянных реек / кедрового потолка */
export function createFlutedWoodTexture(baseHex: string, repeat: [number, number] = [4, 2]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  const slatWidth = 16;
  for (let x = 0; x < 512; x += slatWidth) {
    const grad = ctx.createLinearGradient(x, 0, x + slatWidth, 0);
    grad.addColorStop(0, 'rgba(30, 16, 6, 0.42)');
    grad.addColorStop(0.18, 'rgba(255, 224, 185, 0.10)');
    grad.addColorStop(0.55, 'rgba(255, 214, 170, 0.04)');
    grad.addColorStop(0.85, 'rgba(38, 22, 10, 0.24)');
    grad.addColorStop(1, 'rgba(22, 12, 4, 0.48)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, slatWidth, 512);
  }

  // Тонкое волокно вдоль реек
  for (let i = 0; i < 180; i++) {
    const x = (i * 29) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(40, 22, 8, 0.08)' : 'rgba(255, 225, 190, 0.05)';
    ctx.fillRect(x, 0, 1.5, 512);
  }

  const tex = new THREE.CanvasTexture(canvas);
  return configureTexture(tex, repeat) as THREE.CanvasTexture;
}

/** Процедурная текстура широкой дубовой паркетной доски */
export function createFloorPlanksTexture(baseHex: string, repeat: [number, number] = [4, 4]): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 512);

  const plankW = 64;
  for (let col = 0; col < 8; col++) {
    const x = col * plankW;
    const toneShift = ((col * 37) % 16) - 8;
    ctx.fillStyle =
      toneShift >= 0
        ? `rgba(255, 226, 194, ${toneShift * 0.008})`
        : `rgba(24, 14, 6, ${-toneShift * 0.01})`;
    ctx.fillRect(x, 0, plankW, 512);

    ctx.strokeStyle = 'rgba(26, 15, 7, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();

    const seamY = ((col * 173) % 380) + 64;
    ctx.beginPath();
    ctx.moveTo(x, seamY);
    ctx.lineTo(x + plankW, seamY);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  return configureTexture(tex, repeat) as THREE.CanvasTexture;
}

/** Процедурная сетка вечерних окон для фоновых зданий города */
export function createCityWindowsTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#141a26';
  ctx.fillRect(0, 0, 256, 512);

  const cols = 8;
  const rows = 24;
  const cellW = 256 / cols;
  const cellH = 512 / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const seed = Math.sin(r * 12.9898 + c * 78.233) * 43758.5453;
      const frac = seed - Math.floor(seed);
      if (frac > 0.58) {
        const warm = frac > 0.72;
        const alpha = 0.28 + (frac - 0.58) * 1.45;
        ctx.fillStyle = warm
          ? `rgba(255, 206, 142, ${Math.min(alpha, 0.92)})`
          : `rgba(155, 198, 245, ${Math.min(alpha * 0.75, 0.72)})`;
        ctx.fillRect(c * cellW + 5, r * cellH + 5, cellW - 10, cellH - 10);
      } else {
        ctx.fillStyle = 'rgba(30, 42, 62, 0.55)';
        ctx.fillRect(c * cellW + 5, r * cellH + 5, cellW - 10, cellH - 10);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  return configureTexture(tex, [1, 2]) as THREE.CanvasTexture;
}

/**
 * Создаёт MeshStandardMaterial из конфигурации DRAFT_SCENE_MATERIALS.
 * Если указан mapUrl — автоматически подгружает финальную текстуру из public/textures/.
 */
export function createConfigurableMaterial(
  spec: SurfaceMaterialSpec,
  fallbackTexture?: THREE.Texture | null,
  onTextureLoaded?: () => void
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(spec.color),
    roughness: spec.roughness,
    metalness: spec.metalness,
    emissive: spec.emissive ? new THREE.Color(spec.emissive) : new THREE.Color('#000000'),
    emissiveIntensity: spec.emissiveIntensity ?? 0,
  });

  if (spec.mapUrl) {
    textureLoader.load(
      spec.mapUrl,
      (loaded) => {
        configureTexture(loaded, spec.repeat ?? [1, 1], true);
        mat.map = loaded;
        mat.needsUpdate = true;
        onTextureLoaded?.();
      },
      undefined,
      () => {
        // Если файл не найден — откатываемся к процедурной текстуре
        if (fallbackTexture) {
          mat.map = fallbackTexture;
          mat.needsUpdate = true;
          onTextureLoaded?.();
        }
      }
    );
  } else if (fallbackTexture) {
    mat.map = fallbackTexture;
  }

  return mat;
}
