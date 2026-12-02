import './styles/main.css';
import { HeroSceneController } from './scene/SceneController';
import { HeroOverlayController, measureHeroScroll } from './scroll/scrollEngine';

function bootstrap(): void {
  const heroTrack = document.getElementById('heroTrack');
  const heroStage = document.getElementById('heroStage');
  const heroCanvas = document.getElementById('heroCanvas') as HTMLCanvasElement | null;
  const heroVideo = document.getElementById('heroVideo') as HTMLVideoElement | null;
  const heroOpening = document.getElementById('heroOpening');
  const heroCues = document.getElementById('heroCues');
  const heroPercent = document.getElementById('heroPercent');
  const heroModeBadge = document.getElementById('heroModeBadge');
  const siteHeader = document.getElementById('siteHeader');
  const backToTopBtn = document.getElementById('backToTopBtn');

  if (
    !heroTrack ||
    !heroStage ||
    !heroCanvas ||
    !heroVideo ||
    !heroOpening ||
    !heroCues ||
    !heroPercent ||
    !siteHeader
  ) {
    return;
  }

  const segmentButtons = document.querySelectorAll<HTMLButtonElement>('.hero-hud__seg');
  const navButtons = document.querySelectorAll<HTMLButtonElement>('.site-nav__link');

  const sceneController = new HeroSceneController(heroCanvas, heroVideo);
  sceneController.init();

  if (heroModeBadge) {
    heroModeBadge.textContent = sceneController.getModeLabel();
  }

  const overlayController = new HeroOverlayController({
    openingEl: heroOpening,
    cuesContainer: heroCues,
    percentEl: heroPercent,
    headerEl: siteHeader,
    segmentButtons,
    navButtons,
  });

  // Синхронизация строго по событиям scroll / resize (без инерционного дрейфа после остановки)
  let rafId = 0;

  const syncFrame = (force = false): void => {
    rafId = 0;
    const { progress, isPastHero } = measureHeroScroll(heroTrack, heroStage);
    sceneController.renderAt(progress, force);
    overlayController.update(progress, isPastHero);
  };

  const scheduleSync = (): void => {
    if (rafId !== 0) return;
    rafId = window.requestAnimationFrame(() => syncFrame(false));
  };

  window.addEventListener('scroll', scheduleSync, { passive: true });
  window.addEventListener('resize', () => {
    sceneController.resize();
    syncFrame(true);
  });

  // Плавный переход к выбранной фазе по клику в навигации или HUD
  const jumpToProgress = (targetProgress: number): void => {
    const { scrollable } = measureHeroScroll(heroTrack, heroStage);
    const trackTop = heroTrack.getBoundingClientRect().top + window.scrollY;
    const targetY = trackTop + scrollable * Math.min(1, Math.max(0, targetProgress));
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  };

  const bindJumpButtons = (buttons: NodeListOf<HTMLButtonElement>): void => {
    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = Number(btn.dataset.jump);
        if (Number.isFinite(val)) {
          jumpToProgress(val);
        }
      });
    });
  };

  bindJumpButtons(segmentButtons);
  bindJumpButtons(navButtons);

  backToTopBtn?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // Первичная отрисовка текущего положения прокрутки (учитывает восстановление скролла браузером)
  syncFrame(true);
}

bootstrap();
