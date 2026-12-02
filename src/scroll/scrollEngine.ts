import {
  OPENING_TITLE_CONFIG,
  TEXT_CUE_POINTS,
  type TextCuePoint,
} from '../config/textCuePoints';

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge1 === edge0) return x >= edge1 ? 1 : 0;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export interface CueRenderState {
  opacity: number;
  translateY: number;
  visible: boolean;
}

/**
 * Детерминированная функция состояния заголовка по прогрессу скролла (0..1).
 * Работает симметрично и точно как при прокрутке вниз, так и при возврате вверх.
 */
export function evaluateCueState(progress: number, cue: TextCuePoint): CueRenderState {
  const p = clamp01(progress);

  if (p <= cue.start) {
    return { opacity: 0, translateY: 22, visible: false };
  }

  if (p < cue.peakStart) {
    const enter = smoothstep(cue.start, cue.peakStart, p);
    return {
      opacity: enter,
      translateY: (1 - enter) * 22,
      visible: enter > 0.005,
    };
  }

  if (cue.holdUntilEnd || p <= cue.peakEnd) {
    return { opacity: 1, translateY: 0, visible: true };
  }

  if (p < cue.end) {
    const exit = smoothstep(cue.peakEnd, cue.end, p);
    return {
      opacity: 1 - exit,
      translateY: -exit * 16,
      visible: 1 - exit > 0.005,
    };
  }

  return { opacity: 0, translateY: -16, visible: false };
}

export function evaluateOpeningState(progress: number): CueRenderState {
  const { fadeStart, fadeEnd } = OPENING_TITLE_CONFIG;
  const p = clamp01(progress);
  if (p <= fadeStart) {
    return { opacity: 1, translateY: 0, visible: true };
  }
  if (p >= fadeEnd) {
    return { opacity: 0, translateY: -24, visible: false };
  }
  const fade = smoothstep(fadeStart, fadeEnd, p);
  return {
    opacity: 1 - fade,
    translateY: -fade * 24,
    visible: 1 - fade > 0.005,
  };
}

export interface HeroOverlayRefs {
  openingEl: HTMLElement;
  cuesContainer: HTMLElement;
  percentEl: HTMLElement;
  headerEl: HTMLElement;
  segmentButtons: NodeListOf<HTMLButtonElement>;
  navButtons: NodeListOf<HTMLButtonElement>;
}

/**
 * Управляет отображением заголовков, стартового титула и HUD-индикаторов
 * в строгой синхронизации с прогрессом прокрутки.
 */
export class HeroOverlayController {
  private readonly cueNodes: Array<{ cue: TextCuePoint; el: HTMLElement }> = [];

  constructor(private readonly refs: HeroOverlayRefs) {
    this.mountCues();
  }

  private mountCues(): void {
    this.refs.cuesContainer.innerHTML = '';

    for (const cue of TEXT_CUE_POINTS) {
      const article = document.createElement('article');
      article.className = 'cue-block';
      article.dataset.cueId = cue.id;
      article.style.opacity = '0';
      article.style.visibility = 'hidden';

      const ctaHtml = cue.cta
        ? `<a class="cue-block__cta" href="${cue.cta.href}">${cue.cta.label}</a>`
        : '';

      article.innerHTML = `
        <p class="cue-block__eyebrow">${cue.eyebrow}</p>
        <h2 class="cue-block__heading">
          <span class="cue-block__main">${cue.titleMain}</span>
          <span class="cue-block__accent">${cue.titleAccent}</span>
        </h2>
        <p class="cue-block__desc">${cue.description}</p>
        ${ctaHtml}
      `;

      this.refs.cuesContainer.appendChild(article);
      this.cueNodes.push({ cue, el: article });
    }
  }

  update(progress: number, isPastHero: boolean): void {
    const p = clamp01(progress);

    // 1. Стартовый полноширинный заголовок (0–11%)
    const opening = evaluateOpeningState(p);
    this.refs.openingEl.style.opacity = opening.opacity.toFixed(4);
    this.refs.openingEl.style.transform = `translate3d(0, ${opening.translateY.toFixed(2)}px, 0)`;
    this.refs.openingEl.style.visibility = opening.visible ? 'visible' : 'hidden';

    // 2. Сменяемые заголовки по cue-точкам
    for (const { cue, el } of this.cueNodes) {
      const state = evaluateCueState(p, cue);
      el.style.opacity = state.opacity.toFixed(4);
      el.style.transform = `translate3d(0, ${state.translateY.toFixed(2)}px, 0)`;
      el.style.visibility = state.visible ? 'visible' : 'hidden';
      el.style.pointerEvents = state.opacity > 0.45 ? 'auto' : 'none';
    }

    // 3. Процент прокрутки и 4 сегмента фаз (0–25%, 25–50%, 50–75%, 75–100%)
    const pct = Math.round(p * 100);
    this.refs.percentEl.textContent = `${String(pct).padStart(2, '0')}%`;

    const activePhase = p < 0.25 ? 0 : p < 0.5 ? 1 : p < 0.75 ? 2 : 3;

    this.refs.segmentButtons.forEach((btn, idx) => {
      const segStart = idx * 0.25;
      const segFill = clamp01((p - segStart) / 0.25);
      const fillEl = btn.querySelector<HTMLElement>('.hero-hud__seg-fill');
      if (fillEl) {
        fillEl.style.transform = `scaleX(${segFill.toFixed(4)})`;
      }
      btn.classList.toggle('is-active', idx === activePhase);
      btn.classList.toggle('is-complete', p >= (idx + 1) * 0.25);
    });

    this.refs.navButtons.forEach((btn, idx) => {
      btn.classList.toggle('is-active', !isPastHero && idx === activePhase);
    });

    this.refs.headerEl.classList.toggle('is-past-hero', isPastHero);
  }
}

/**
 * Вычисляет нормализованный прогресс (0..1) закреплённой секции.
 * Возвращает также точную Y-координату для программного перехода к любому % скролла.
 */
export function measureHeroScroll(
  trackEl: HTMLElement,
  stageEl: HTMLElement
): { progress: number; scrollable: number; isPastHero: boolean } {
  const rect = trackEl.getBoundingClientRect();
  const scrollable = Math.max(1, trackEl.offsetHeight - stageEl.offsetHeight);
  const raw = -rect.top / scrollable;
  const progress = clamp01(raw);
  const isPastHero = rect.bottom <= stageEl.offsetHeight + 4;
  return { progress, scrollable, isPastHero };
}
