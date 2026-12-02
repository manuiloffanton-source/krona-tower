/**
 * МАРШРУТ КАМЕРЫ ПО ПРОГРЕССУ СКРОЛЛА (0–100%)
 * ============================================
 * Опорные точки строго привязаны к 4 этапам:
 * - 0–25%:  общий план с улицы, подъём камеры и раскрытие башни
 * - 25–50%: приближение к фасаду и наведение на проём лоджии
 * - 50–75%: плавный проход сквозь проём лоджии с сохранением вектора движения (-Z)
 * - 75–100%: раскрытие интерьера и финальная композиция перед переходом к следующему блоку
 */

import * as THREE from 'three';

export interface CameraKeyframe {
  /** Прогресс скролла от 0.0 до 1.0 */
  t: number;
  /** Координаты камеры [x, y, z] в метрах 3D-сцены */
  position: [number, number, number];
  /** Точка взгляда [x, y, z] */
  lookAt: [number, number, number];
  /** Угол обзора на широком десктопе (градусы) */
  fovDesktop: number;
  /** Угол обзора на узком мобильном экране (градусы) */
  fovMobile: number;
  /** Небольшой отступ по Z на узком экране, чтобы башня и интерьер не обрезались */
  mobileZOffset: number;
}

export const CAMERA_KEYFRAMES: CameraKeyframe[] = [
  // 0%: общий план с уровня улицы
  {
    t: 0.0,
    position: [0.0, 3.6, 66.0],
    lookAt: [0.0, 22.0, 4.0],
    fovDesktop: 44,
    fovMobile: 62,
    mobileZOffset: 10.0,
  },
  // 12.5%: подъём вверх, раскрытие силуэта башни на фоне вечернего неба
  {
    t: 0.125,
    position: [1.8, 15.5, 55.5],
    lookAt: [0.0, 29.0, 4.0],
    fovDesktop: 44,
    fovMobile: 62,
    mobileZOffset: 8.5,
  },
  // 25%: башня полностью раскрыта, начало сближения с фасадом
  {
    t: 0.25,
    position: [2.6, 25.2, 43.0],
    lookAt: [0.0, 28.6, 2.5],
    fovDesktop: 43,
    fovMobile: 60,
    mobileZOffset: 6.5,
  },
  // 37.5%: приближение к каменному фасаду, фокус на тёплой лоджии
  {
    t: 0.375,
    position: [1.2, 27.7, 26.5],
    lookAt: [0.0, 28.4, 0.0],
    fovDesktop: 42,
    fovMobile: 58,
    mobileZOffset: 3.5,
  },
  // 50%: чёткое наведение прямо на проём лоджии (перед входом)
  {
    t: 0.5,
    position: [0.2, 28.25, 12.8],
    lookAt: [0.0, 28.2, -5.0],
    fovDesktop: 44,
    fovMobile: 60,
    mobileZOffset: 1.4,
  },
  // 62.5%: проход прямо сквозь проём лоджии (пилоны и ограждение проходят по краям кадра)
  {
    t: 0.625,
    position: [0.0, 28.15, 4.8],
    lookAt: [0.0, 28.05, -8.5],
    fovDesktop: 48,
    fovMobile: 64,
    mobileZOffset: 0.4,
  },
  // 75%: выход из лоджии через открытый стеклянный портал внутрь квартиры
  {
    t: 0.75,
    position: [-0.12, 28.0, 0.2],
    lookAt: [0.0, 27.95, -11.0],
    fovDesktop: 50,
    fovMobile: 66,
    mobileZOffset: 0.0,
  },
  // 87.5%: движение вглубь гостиной, раскрытие мебели, кухни и панорамного окна
  {
    t: 0.875,
    position: [-0.35, 27.9, -2.2],
    lookAt: [0.15, 27.85, -12.0],
    fovDesktop: 52,
    fovMobile: 68,
    mobileZOffset: 0.8,
  },
  // 100%: финальная видовая точка в интерьере перед плавным переходом к следующему блоку
  {
    t: 1.0,
    position: [-0.55, 27.82, -3.7],
    lookAt: [0.28, 27.8, -12.5],
    fovDesktop: 53,
    fovMobile: 69,
    mobileZOffset: 1.2,
  },
];

export interface SampledCameraState {
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
  fov: number;
}

/**
 * Семплирует положение камеры, точку взгляда и адаптивный FOV
 * с гладкой интерполяцией Catmull-Rom и точной фиксацией фаз 0 / 25 / 50 / 75 / 100%.
 */
export class CameraPathSampler {
  private readonly posCurve: THREE.CatmullRomCurve3;
  private readonly lookCurve: THREE.CatmullRomCurve3;
  private readonly outPos = new THREE.Vector3();
  private readonly outLook = new THREE.Vector3();

  constructor(private readonly keyframes: CameraKeyframe[] = CAMERA_KEYFRAMES) {
    const posPoints = keyframes.map((k) => new THREE.Vector3(...k.position));
    const lookPoints = keyframes.map((k) => new THREE.Vector3(...k.lookAt));
    // centripetal исключает петли и перехлёсты на неравномерных участках
    this.posCurve = new THREE.CatmullRomCurve3(posPoints, false, 'centripetal', 0.5);
    this.lookCurve = new THREE.CatmullRomCurve3(lookPoints, false, 'centripetal', 0.5);
  }

  sample(progress: number, aspect: number): SampledCameraState {
    const t = THREE.MathUtils.clamp(progress, 0, 1);

    // Отображаем progress (0..1) в параметр кривой u с учётом точных t опорных точек
    const u = this.mapProgressToCurveU(t);
    this.posCurve.getPoint(u, this.outPos);
    this.lookCurve.getPoint(u, this.outLook);

    // Плавный коэффициент узкого экрана (0 = десктоп 16:9+, 1 = узкий мобильный портрет)
    const mobileFactor = THREE.MathUtils.clamp((1.05 - aspect) / 0.58, 0, 1);
    const smoothMobile = mobileFactor * mobileFactor * (3 - 2 * mobileFactor);

    const { fovDesktop, fovMobile, mobileZOffset } = this.sampleScalars(t);
    const fov = THREE.MathUtils.lerp(fovDesktop, fovMobile, smoothMobile);
    this.outPos.z += mobileZOffset * smoothMobile;

    return {
      position: this.outPos,
      lookAt: this.outLook,
      fov,
    };
  }

  private mapProgressToCurveU(t: number): number {
    const count = this.keyframes.length;
    if (count <= 1) return 0;
    if (t <= this.keyframes[0].t) return 0;
    if (t >= this.keyframes[count - 1].t) return 1;

    for (let i = 0; i < count - 1; i++) {
      const a = this.keyframes[i];
      const b = this.keyframes[i + 1];
      if (t >= a.t && t <= b.t) {
        const local = b.t === a.t ? 0 : (t - a.t) / (b.t - a.t);
        return (i + local) / (count - 1);
      }
    }
    return t;
  }

  private sampleScalars(t: number): {
    fovDesktop: number;
    fovMobile: number;
    mobileZOffset: number;
  } {
    const count = this.keyframes.length;
    if (t <= this.keyframes[0].t) return this.keyframes[0];
    if (t >= this.keyframes[count - 1].t) return this.keyframes[count - 1];

    for (let i = 0; i < count - 1; i++) {
      const a = this.keyframes[i];
      const b = this.keyframes[i + 1];
      if (t >= a.t && t <= b.t) {
        const local = b.t === a.t ? 0 : (t - a.t) / (b.t - a.t);
        const s = local * local * (3 - 2 * local);
        return {
          fovDesktop: THREE.MathUtils.lerp(a.fovDesktop, b.fovDesktop, s),
          fovMobile: THREE.MathUtils.lerp(a.fovMobile, b.fovMobile, s),
          mobileZOffset: THREE.MathUtils.lerp(a.mobileZOffset, b.mobileZOffset, s),
        };
      }
    }
    return this.keyframes[count - 1];
  }
}
