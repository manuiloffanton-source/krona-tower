/**
 * КОНФИГУРАЦИЯ ТОЧЕК ПОЯВЛЕНИЯ ТЕКСТА (SCROLL CUE POINTS)
 * =======================================================
 * Здесь настраиваются все заголовки первого экрана и точные
 * диапазоны прогресса скролла (от 0.00 до 1.00), в которых они
 * появляются, удерживаются на экране и исчезают.
 *
 * Как работают параметры времени (значения 0..1 соответствуют 0%..100% скролла):
 * - start:     точка начала появления (opacity 0 -> 1)
 * - peakStart: точка полного появления (opacity = 1)
 * - peakEnd:   точка начала скрытия (opacity = 1)
 * - end:       точка полного исчезновения (opacity 1 -> 0)
 *
 * При прокрутке вверх все переходы автоматически и точно
 * воспроизводятся в обратном порядке.
 */

export interface OpeningTitleConfig {
  /** Прогресс скролла, с которого стартовый крупный заголовок начинает уходить */
  fadeStart: number;
  /** Прогресс скролла, на котором стартовый заголовок полностью скрыт */
  fadeEnd: number;
}

export interface TextCuePoint {
  id: string;
  /** Фаза маршрута камеры: 0 (0–25%), 1 (25–50%), 2 (50–75%), 3 (75–100%) */
  phase: 0 | 1 | 2 | 3;
  start: number;
  peakStart: number;
  peakEnd: number;
  end: number;
  /** Оставлять видимым до конца закреплённого блока (100%) */
  holdUntilEnd?: boolean;
  /** Небольшая подпись над заголовком */
  eyebrow: string;
  /** Первая часть заголовка — строгий геометрический гротеск */
  titleMain: string;
  /** Вторая часть заголовка — выразительный курсив с засечками */
  titleAccent: string;
  /** Короткий поясняющий текст под заголовком */
  description: string;
  /** Опциональная кнопка действия (для финального заголовка) */
  cta?: {
    label: string;
    href: string;
  };
}

export const OPENING_TITLE_CONFIG: OpeningTitleConfig = {
  fadeStart: 0.015,
  fadeEnd: 0.115,
};

export const TEXT_CUE_POINTS: TextCuePoint[] = [
  {
    id: 'street-rise',
    phase: 0,
    start: 0.10,
    peakStart: 0.145,
    peakEnd: 0.23,
    end: 0.275,
    eyebrow: '01 / ГОРИЗОНТ УЛИЦЫ',
    titleMain: 'ИЗ СИЛУЭТА,',
    titleAccent: 'новая высота.',
    description:
      'Тридцать четыре этажа тёплого травертина и бронзы поднимаются над вечерним бульваром.',
  },
  {
    id: 'facade-loggia',
    phase: 1,
    start: 0.285,
    peakStart: 0.34,
    peakEnd: 0.455,
    end: 0.50,
    eyebrow: '02 / ФАСАД И ПРОЁМ',
    titleMain: 'РАЗРЕЗ КАМНЯ',
    titleAccent: 'и тёплого света.',
    description:
      'Глубокая лоджия в толще фасада ловит закатные лучи и открывает проход внутрь резиденции.',
  },
  {
    id: 'through-threshold',
    phase: 2,
    start: 0.515,
    peakStart: 0.57,
    peakEnd: 0.69,
    end: 0.74,
    eyebrow: '03 / СКВОЗЬ ЛОДЖИЮ',
    titleMain: 'КОМНАТА',
    titleAccent: 'под открытым небом.',
    description:
      'Защищённая от ветра терраса с кедровым потолком служит естественным порогом между небом и домом.',
  },
  {
    id: 'interior-silence',
    phase: 3,
    start: 0.755,
    peakStart: 0.80,
    peakEnd: 0.875,
    end: 0.91,
    eyebrow: '04 / ИНТЕРЬЕР РЕЗИДЕНЦИИ',
    titleMain: 'ГОРОД',
    titleAccent: 'в полной тишине.',
    description:
      'Тёплый дуб, мягкий рассеянный свет и панорамный вид на вечерний мегаполис за стеклом.',
  },
  {
    id: 'final-reveal',
    phase: 3,
    start: 0.905,
    peakStart: 0.95,
    peakEnd: 1.0,
    end: 1.0,
    holdUntilEnd: true,
    eyebrow: 'КРОНА · РЕЗИДЕНЦИИ НА ВЫСОТЕ',
    titleMain: 'УВИДЕТЬ',
    titleAccent: 'вживую.',
    description:
      'Приватные показы по записи. Продолжите прокрутку, чтобы перейти к архитектуре башни.',
    cta: {
      label: 'К описанию башни ↓',
      href: '#architecture',
    },
  },
];
