import * as THREE from 'three';
import { DRAFT_SCENE_MATERIALS } from '../config/sceneMaterials';
import {
  createCityWindowsTexture,
  createConfigurableMaterial,
  createFloorPlanksTexture,
  createFlutedWoodTexture,
  createTravertineTexture,
} from './proceduralTextures';

/**
 * Собирает оригинальную черновую 3D-сцену жилой башни «КРОНА»:
 * - Вечерний небосвод с золотым горизонтом и городским силуэтом
 * - Уровень улицы с бульваром, деревьями и окружающей застройкой (0–25%)
 * - 34-этажная башня с ритмом каменных пилонов и тёплым остеклением (25–50%)
 * - Сквозной двухуровневый проём лоджии на отметке y=26..31.2 с кедровым потолком,
 *   стеклянным ограждением и распахнутым бронзовым порталом (50–75%)
 * - Архитектурный интерьер резиденции: рифлёный дуб, диван, каменный стол,
 *   тёплый кухонный остров и панорамное окно на синий вечерний город (75–100%)
 */
export function buildDraftTowerScene(onAsyncAssetReady?: () => void): THREE.Scene {
  const cfg = DRAFT_SCENE_MATERIALS;
  const scene = new THREE.Scene();

  scene.background = new THREE.Color(cfg.atmosphere.skyTop);
  scene.fog = new THREE.FogExp2(cfg.atmosphere.fogColor, cfg.atmosphere.fogDensity);

  // ---------------------------------------------------------------------------
  // 1. МАТЕРИАЛЫ (берутся из src/config/sceneMaterials.ts)
  // ---------------------------------------------------------------------------
  const travertineTex = createTravertineTexture(cfg.facadeStone.color, cfg.facadeStone.repeat);
  const darkStoneTex = createTravertineTexture(cfg.facadeStoneDark.color, cfg.facadeStoneDark.repeat);
  const loggiaWoodTex = createFlutedWoodTexture(cfg.loggiaTimber.color, cfg.loggiaTimber.repeat);
  const flutedOakTex = createFlutedWoodTexture(cfg.interiorFlutedOak.color, cfg.interiorFlutedOak.repeat);
  const floorPlanksTex = createFloorPlanksTexture(cfg.interiorFloorWood.color, cfg.interiorFloorWood.repeat);
  const cityWinTex = createCityWindowsTexture();

  const matFacadeStone = createConfigurableMaterial(cfg.facadeStone, travertineTex, onAsyncAssetReady);
  const matFacadeDark = createConfigurableMaterial(cfg.facadeStoneDark, darkStoneTex, onAsyncAssetReady);
  const matBronze = createConfigurableMaterial(cfg.bronzeMetal, null, onAsyncAssetReady);
  const matFacadeGlass = createConfigurableMaterial(cfg.facadeGlass, null, onAsyncAssetReady);
  const matLoggiaWood = createConfigurableMaterial(cfg.loggiaTimber, loggiaWoodTex, onAsyncAssetReady);
  const matLoggiaDeck = createConfigurableMaterial(cfg.loggiaDeckStone, darkStoneTex, onAsyncAssetReady);
  const matInteriorFloor = createConfigurableMaterial(cfg.interiorFloorWood, floorPlanksTex, onAsyncAssetReady);
  const matFlutedOak = createConfigurableMaterial(cfg.interiorFlutedOak, flutedOakTex, onAsyncAssetReady);
  const matPlaster = createConfigurableMaterial(cfg.interiorPlasterWall, null, onAsyncAssetReady);
  const matCeiling = createConfigurableMaterial(cfg.interiorCeiling, null, onAsyncAssetReady);
  const matSofa = createConfigurableMaterial(cfg.sofaFabric, null, onAsyncAssetReady);
  const matRug = createConfigurableMaterial(cfg.rugFabric, null, onAsyncAssetReady);
  const matCoffeeStone = createConfigurableMaterial(cfg.coffeeTableStone, travertineTex, onAsyncAssetReady);
  const matKitchenWalnut = createConfigurableMaterial(cfg.kitchenWalnut, null, onAsyncAssetReady);
  const matKitchenStone = createConfigurableMaterial(cfg.kitchenCounterStone, null, onAsyncAssetReady);
  const matStreet = createConfigurableMaterial(cfg.streetAsphalt, null, onAsyncAssetReady);

  const matWarmLitWindow = new THREE.MeshStandardMaterial({
    color: '#ffe5bd',
    emissive: '#ffbd73',
    emissiveIntensity: 0.72,
    roughness: 0.25,
    metalness: 0.2,
  });

  const matSoftLitWindow = new THREE.MeshStandardMaterial({
    color: '#889bb8',
    emissive: '#4d658a',
    emissiveIntensity: 0.28,
    roughness: 0.18,
    metalness: 0.65,
  });

  const matBalustradeGlass = new THREE.MeshPhysicalMaterial({
    color: '#b8d1e8',
    transparent: true,
    opacity: 0.24,
    roughness: 0.08,
    metalness: 0.1,
    transmission: 0.55,
    depthWrite: false,
  });

  const matPortalGlass = new THREE.MeshPhysicalMaterial({
    color: '#9bb4cc',
    transparent: true,
    opacity: 0.2,
    roughness: 0.06,
    metalness: 0.2,
    depthWrite: false,
  });

  const matWarmGlowStrip = new THREE.MeshBasicMaterial({
    color: '#ffe1b0',
  });

  const matCityBuilding = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: cityWinTex,
    emissive: '#ffd59c',
    emissiveMap: cityWinTex,
    emissiveIntensity: 0.55,
    roughness: 0.78,
    metalness: 0.15,
  });

  const matSilhouette = new THREE.MeshStandardMaterial({
    color: '#1b2130',
    roughness: 0.9,
    metalness: 0.08,
  });

  // ---------------------------------------------------------------------------
  // 2. НЕБОСВОД (градиент заката / синего часа)
  // ---------------------------------------------------------------------------
  const skyGeo = new THREE.SphereGeometry(260, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(cfg.atmosphere.skyTop) },
      midColor: { value: new THREE.Color(cfg.atmosphere.skyMid) },
      horizonColor: { value: new THREE.Color(cfg.atmosphere.skyHorizon) },
      sunDir: { value: new THREE.Vector3(-0.48, 0.14, -0.86).normalize() },
      sunGlowColor: { value: new THREE.Color('#ffd3a1') },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 sunDir;
      uniform vec3 sunGlowColor;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, -0.15, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(-0.02, 0.26, h));
        col = mix(col, topColor, smoothstep(0.22, 0.78, h));
        float sunAmt = max(dot(dir, sunDir), 0.0);
        col += sunGlowColor * pow(sunAmt, 7.0) * 0.42;
        col += vec3(1.0, 0.88, 0.72) * pow(sunAmt, 42.0) * 0.35;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // ---------------------------------------------------------------------------
  // 3. ОСВЕЩЕНИЕ СЦЕНЫ
  // ---------------------------------------------------------------------------
  const hemiLight = new THREE.HemisphereLight('#8fa8d4', '#4d3b32', 0.95);
  scene.add(hemiLight);

  // Тёплый закатный ключевой свет, подчёркивающий рельеф каменных пилонов башни
  const sunLight = new THREE.DirectionalLight(cfg.atmosphere.sunColor, cfg.atmosphere.sunIntensity);
  sunLight.position.set(-48, 42, 56);
  scene.add(sunLight);

  // Холодный контровой свет с вечернего неба
  const rimLight = new THREE.DirectionalLight('#6b88c4', 0.85);
  rimLight.position.set(36, 52, -32);
  scene.add(rimLight);

  // Тёплое свечение внутри лоджии (создаёт фокусную точку ещё с 0–25% скролла!)
  const loggiaLight = new THREE.PointLight(cfg.atmosphere.interiorWarmLight, 56, 26, 1.45);
  loggiaLight.position.set(0, 30.3, 2.0);
  scene.add(loggiaLight);

  // Тёплый свет гостиной (зона дивана и торшера)
  const livingWarmLight = new THREE.PointLight('#ffd29b', 42, 20, 1.5);
  livingWarmLight.position.set(-3.2, 29.8, -6.4);
  scene.add(livingWarmLight);

  // Тёплый свет над кухонным островом справа
  const kitchenWarmLight = new THREE.PointLight('#ffc784', 44, 18, 1.5);
  kitchenWarmLight.position.set(3.8, 29.6, -7.2);
  scene.add(kitchenWarmLight);

  // Мягкий синий вечерний свет от панорамного окна в глубине комнаты
  const windowBlueFill = new THREE.PointLight('#6492d9', 18, 18, 1.4);
  windowBlueFill.position.set(0, 28.6, -11.2);
  scene.add(windowBlueFill);

  // ---------------------------------------------------------------------------
  // 4. УЛИЦА, БУЛЬВАР И ОКРУЖАЮЩИЙ ГОРОД (0–25% и вид из окна 75–100%)
  // ---------------------------------------------------------------------------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), matStreet);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  scene.add(ground);

  // Архитектурная пешеходная площадь перед башней
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(46, 0.24, 34), matFacadeDark);
  plaza.position.set(0, 0.12, 16);
  scene.add(plaza);

  // Бульварные полосы света на улице (задают масштаб на 0–15%)
  const boulevardStripGeo = new THREE.BoxGeometry(0.18, 0.08, 44);
  for (const xPos of [-11.5, 11.5]) {
    const strip = new THREE.Mesh(boulevardStripGeo, matWarmGlowStrip);
    strip.position.set(xPos, 0.28, 36);
    scene.add(strip);
  }

  // Силуэтные деревья вдоль бульвара (создают параллакс при подъёме камеры 0–25%)
  const treePositions: Array<[number, number, number]> = [
    [-16.5, 0, 46],
    [-19.5, 0, 34],
    [-15.0, 0, 23],
    [16.5, 0, 48],
    [19.5, 0, 35],
    [15.2, 0, 24],
    [-25.0, 0, 52],
    [24.5, 0, 51],
  ];
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.36, 7.5, 7);
  const crownGeo = new THREE.DodecahedronGeometry(3.1, 1);
  const matTree = new THREE.MeshStandardMaterial({
    color: '#181e24',
    roughness: 0.95,
    metalness: 0.0,
  });

  treePositions.forEach(([tx, ty, tz], idx) => {
    const treeGroup = new THREE.Group();
    const scaleH = 0.85 + (idx % 3) * 0.24;
    const trunk = new THREE.Mesh(trunkGeo, matTree);
    trunk.position.y = 3.7 * scaleH;
    trunk.scale.y = scaleH;
    treeGroup.add(trunk);

    const crown1 = new THREE.Mesh(crownGeo, matTree);
    crown1.position.set(0, 7.8 * scaleH, 0);
    crown1.scale.set(1.15, 0.72, 1.15);
    treeGroup.add(crown1);

    const crown2 = new THREE.Mesh(crownGeo, matTree);
    crown2.position.set(idx % 2 === 0 ? 1.2 : -1.2, 9.1 * scaleH, 0.4);
    crown2.scale.set(0.85, 0.6, 0.85);
    treeGroup.add(crown2);

    treeGroup.position.set(tx, ty, tz);
    scene.add(treeGroup);
  });

  // Соседние городские кварталы (слева, справа и дальняя линия горизонта)
  const urbanBlocks: Array<[number, number, number, number, number, boolean]> = [
    // [x, z, w, h, d, hasWindows]
    [-34, 14, 18, 22, 18, true],
    [-54, -4, 22, 34, 22, true],
    [-28, -18, 16, 26, 18, true],
    [34, 16, 19, 25, 18, true],
    [55, -2, 24, 38, 22, true],
    [29, -20, 17, 29, 18, true],
    [-44, 38, 20, 14, 16, false],
    [44, 36, 22, 16, 16, false],
    // Задний панорамный скайлайн (виден сквозь окно гостиной на 75–100%!)
    [-46, -68, 18, 52, 16, true],
    [-24, -76, 16, 62, 16, true],
    [-6, -86, 18, 48, 18, true],
    [14, -72, 16, 66, 16, true],
    [36, -82, 20, 56, 18, true],
    [58, -66, 18, 44, 16, true],
    [-34, -112, 22, 74, 20, true],
    [4, -118, 24, 82, 20, true],
    [42, -114, 22, 70, 20, true],
  ];

  for (const [bx, bz, bw, bh, bd, hasWin] of urbanBlocks) {
    const bMesh = new THREE.Mesh(
      new THREE.BoxGeometry(bw, bh, bd),
      hasWin ? matCityBuilding : matSilhouette
    );
    bMesh.position.set(bx, bh / 2, bz);
    scene.add(bMesh);

    // Тёплый верхний карниз на высотных башнях скайлайна
    if (bh >= 48) {
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(bw + 0.3, 0.45, bd + 0.3),
        matWarmGlowStrip
      );
      cap.position.set(bx, bh - 0.6, bz);
      scene.add(cap);
    }
  }

  // ---------------------------------------------------------------------------
  // 5. ГЛАВНАЯ ЖИЛАЯ БАШНЯ «КРОНА»
  //    Габариты: x ∈ [-10, +10], z ∈ [-12, +4], y ∈ [0, 74]
  //    Проём целевой лоджии: y ∈ [26.0, 31.2], x ∈ [-4.4, +4.4], z ∈ [-0.4, +4.5]
  // ---------------------------------------------------------------------------
  const towerGroup = new THREE.Group();
  scene.add(towerGroup);

  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material
  ) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };

  // --- Подиум башни (y = 0..6.4) ---
  addBox(towerGroup, 23.6, 6.4, 18.4, 0, 3.2, -3.6, matFacadeDark);
  // Тёплый световой вестибюль на уровне улицы
  addBox(towerGroup, 11.0, 4.6, 0.3, 0, 2.5, 5.65, matWarmLitWindow);
  addBox(towerGroup, 12.6, 0.55, 2.4, 0, 5.1, 6.3, matBronze);

  // --- Тело башни НИЖЕ этажа лоджии (y = 6.4..25.5) ---
  addBox(towerGroup, 20.0, 19.1, 15.6, 0, 15.95, -4.0, matFacadeGlass);

  // --- Тело башни ВЫШЕ этажа лоджии (y = 31.5..62.0) ---
  addBox(towerGroup, 20.0, 30.5, 15.6, 0, 46.75, -4.0, matFacadeGlass);

  // --- Ступенчатая архитектурная корона (y = 62.0..73.5) ---
  addBox(towerGroup, 16.4, 8.0, 13.0, 0, 66.0, -4.4, matFacadeStone);
  addBox(towerGroup, 12.8, 3.2, 10.4, 0, 71.6, -4.6, matBronze);
  // Светящийся венец короны
  addBox(towerGroup, 13.4, 0.55, 10.9, 0, 70.1, -4.6, matWarmGlowStrip);

  // --- Боковые крылья на уровне этажа лоджии (y = 25.5..31.5), оставляют центр открытым! ---
  // Левое глухое крыло (x ∈ [-10, -7.4])
  addBox(towerGroup, 2.6, 6.0, 16.0, -8.7, 28.5, -4.0, matFacadeStone);
  // Правое глухое крыло (x ∈ [+7.4, +10])
  addBox(towerGroup, 2.6, 6.0, 16.0, 8.7, 28.5, -4.0, matFacadeStone);
  // Передние простенки слева и справа от проёма лоджии (x ∈ [-7.4, -4.4] и [+4.4, +7.4])
  addBox(towerGroup, 3.0, 6.0, 4.8, -5.9, 28.5, 1.8, matFacadeStone);
  addBox(towerGroup, 3.0, 6.0, 4.8, 5.9, 28.5, 1.8, matFacadeStone);

  // --- Вертикальные каменные пилоны главного фасада (z = +4.15) ---
  // Центральные пилоны x = ±4.65 обрамляют проём лоджии на всю высоту башни!
  const pierXs = [-9.65, -7.25, -4.65, 4.65, 7.25, 9.65];
  for (const px of pierXs) {
    const isMainFrame = Math.abs(px) === 4.65;
    addBox(
      towerGroup,
      isMainFrame ? 0.95 : 0.72,
      56.2,
      isMainFrame ? 1.45 : 1.05,
      px,
      34.3,
      4.15,
      matFacadeStone
    );
  }

  // --- Горизонтальные межэтажные пояса и тёплые окна на остальных этажах ---
  const floorLevels = [
    9.4, 12.6, 15.8, 19.0, 22.2, 25.4,
    // y=26.0..31.2 — сквозная двухуровневая лоджия (перекрытий нет!)
    31.5, 34.8, 38.0, 41.2, 44.4, 47.6, 50.8, 54.0, 57.2, 60.4,
  ];
  for (const fy of floorLevels) {
    const isLoggiaEdge = fy === 25.4 || fy === 31.5;
    addBox(
      towerGroup,
      20.8,
      isLoggiaEdge ? 0.78 : 0.48,
      isLoggiaEdge ? 1.55 : 1.05,
      0,
      fy,
      4.1,
      matFacadeStone
    );

    // Боковые рёбра для глубины силуэта
    addBox(towerGroup, 0.55, 0.42, 16.4, -10.1, fy, -4.0, matFacadeDark);
    addBox(towerGroup, 0.55, 0.42, 16.4, 10.1, fy, -4.0, matFacadeDark);
  }

  // Тёплые и холодные окна на этажах выше и ниже целевой лоджии
  const windowBandYs = [
    11.0, 14.2, 17.4, 20.6, 23.8,
    33.2, 36.4, 39.6, 42.8, 46.0, 49.2, 52.4, 55.6, 58.8,
  ];
  const bayRanges: Array<[number, number]> = [
    [-8.45, 2.0],
    [-5.95, 2.0],
    [0.0, 7.6],
    [5.95, 2.0],
    [8.45, 2.0],
  ];

  windowBandYs.forEach((wy, rowIdx) => {
    bayRanges.forEach(([bx, bw], colIdx) => {
      const hash = (rowIdx * 7 + colIdx * 13) % 5;
      const isLit = hash === 0 || hash === 2;
      addBox(
        towerGroup,
        bw,
        2.35,
        0.16,
        bx,
        wy,
        3.88,
        isLit ? matWarmLitWindow : matSoftLitWindow
      );

      // Тонкие бронзовые импосты остекления
      if (bw > 4) {
        for (const mx of [-2.2, 0, 2.2]) {
          addBox(towerGroup, 0.1, 2.55, 0.24, bx + mx, wy, 3.96, matBronze);
        }
      }
    });
  });

  // ---------------------------------------------------------------------------
  // 6. СКВОЗНАЯ ДВУХУРОВНЕВАЯ ЛОДЖИЯ (50–75% пролёт через проём)
  //    x ∈ [-4.4, +4.4], y ∈ [26.0, 31.2], z ∈ [-0.4, +4.5]
  // ---------------------------------------------------------------------------
  const loggiaGroup = new THREE.Group();
  scene.add(loggiaGroup);

  // Каменный настил пола лоджии
  addBox(loggiaGroup, 8.9, 0.4, 5.1, 0, 25.8, 2.15, matLoggiaDeck);
  // Тёплый кедровый потолок лоджии (виден сверху при проходе сквозь проём)
  addBox(loggiaGroup, 8.8, 0.25, 5.0, 0, 31.12, 2.1, matLoggiaWood);
  // Боковые тёплые деревянные откосы лоджии
  addBox(loggiaGroup, 0.22, 5.1, 4.9, -4.3, 28.55, 2.05, matLoggiaWood);
  addBox(loggiaGroup, 0.22, 5.1, 4.9, 4.3, 28.55, 2.05, matLoggiaWood);

  // Скрытая линейная подсветка по периметру потолка лоджии
  addBox(loggiaGroup, 8.0, 0.08, 0.12, 0, 30.96, 4.15, matWarmGlowStrip);
  addBox(loggiaGroup, 0.1, 0.08, 4.3, -4.05, 30.96, 2.0, matWarmGlowStrip);
  addBox(loggiaGroup, 0.1, 0.08, 4.3, 4.05, 30.96, 2.0, matWarmGlowStrip);

  // Прозрачное стеклянное ограждение на краю лоджии (z = +4.18, y = 26.0..27.15)
  addBox(loggiaGroup, 8.4, 1.12, 0.06, 0, 26.58, 4.18, matBalustradeGlass);
  // Бронзовый поручень сверху ограждения и стойки по краям
  addBox(loggiaGroup, 8.5, 0.07, 0.11, 0, 27.17, 4.18, matBronze);
  addBox(loggiaGroup, 8.5, 0.1, 0.14, 0, 26.05, 4.18, matBronze);
  for (const sx of [-4.15, -2.15, 2.15, 4.15]) {
    addBox(loggiaGroup, 0.06, 1.15, 0.08, sx, 26.6, 4.18, matBronze);
  }

  // Архитектурные кресла и кашпо по бокам террасы (центр x ∈ [-2.3, +2.3] свободен!)
  for (const side of [-1, 1]) {
    const cx = side * 3.15;
    // Низкое террасное кресло
    addBox(loggiaGroup, 1.05, 0.28, 1.0, cx, 26.28, 2.15, matKitchenWalnut);
    addBox(loggiaGroup, 0.96, 0.2, 0.92, cx, 26.5, 2.15, matSofa);
    addBox(loggiaGroup, 0.22, 0.56, 0.92, cx + side * 0.38, 26.82, 2.15, matSofa);

    // Кашпо с декоративными злаками ближе к перилам
    addBox(loggiaGroup, 0.65, 0.52, 0.65, side * 3.55, 26.26, 3.45, matBronze);
    const plant = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.85, 7), matTree);
    plant.position.set(side * 3.55, 26.88, 3.45);
    loggiaGroup.add(plant);
  }

  // Раздвижной бронзово-стеклянный портал на границе лоджии и гостиной (z = -0.4)
  // Верхняя и нижняя направляющие
  addBox(loggiaGroup, 8.8, 0.22, 0.28, 0, 30.88, -0.4, matBronze);
  addBox(loggiaGroup, 8.8, 0.06, 0.24, 0, 26.03, -0.4, matBronze);
  // Раздвинутые в стороны створки (оставляют чистый центральный проём шириной 6.2 м!)
  for (const side of [-1, 1]) {
    const px = side * 3.72;
    addBox(loggiaGroup, 1.25, 4.76, 0.06, px, 28.44, -0.4, matPortalGlass);
    // Тонкая бронзовая рама створки
    addBox(loggiaGroup, 0.08, 4.8, 0.14, side * 3.1, 28.44, -0.4, matBronze);
    addBox(loggiaGroup, 0.08, 4.8, 0.14, side * 4.32, 28.44, -0.4, matBronze);
  }

  // ---------------------------------------------------------------------------
  // 7. ИНТЕРЬЕР РЕЗИДЕНЦИИ (75–100% раскрытие)
  //    x ∈ [-7.4, +7.4], y ∈ [26.0, 30.8], z ∈ [-12.0, -0.4]
  // ---------------------------------------------------------------------------
  const interiorGroup = new THREE.Group();
  scene.add(interiorGroup);

  // Широкоформатный дубовый пол
  addBox(interiorGroup, 14.8, 0.36, 11.8, 0, 25.82, -6.2, matInteriorFloor);
  // Потолок с теневой нишей по периметру
  addBox(interiorGroup, 14.8, 0.36, 11.8, 0, 30.98, -6.2, matCeiling);
  // Линейные скрытые светильники потолка
  addBox(interiorGroup, 0.12, 0.05, 10.6, -7.1, 30.77, -6.2, matWarmGlowStrip);
  addBox(interiorGroup, 0.12, 0.05, 10.6, 7.1, 30.77, -6.2, matWarmGlowStrip);
  addBox(interiorGroup, 12.8, 0.05, 0.12, 0, 30.77, -11.4, matWarmGlowStrip);

  // Левая стена: архитектурные рифлёные дубовые панели + светлая штукатурка
  addBox(interiorGroup, 0.24, 4.9, 11.6, -7.32, 28.4, -6.2, matPlaster);
  addBox(interiorGroup, 0.14, 4.78, 5.4, -7.14, 28.4, -3.5, matFlutedOak);

  // Правая стена (за кухней)
  addBox(interiorGroup, 0.24, 4.9, 11.6, 7.32, 28.4, -6.2, matPlaster);

  // --- ЛЕВАЯ ЗОНА ГОСТИНОЙ: ковёр, диван, каменный столик, картины, торшер ---
  // Большой фактурный ковёр
  addBox(interiorGroup, 6.2, 0.035, 5.6, -2.5, 26.02, -7.1, matRug);

  // Диван букле вдоль левой стены (обращён к центру и окну)
  // Основание из ореха
  addBox(interiorGroup, 1.65, 0.18, 4.4, -5.25, 26.12, -7.1, matKitchenWalnut);
  // Сиденье
  addBox(interiorGroup, 1.58, 0.36, 4.3, -5.22, 26.38, -7.1, matSofa);
  // Спинка
  addBox(interiorGroup, 0.34, 0.72, 4.3, -5.88, 26.78, -7.1, matSofa);
  // Подлокотники
  addBox(interiorGroup, 1.58, 0.52, 0.32, -5.22, 26.64, -4.96, matSofa);
  addBox(interiorGroup, 1.58, 0.52, 0.32, -5.22, 26.64, -9.24, matSofa);
  // Шезлонг-оттоманка (выходит вперёд у дальнего края дивана)
  addBox(interiorGroup, 1.4, 0.34, 1.35, -3.95, 26.36, -8.55, matSofa);
  // Акцентные подушки
  const matPillow = new THREE.MeshStandardMaterial({ color: '#9c7858', roughness: 0.9 });
  addBox(interiorGroup, 0.24, 0.42, 0.52, -5.56, 26.74, -5.85, matPillow);
  addBox(interiorGroup, 0.24, 0.42, 0.52, -5.56, 26.74, -8.1, matPillow);

  // Монолитный журнальный стол из травертина в центре гостиной
  addBox(interiorGroup, 1.45, 0.34, 2.25, -2.25, 26.2, -6.95, matCoffeeStone);
  // Декор на столе: керамическая ваза и архитектурный альбом
  const vase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.18, 0.42, 16),
    new THREE.MeshStandardMaterial({ color: '#473c35', roughness: 0.65 })
  );
  vase.position.set(-2.15, 26.58, -6.55);
  interiorGroup.add(vase);
  addBox(
    interiorGroup,
    0.42,
    0.06,
    0.56,
    -2.32,
    26.4,
    -7.42,
    new THREE.MeshStandardMaterial({ color: '#262321', roughness: 0.7 })
  );

  // Два крупных минималистичных полотна в тонкой бронзовой раме на левой стене
  for (const [az, aw] of [
    [-7.1, 1.7],
    [-9.1, 1.35],
  ]) {
    addBox(interiorGroup, 0.06, 2.05, aw + 0.1, -7.16, 28.5, az, matBronze);
    addBox(
      interiorGroup,
      0.07,
      1.92,
      aw - 0.04,
      -7.14,
      28.5,
      az,
      new THREE.MeshStandardMaterial({ color: '#d8cfc2', roughness: 0.92 })
    );
    addBox(
      interiorGroup,
      0.08,
      0.95,
      aw * 0.52,
      -7.12,
      28.35,
      az,
      new THREE.MeshStandardMaterial({ color: '#8a725a', roughness: 0.88 })
    );
  }

  // Скульптурный торшер с тёплым матовым шаром в углу гостиной
  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.85, 10), matBronze);
  lampStem.position.set(-5.95, 26.95, -10.1);
  interiorGroup.add(lampStem);
  const lampOrb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 18), matWarmGlowStrip);
  lampOrb.position.set(-5.95, 27.95, -10.1);
  interiorGroup.add(lampOrb);

  // --- ПРАВАЯ ЗОНА: КУХНЯ ИЗ ОРЕХА, ОСТРОВ ИЗ ТЁМНОГО КАМНЯ И БАРНЫЕ СТУЛЬЯ ---
  // Высокие шкафы вдоль правой стены
  addBox(interiorGroup, 0.95, 4.5, 6.8, 6.72, 28.25, -7.5, matKitchenWalnut);
  // Тёплая подсвеченная ниша в шкафах (архитектурный акцент как в референсе)
  addBox(interiorGroup, 0.65, 1.85, 3.6, 6.45, 28.15, -7.5, matFlutedOak);
  addBox(interiorGroup, 0.08, 0.08, 3.45, 6.26, 29.02, -7.5, matWarmGlowStrip);
  addBox(interiorGroup, 0.42, 0.06, 3.5, 6.42, 28.18, -7.5, matKitchenWalnut);

  // Кухонный остров с каменной столешницей и тёплой подсветкой цоколя
  addBox(interiorGroup, 1.45, 1.0, 4.3, 3.65, 26.52, -7.55, matKitchenWalnut);
  addBox(interiorGroup, 1.62, 0.1, 4.46, 3.65, 27.06, -7.55, matKitchenStone);
  addBox(interiorGroup, 0.08, 0.08, 4.1, 2.9, 26.1, -7.55, matWarmGlowStrip);

  // Подвесной линейный бронзовый светильник над островом
  addBox(interiorGroup, 0.12, 0.08, 3.2, 3.65, 29.35, -7.55, matBronze);
  addBox(interiorGroup, 0.07, 0.04, 3.1, 3.65, 29.31, -7.55, matWarmGlowStrip);
  for (const rz of [-8.8, -6.3]) {
    addBox(interiorGroup, 0.025, 1.45, 0.025, 3.65, 30.1, rz, matBronze);
  }

  // Три барных стула у острова
  for (const sz of [-6.35, -7.55, -8.75]) {
    addBox(interiorGroup, 0.44, 0.08, 0.44, 2.45, 26.74, sz, matKitchenStone);
    const stoolLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.7, 10), matBronze);
    stoolLeg.position.set(2.45, 26.36, sz);
    interiorGroup.add(stoolLeg);
  }

  // --- ДАЛЬНЯЯ СТЕНА (z = -12.0): ПАНОРАМНОЕ ОКНО НА ВЕЧЕРНИЙ ГОРОД ---
  // Простенки слева, справа, верхняя перемычка и подоконный борт
  addBox(interiorGroup, 1.1, 4.8, 0.45, -6.85, 28.4, -12.0, matFacadeStone);
  addBox(interiorGroup, 1.1, 4.8, 0.45, 6.85, 28.4, -12.0, matFacadeStone);
  addBox(interiorGroup, 14.8, 0.42, 0.45, 0, 30.65, -12.0, matFacadeStone);
  addBox(interiorGroup, 14.8, 0.36, 0.45, 0, 26.18, -12.0, matFacadeStone);

  // Тонкие бронзовые рамы панорамного окна (вид на синий скайлайн остаётся чистым)
  for (const mx of [-4.2, -1.4, 1.4, 4.2]) {
    addBox(interiorGroup, 0.08, 4.2, 0.18, mx, 28.42, -12.0, matBronze);
  }
  addBox(interiorGroup, 12.6, 4.15, 0.04, 0, 28.42, -12.0, matPortalGlass);

  // Мягкие портьеры по краям панорамного окна
  const matCurtain = new THREE.MeshStandardMaterial({ color: '#d5cbbd', roughness: 0.94 });
  addBox(interiorGroup, 0.65, 4.45, 0.25, -6.05, 28.42, -11.68, matCurtain);
  addBox(interiorGroup, 0.65, 4.45, 0.25, 6.05, 28.42, -11.68, matCurtain);

  return scene;
}
