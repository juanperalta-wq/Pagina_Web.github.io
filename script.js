'use strict';

/* ============================================================
   Y3st — INTERACTION & RENDER SYSTEMS
   ------------------------------------------------------------
   1. State & helpers
   2. Three.js topographic scene
   3. HUD (scroll, coordinates)
   4. Project filters & modal
   5. GSAP entrance / Slow-UP
   ============================================================ */

/* ------------------------------------------------------------
   1. STATE & HELPERS
   ------------------------------------------------------------ */

const state = {
  grid: 90,
  lang: 'es',
  filter: 'all',
  scroll: 0,
  scrollTarget: 0
};

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(pointer: fine)').matches;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const lerp = (a, b, t) => a + (b - a) * t;

const dom = {
  scrollProgress: document.getElementById('scrollProgress'),
  coordX: document.getElementById('coordX'),
  coordY: document.getElementById('coordY'),
  coordZ: document.getElementById('coordZ'),
  modal: document.getElementById('project-modal'),
  modalBody: document.getElementById('modal-body')
};

/* ------------------------------------------------------------
   1A. HARDWARE QUALITY TIER
   Keeps the same look, but scales background cost per device.
   ------------------------------------------------------------ */

function detectRendererInfo() {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false })
      || canvas.getContext('experimental-webgl');
    if (!gl) return { gpu: '', software: true };
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL) || '') : '';
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return { gpu: gpu, software: /swiftshader|llvmpipe|software|basic render/i.test(gpu) };
  } catch (error) {
    return { gpu: '', software: true };
  }
}

function detectQuality() {
  const cores = navigator.hardwareConcurrency || 0;
  const memory = navigator.deviceMemory || 0;
  const renderer = detectRendererInfo();
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const compact = window.innerWidth < 1024;
  const mobile = coarse || compact;
  const software = renderer.software;

  const weak = software
    || /uhd graphics|hd graphics|iris|swiftshader|llvmpipe/i.test(renderer.gpu)
    || (cores > 0 && cores <= 4)
    || (memory > 0 && memory <= 4)
    || mobile;

  return weak
    ? {
      tier: 'low',
      software,
      dpr: 1,
      grid: software ? 48 : 56,
      particles: software ? 48 : 72,
      dust: 0
    }
    : { tier: 'high', software: false, dpr: 1.5, grid: 84, particles: 140, dust: 64 };
}

const quality = detectQuality();
document.documentElement.classList.add('perf-' + quality.tier);
state.grid = quality.grid;

/* ------------------------------------------------------------
   1B. LANGUAGE / I18N
   ------------------------------------------------------------ */

const translations = {
  es: {
    'meta.title': 'Y3st — Ingeniero de Videojuegos y Simulaciones',
    'meta.description': 'Portafolio de desarrollo de videojuegos con Unity y Unreal Engine, simulaciones en tiempo real, C#, gráficos 3D y experiencias VR.',

    'a11y.skip': 'Ir al contenido',
    'a11y.logo': 'Y3st, inicio',
    'a11y.mainNav': 'Navegación principal',
    'a11y.filters': 'Filtrar proyectos por categoría',
    'a11y.closeModal': 'Cerrar ficha técnica',
    'a11y.langToggle': 'Idioma actual: español. Cambiar a inglés',
    'a11y.langToggleTitle': 'Cambiar a inglés',

    'nav.projects': 'Proyectos',
    'nav.stack': 'Stack',
    'nav.contact': 'Contacto',

    'hero.badge': 'Disponible para nuevos proyectos',
    'hero.title1': 'Ingeniería de',
    'hero.title2': 'mundos',
    'hero.title3': 'interactivos.',
    'hero.subtitle': 'Juegos y simulaciones en tiempo real. Mecánicas de gameplay, física y entornos 3D construidos con Unity, Unreal Engine y C#.',
    'hero.explore': 'Ver proyectos',

    'projects.title': 'Proyectos',
    'projects.titleAccent': 'Destacados',
    'projects.desc': 'Sistemas jugables, tecnología de render y simulaciones de alto rendimiento construidas para producción.',
    'projects.entries': 'ENTRADAS',
    'projects.empty': 'No hay proyectos en la biblioteca todavía. Añade entradas en projects.json.',

    'filter.all': 'Todos',

    'card.viewSheet': 'Ver Ficha Técnica',

    'stack.title': 'Stack',
    'stack.titleAccent': 'Técnico',
    'stack.desc': 'Stack de desarrollo centrado en Unity, Unreal Engine y C# para crear videojuegos y simulaciones en tiempo real.',
    'stack.engines': 'Motores',
    'stack.programming': 'Lenguaje',
    'stack.areas': 'Áreas de desarrollo',
    'stack.areaPlay': 'Gameplay',
    'stack.areaSystems': 'Sistemas interactivos',
    'stack.areaSim': 'Simulación en tiempo real',

    'contact.title': '¿Construimos el próximo',
    'contact.titleAccent': 'mundo virtual?',
    'contact.desc': 'Disponible para estudios de videojuegos, proyectos de simulación industrial, VR/AR y desarrollo técnico.',

    'modal.title': 'Ficha técnica',
    'modal.challenge': 'Reto Técnico',
    'modal.solution': 'Arquitectura & Solución',
    'modal.result': 'RESULTADO / TELEMETRÍA',
    'modal.trailer': 'Tráiler de gameplay',
    'modal.trailerTag': 'TRÁILER // TIEMPO REAL',
    'modal.overview': 'Descripción general',
    'modal.facts': 'Ficha del juego',
    'modal.features': 'Sistemas clave',
    'modal.techSheet': 'Ficha técnica',
    'modal.gallery': 'Capturas',
    'modal.shots': 'CAPTURAS',
    'modal.deepDive': 'Detrás del prototipo',
    'modal.videoFallback': 'Tu navegador no puede reproducir este vídeo.',
    'modal.downloadVideo': 'Descargar tráiler',

    'lang.switched': 'Idioma cambiado a español.'
  },

  en: {
    'meta.title': 'Y3st — Game Dev & Simulation Engineer',
    'meta.description': 'Game development portfolio with Unity and Unreal Engine, real-time simulation, C#, 3D graphics and VR experience.',

    'a11y.skip': 'Skip to content',
    'a11y.logo': 'Y3st, home',
    'a11y.mainNav': 'Main navigation',
    'a11y.filters': 'Filter projects by category',
    'a11y.closeModal': 'Close tech sheet',
    'a11y.langToggle': 'Current language: English. Switch to Spanish',
    'a11y.langToggleTitle': 'Switch to Spanish',

    'nav.projects': 'Projects',
    'nav.stack': 'Stack',
    'nav.contact': 'Contact',

    'hero.badge': 'Available for new projects',
    'hero.title1': 'Engineering',
    'hero.title2': 'interactive',
    'hero.title3': 'worlds.',
    'hero.subtitle': 'Games and real-time simulations. Gameplay mechanics, physics and 3D environments built with Unity, Unreal Engine and C#.',
    'hero.explore': 'View projects',

    'projects.title': 'Featured',
    'projects.titleAccent': 'Projects',
    'projects.desc': 'Gameplay systems, rendering technology and high-performance simulations built for production.',
    'projects.entries': 'ENTRIES',
    'projects.empty': 'No projects in the library yet. Add entries to projects.json.',

    'filter.all': 'All',

    'card.viewSheet': 'View Tech Sheet',

    'stack.title': 'Tech',
    'stack.titleAccent': 'Stack',
    'stack.desc': 'Development stack focused on Unity, Unreal Engine and C# for building games and real-time simulations.',
    'stack.engines': 'Engines',
    'stack.programming': 'Language',
    'stack.areas': 'Development Areas',
    'stack.areaPlay': 'Gameplay',
    'stack.areaSystems': 'Interactive Systems',
    'stack.areaSim': 'Real-Time Simulation',

    'contact.title': 'Shall we build the next',
    'contact.titleAccent': 'virtual world?',
    'contact.desc': 'Available for game studios, industrial simulation projects, VR/AR and technical development.',

    'modal.title': 'Tech Sheet',
    'modal.challenge': 'Technical Challenge',
    'modal.solution': 'Architecture & Solution',
    'modal.result': 'RESULT / TELEMETRY',
    'modal.trailer': 'Gameplay trailer',
    'modal.trailerTag': 'TRAILER // REALTIME',
    'modal.overview': 'Overview',
    'modal.facts': 'Game facts',
    'modal.features': 'Key systems',
    'modal.techSheet': 'Tech sheet',
    'modal.gallery': 'Screenshots',
    'modal.shots': 'SHOTS',
    'modal.deepDive': 'Behind the prototype',
    'modal.videoFallback': 'Your browser cannot play this video.',
    'modal.downloadVideo': 'Download trailer',

    'lang.switched': 'Language switched to English.'
  }
};

const LANG_STORAGE_KEY = 'y3st.lang';
let currentModalId = null;
let cardRevealsReady = false;

function t(key, lang) {
  const dictionary = translations[lang || state.lang] || translations.es;
  const value = dictionary[key];
  return typeof value === 'string' ? value : (translations.es[key] || '');
}

function readStoredLang() {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    return saved === 'en' || saved === 'es' ? saved : null;
  } catch (error) {
    return null;
  }
}

function applyStaticTranslations(lang) {
  document.querySelectorAll('[data-i18n]').forEach((element) => {
    const value = translations[lang][element.dataset.i18n];
    if (typeof value === 'string') element.textContent = value;
  });

  document.querySelectorAll('[data-i18n-aria]').forEach((element) => {
    const value = translations[lang][element.dataset.i18nAria];
    if (typeof value === 'string') element.setAttribute('aria-label', value);
  });

  const heroTitle = document.getElementById('heroTitle');
  if (heroTitle) {
    const label = heroTitle.textContent.replace(/\s+/g, ' ').trim();
    if (label) heroTitle.setAttribute('aria-label', label);
  }
}

function updateLanguageMetadata(lang) {
  document.title = t('meta.title', lang);
  const description = document.querySelector('meta[name="description"]');
  if (description) description.setAttribute('content', t('meta.description', lang));
}

function updateLanguageToggle(lang) {
  const toggle = document.getElementById('langToggle');
  if (!toggle) return;

  const label = t('a11y.langToggle', lang);
  toggle.setAttribute('aria-label', label);
  toggle.setAttribute('title', t('a11y.langToggleTitle', lang));
  toggle.setAttribute('aria-pressed', String(lang === 'en'));

  toggle.querySelectorAll('.lang-opt').forEach((option) => {
    option.classList.toggle('is-active', option.dataset.lang === lang);
  });
}

function announceLanguage(lang) {
  const status = document.getElementById('langStatus');
  if (status) status.textContent = t('lang.switched', lang);
}

function applyLanguage(lang, options) {
  const next = translations[lang] ? lang : 'es';
  const announce = !options || options.announce !== false;

  state.lang = next;

  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, next);
  } catch (error) {
    /* Storage unavailable: language still applies for this session. */
  }

  document.documentElement.lang = next;
  applyStaticTranslations(next);
  updateLanguageMetadata(next);
  updateLanguageToggle(next);
  updateProjectCardsLanguage();

  if (currentModalId && dom.modal && dom.modal.classList.contains('open')) {
    renderModal(currentModalId, { autoplay: false, restoreMedia: true });
  }

  if (announce) announceLanguage(next);
}

function initI18n() {
  const toggle = document.getElementById('langToggle');
  const initial = readStoredLang() || 'es';

  applyLanguage(initial, { announce: false });

  if (toggle) {
    toggle.addEventListener('click', () => {
      applyLanguage(state.lang === 'es' ? 'en' : 'es');
    });
  }
}

/* ------------------------------------------------------------
   2. THREE.JS TOPOGRAPHIC SCENE
   ------------------------------------------------------------ */

const three = {
  ready: false,
  scene: null,
  camera: null,
  renderer: null,
  mesh: null,
  geo: null,
  base: null,
  wireMat: null,
  particles: null,
  dust: null,
  cyanLight: null,
  violetLight: null,
  time: 0,
  lastNow: 0,
  lastRender: 0,
  rafId: 0,
  running: false,
  suspended: false,
  pointerX: 0,
  pointerY: 0,
  targetPointerX: 0,
  targetPointerY: 0,
  pointerAmount: 0,
  pointerTargetAmount: 0,
  scroll: 0
};

const TERRAIN_SIZE = 52;
const WAVE_AMPLITUDE = 0.8;
const WAVE_SPEED = 1;
const FRAME_INTERVAL = 1000 / 30;
const FRAME_TOLERANCE = 2;

function buildTerrainGeometry(segments) {
  const geo = new THREE.PlaneGeometry(TERRAIN_SIZE, TERRAIN_SIZE, segments, segments);
  geo.rotateX(-Math.PI / 2);

  const position = geo.attributes.position;
  const count = position.count;
  const base = new Float32Array(count * 2);
  const colors = new Float32Array(count * 3);
  const near = new THREE.Color(0x00f0ff);
  const far = new THREE.Color(0x7000ff);
  const mixed = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);

    base[i * 2] = x;
    base[i * 2 + 1] = z;

    const depth = 1 - (z + TERRAIN_SIZE / 2) / TERRAIN_SIZE;
    const t = clamp(depth * 0.86 + 0.08 + (x / TERRAIN_SIZE) * 0.12, 0, 1);
    mixed.copy(near).lerp(far, t);

    colors[i * 3] = mixed.r;
    colors[i * 3 + 1] = mixed.g;
    colors[i * 3 + 2] = mixed.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.userData.base = base;
  return geo;
}

function makePoints(count, color, size, spread, depthOffset) {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * spread;
    positions[i * 3 + 1] = Math.random() * 15 + 1.2;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 54 - 8 + depthOffset;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    color: color,
    size: size,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true
  });
  return new THREE.Points(geo, mat);
}

function initThree() {
  const canvas = document.getElementById('sim-canvas');

  if (reducedMotion) {
    enableStaticScene('reduced-motion');
    bootBar.settle('scene');
    return;
  }

  if (!window.THREE) {
    enableStaticScene('no-three');
    bootBar.settle('scene');
    return;
  }

  if (!canvas) {
    enableStaticScene('no-canvas');
    bootBar.settle('scene');
    return;
  }

  try {
    const renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: quality.tier !== 'low',
      alpha: true,
      powerPreference: 'high-performance'
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality.dpr));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0);
    if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x04070c, 0.019);

    const camera = new THREE.PerspectiveCamera(
      52,
      window.innerWidth / window.innerHeight,
      0.1,
      200
    );
    camera.position.set(0, 8.4, 16.5);
    camera.lookAt(0, -1.4, -8);

    scene.add(new THREE.AmbientLight(0x0b2233, 1.4));
    const hemisphere = new THREE.HemisphereLight(0x00f0ff, 0x1c0035, 1.1);
    scene.add(hemisphere);

    const cyanLight = new THREE.PointLight(0x00f0ff, 60, 70, 2);
    cyanLight.position.set(-10, 7, 4);
    scene.add(cyanLight);

    const violetLight = new THREE.PointLight(0x7000ff, 78, 80, 2);
    violetLight.position.set(11, 9, -8);
    scene.add(violetLight);

    const direction = new THREE.DirectionalLight(0x8fdcff, 1.35);
    direction.position.set(-6, 14, 7);
    scene.add(direction);

    const geo = buildTerrainGeometry(state.grid);

    const wireMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      wireframe: true,
      transparent: true,
      opacity: 0.38,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false
    });

    const mesh = new THREE.Mesh(geo, wireMat);
    mesh.frustumCulled = false;
    scene.add(mesh);

    const particles = makePoints(quality.particles, 0x7df9ff, 0.075, 52, 0);
    const dust = quality.dust > 0 ? makePoints(quality.dust, 0x9d7bff, 0.1, 58, 6) : null;
    scene.add(particles);
    if (dust) scene.add(dust);

    three.scene = scene;
    three.camera = camera;
    three.renderer = renderer;
    three.mesh = mesh;
    three.geo = geo;
    three.base = geo.userData.base;
    three.wireMat = wireMat;
    three.particles = particles;
    three.dust = dust;
    three.cyanLight = cyanLight;
    three.violetLight = violetLight;
    three.ready = true;

    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onResize, { passive: true });
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      console.warn('[Y3st] WebGL context lost. Switching to the static backdrop.');
      enableStaticScene('context-lost');
    }, false);

    bootBar.settle('scene');
    startSceneLoop();
  } catch (error) {
    console.warn('[Y3st] WebGL scene unavailable:', error);
    enableStaticScene('webgl-error');
    bootBar.settle('scene');
  }
}

function enableStaticScene(reason) {
  stopSceneLoop();
  three.ready = false;
  document.documentElement.classList.add('scene-static');
  if (reason) document.documentElement.dataset.scene = reason;
}

function startSceneLoop() {
  if (!three.ready || three.running || three.suspended || document.hidden) return;
  three.running = true;
  three.lastNow = 0;
  three.lastRender = 0;
  three.rafId = window.requestAnimationFrame(animateScene);
}

function stopSceneLoop() {
  three.running = false;
  if (three.rafId) {
    window.cancelAnimationFrame(three.rafId);
    three.rafId = 0;
  }
  three.lastNow = 0;
  three.lastRender = 0;
}

function pauseScene() {
  three.suspended = true;
  stopSceneLoop();
}

function resumeScene() {
  three.suspended = false;
  startSceneLoop();
}

function initSceneLifecycle() {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopSceneLoop();
    } else if (three.ready && !three.suspended) {
      startSceneLoop();
    }
  });
}

function onResize() {
  if (!three.ready) return;
  const width = window.innerWidth;
  const height = window.innerHeight;
  three.camera.aspect = width / height;
  three.camera.updateProjectionMatrix();
  three.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality.dpr));
  three.renderer.setSize(width, height);
}

function updateTerrain() {
  if (!three.ready) return;
  const position = three.geo.attributes.position;
  const base = three.base;
  const count = position.count;
  const t = three.time;
  const amplitude = WAVE_AMPLITUDE;

  const mouseX = three.pointerX * 26;
  const mouseZ = -3 + three.pointerY * 16;
  const influence = three.pointerAmount;

  for (let i = 0; i < count; i++) {
    const x = base[i * 2];
    const z = base[i * 2 + 1];

    let y =
      Math.sin(x * 0.33 + t * 1.15) * 0.52 +
      Math.cos(z * 0.26 - t * 0.85) * 0.42 +
      Math.sin((x + z) * 0.17 + t * 0.68) * 0.3;

    if (influence > 0.001) {
      const dx = x - mouseX;
      const dz = z - mouseZ;
      const distanceSq = dx * dx + dz * dz;
      y += Math.exp(-distanceSq * 0.012) * influence * Math.sin(distanceSq * 0.25 - t * 2.2) * 1.1;
    }

    position.setY(i, y * amplitude - 1.4);
  }

  position.needsUpdate = true;
}

function animateScene(now) {
  if (!three.running) return;
  three.rafId = window.requestAnimationFrame(animateScene);

  if (!three.ready || document.hidden || three.suspended) return;
  if (three.lastRender && now - three.lastRender < FRAME_INTERVAL - FRAME_TOLERANCE) return;

  const delta = three.lastNow ? Math.min((now - three.lastNow) / 1000, 0.06) : 0.016;
  three.lastNow = now;
  three.lastRender = now;

  three.time += delta * WAVE_SPEED;

  three.pointerX = lerp(three.pointerX, three.targetPointerX, 0.09);
  three.pointerY = lerp(three.pointerY, three.targetPointerY, 0.09);
  three.pointerAmount = lerp(three.pointerAmount, three.pointerTargetAmount, 0.07);
  three.scroll = lerp(three.scroll, state.scrollTarget, 0.1);

  updateTerrain();

  const camera = three.camera;
  const idleX = Math.sin(three.time * 0.11) * 0.35;
  camera.position.x = three.pointerX * 1.5 + idleX;
  camera.position.y = 8.4 - three.pointerY * 0.85 + three.scroll * 3;
  camera.position.z = 16.5 - three.scroll * 3.8;
  camera.lookAt(0, -1.4 - three.scroll * 0.9, -8);

  if (three.cyanLight) {
    three.cyanLight.position.x = -10 + three.pointerX * 3;
    three.cyanLight.position.y = 7 - three.pointerY * 1.5;
  }
  if (three.violetLight) {
    three.violetLight.position.x = 11 + three.pointerX * 2;
    three.violetLight.position.y = 9 + three.pointerY * 1.2;
  }

  if (three.particles) {
    three.particles.rotation.y += delta * 0.012;
    three.particles.position.y = Math.sin(three.time * 0.22) * 0.25;
  }
  if (three.dust) {
    three.dust.rotation.y -= delta * 0.008;
  }

  three.renderer.render(three.scene, three.camera);
  updateCoordinates();
}

/* ------------------------------------------------------------
   3. HUD: SCROLL, COORDINATES
   ------------------------------------------------------------ */

function initScroll() {
  const update = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    state.scrollTarget = max > 0 ? clamp(window.scrollY / max, 0, 1) : 0;
    if (dom.scrollProgress) {
      dom.scrollProgress.style.width = (state.scrollTarget * 100).toFixed(2) + '%';
    }
    document.body.classList.toggle('is-scrolled', window.scrollY > window.innerHeight * 0.55);
  };

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  update();
}

function updateCoordinates() {
  if (!three.ready || !dom.coordX) return;
  if (!updateCoordinates.lastRun) updateCoordinates.lastRun = 0;
  const now = performance.now();
  if (now - updateCoordinates.lastRun < 140) return;
  updateCoordinates.lastRun = now;

  const camera = three.camera;
  const format = (value) => (value < 0 ? '-' : '+') + Math.abs(value).toFixed(2).padStart(5, '0');

  dom.coordX.textContent = format(camera.position.x);
  dom.coordY.textContent = format(camera.position.y);
  dom.coordZ.textContent = format(camera.position.z);
}

function initPointer() {
  window.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    three.targetPointerX = (event.clientX / window.innerWidth) * 2 - 1;
    three.targetPointerY = (event.clientY / window.innerHeight) * 2 - 1;
    three.pointerTargetAmount = 1;
  }, { passive: true });
}

/* ------------------------------------------------------------
   4. PROJECT LIBRARY (projects.json)
   ------------------------------------------------------------ */

const PROJECTS_URL = 'projects.json';

const projectLibrary = {
  categories: [],
  projects: [],
  byId: new Map()
};

function escapeHTML(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function localized(value, lang) {
  if (typeof value === 'string') return value;
  if (!value || typeof value !== 'object') return '';
  const preferred = value[lang];
  if (typeof preferred === 'string') return preferred;
  return typeof value.es === 'string' ? value.es : '';
}

function clipText(value, max) {
  const text = String(value || '').trim();
  if (text.length <= max) return text;
  return text.slice(0, max - 1).trimEnd() + '…';
}

function categoryLabel(id, lang) {
  const category = projectLibrary.categories.find((item) => item.id === id);
  if (!category) return id;
  return localized(category.label, lang) || id;
}

function safeURL(url) {
  const value = String(url || '').trim();
  if (!value) return '';
  if (/^(?:https?:|mailto:)/i.test(value)) return value;
  if (value.startsWith('#') || value.startsWith('/') || value.startsWith('./') || value.startsWith('../')) return value;
  return '';
}

function normalizeCategories(categories) {
  const seen = new Set();

  return (Array.isArray(categories) ? categories : [])
    .filter((category) => category && typeof category.id === 'string' && category.id.trim())
    .filter((category) => {
      const id = category.id.trim();
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    })
    .map((category) => ({
      id: category.id.trim(),
      label: category.label && typeof category.label === 'object'
        ? category.label
        : { es: category.id, en: category.id }
    }));
}

function normalizeProjects(projects) {
  const seen = new Set();

  return (Array.isArray(projects) ? projects : [])
    .filter((project) => project && typeof project.id === 'string' && /^[a-z0-9_-]+$/i.test(project.id))
    .filter((project) => typeof project.category === 'string' && project.category.trim())
    .filter((project) => {
      if (seen.has(project.id)) return false;
      seen.add(project.id);
      return true;
    })
    .map((project) => ({
      ...project,
      category: project.category.trim(),
      specs: Array.isArray(project.specs) ? project.specs : [],
      details: project.details && typeof project.details === 'object' ? project.details : {}
    }));
}

async function loadProjectLibrary() {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(PROJECTS_URL, { cache: 'no-store', signal: controller.signal });
    if (!response.ok) throw new Error('HTTP ' + response.status);

    const data = await response.json();
    const categories = normalizeCategories(data.categories);
    const projects = normalizeProjects(data.projects);
    const known = new Set(categories.map((category) => category.id));

    projects.forEach((project) => {
      if (known.has(project.category)) return;
      known.add(project.category);
      categories.push({
        id: project.category,
        label: { es: project.category, en: project.category }
      });
    });

    projectLibrary.categories = categories;
    projectLibrary.projects = projects;
    projectLibrary.byId = new Map(projects.map((project) => [project.id, project]));
    return true;
  } catch (error) {
    projectLibrary.categories = [];
    projectLibrary.projects = [];
    projectLibrary.byId = new Map();
    console.warn('[Y3st] No se pudo cargar projects.json:', error);
    return false;
  } finally {
    window.clearTimeout(timeout);
  }
}

/* ------------------------------------------------------------
   4B. PROJECT FILTERS
   ------------------------------------------------------------ */

function updateFilterLabels() {
  document.querySelectorAll('.filter-btn').forEach((button) => {
    const id = button.dataset.filter;
    button.textContent = id === 'all' ? t('filter.all') : categoryLabel(id, state.lang);
  });
}

function renderFilters() {
  const container = document.querySelector('.filters');
  if (!container) return;

  const ids = ['all', ...projectLibrary.categories.map((category) => category.id)];

  const buttons = ids.map((id) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'filter-btn' + (id === state.filter ? ' active' : '');
    button.dataset.filter = id;
    button.setAttribute('aria-pressed', String(id === state.filter));
    button.textContent = id === 'all' ? t('filter.all') : categoryLabel(id, state.lang);
    return button;
  });

  container.replaceChildren(...buttons);
}

function updateResultsCount(visible) {
  const resultsCount = document.getElementById('resultsCount');
  if (resultsCount) resultsCount.textContent = String(visible).padStart(2, '0');
}

function updateProjectTotal() {
  const resultsTotal = document.getElementById('resultsTotal');
  if (resultsTotal) resultsTotal.textContent = String(projectLibrary.projects.length).padStart(2, '0');
}

function applyProjectFilter(category, options) {
  const next = category || 'all';
  const known = next === 'all' || projectLibrary.categories.some((item) => item.id === next);
  state.filter = known ? next : 'all';

  document.querySelectorAll('.filter-btn').forEach((button) => {
    const active = button.dataset.filter === state.filter;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });

  let visible = 0;

  document.querySelectorAll('.bento-grid .card').forEach((card) => {
    const show = state.filter === 'all' || card.dataset.category === state.filter;
    card.style.display = show ? 'flex' : 'none';
    if (show) visible++;
  });

  updateResultsCount(visible);

  if ((!options || options.refresh !== false) && window.ScrollTrigger) {
    window.ScrollTrigger.refresh();
  }
}

function initFilters() {
  const container = document.querySelector('.filters');
  if (!container) return;

  container.addEventListener('click', (event) => {
    const button = event.target.closest('.filter-btn');
    if (!button || !container.contains(button)) return;
    applyProjectFilter(button.dataset.filter);
  });
}

/* ------------------------------------------------------------
   4C. PROJECT CARDS
   ------------------------------------------------------------ */

function createGenericArtwork(project) {
  const uid = 'gen-' + project.id;
  const accent = project.category === 'videojuegos'
    ? '#ff5c7a'
    : project.category === 'shaders-tech' ? '#a78bfa' : '#00f0ff';
  const secondary = project.category === 'videojuegos' ? '#00f0ff' : '#7000ff';
  const code = escapeHTML(project.mediaCode || 'PROJECT');
  const category = escapeHTML(categoryLabel(project.category, state.lang).toUpperCase());
  const title = escapeHTML(clipText(localized(project.title, state.lang), 42));

  return [
    '<svg class="card-art" viewBox="0 0 800 480" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">',
    '  <defs>',
    '    <linearGradient id="' + uid + '-bg" x1="0" y1="0" x2="1" y2="1">',
    '      <stop offset="0" stop-color="#050b14"/><stop offset=".55" stop-color="#0a1020"/><stop offset="1" stop-color="#09061a"/>',
    '    </linearGradient>',
    '    <radialGradient id="' + uid + '-glow" cx="50%" cy="50%" r="50%">',
    '      <stop stop-color="' + accent + '" stop-opacity=".28"/><stop offset="1" stop-color="' + accent + '" stop-opacity="0"/>',
    '    </radialGradient>',
    '    <linearGradient id="' + uid + '-line" x1="0" y1="0" x2="1" y2="0">',
    '      <stop stop-color="' + accent + '" stop-opacity=".08"/><stop offset=".55" stop-color="' + accent + '" stop-opacity=".9"/><stop offset="1" stop-color="' + secondary + '" stop-opacity=".15"/>',
    '    </linearGradient>',
    '    <pattern id="' + uid + '-grid" width="38" height="38" patternUnits="userSpaceOnUse">',
    '      <path d="M38 0H0v38" fill="none" stroke="' + accent + '" stroke-opacity=".09" stroke-width="1"/>',
    '    </pattern>',
    '  </defs>',
    '  <rect width="800" height="480" fill="url(#' + uid + '-bg)"/>',
    '  <rect width="800" height="480" fill="url(#' + uid + '-grid)"/>',
    '  <circle cx="620" cy="140" r="240" fill="url(#' + uid + '-glow)"/>',
    '  <g fill="none" stroke="' + accent + '" stroke-width="1" opacity=".34">',
    '    <circle cx="620" cy="140" r="72"/><circle cx="620" cy="140" r="116" stroke-dasharray="3 10"/><circle cx="620" cy="140" r="160" stroke-dasharray="1 14"/>',
    '    <path d="M620 -20v320M460 140h320" opacity=".35"/>',
    '  </g>',
    '  <g fill="none" stroke="url(#' + uid + '-line)" stroke-width="1.4">',
    '    <path d="M-30 326C110 290 190 356 320 330s210-64 330-30 120 52 210 26"/>',
    '    <path d="M-30 348C110 312 194 376 326 350s212-60 328-26 118 46 206 22" opacity=".55"/>',
    '  </g>',
    '  <g fill="' + accent + '"><circle cx="620" cy="140" r="3"/><circle cx="510" cy="238" r="2.5"/><circle cx="700" cy="262" r="2"/></g>',
    '  <g font-family="\'JetBrains Mono\',monospace" fill="' + accent + '" opacity=".72">',
    '    <text x="32" y="44" font-size="11" data-project-art-code>' + code + ' // ' + category + '</text>',
    '    <text x="32" y="64" fill="#8b9bb0" opacity=".72" font-size="11">ARCHIVE // REAL-TIME BUILD</text>',
    '    <text x="32" y="392" font-size="22" fill="#dffcff" data-project-art-title>' + title + '</text>',
    '    <text x="32" y="414" fill="#8b9bb0" opacity=".7" font-size="11">' + category + '</text>',
    '  </g>',
    '</svg>'
  ].join('\n');
}

function createProjectArt(project) {
  const visual = typeof project.visual === 'string' ? project.visual.replace(/[^a-z0-9-]/gi, '') : '';
  const template = visual ? document.getElementById('art-' + visual) : null;
  const wrapper = document.createElement('div');

  if (template) {
    const prefix = 'art-' + project.id + '-';
    wrapper.innerHTML = template.innerHTML
      .replace(/\bid="([a-z0-9]+)-/gi, 'id="' + prefix + '$1-')
      .replace(/url\(#([a-z0-9]+)-/gi, 'url(#' + prefix + '$1-');
    if (wrapper.firstElementChild) return wrapper.firstElementChild;
  }

  wrapper.innerHTML = createGenericArtwork(project);
  return wrapper.firstElementChild;
}

function createProjectCard(project) {
  const card = document.createElement('article');
  const layout = project.layout === 'featured' ? 'featured' : project.layout === 'wide' ? 'wide' : 'standard';

  card.className = 'card' + (layout === 'featured' ? ' featured' : layout === 'wide' ? ' card--wide' : '');
  card.dataset.category = project.category;
  card.dataset.projectId = project.id;
  card.dataset.tilt = '';
  card.dataset.tiltMax = layout === 'wide' ? '5' : '6';
  card.dataset.tiltSpeed = '800';
  card.dataset.tiltGlare = '';
  card.dataset.tiltMaxGlare = layout === 'wide' ? '0.14' : '0.18';

  const link = project.link && typeof project.link === 'object' ? project.link : {};
  const url = safeURL(link.url);
  const linkMarkup = url
    ? '<a href="' + escapeHTML(url) + '" class="link-code" target="_blank" rel="noopener noreferrer"><span data-project-link>' + escapeHTML(localized(link.label, state.lang)) + '</span> ↗</a>'
    : '';

  card.innerHTML = [
    '<div class="card-media">',
    '  <div class="media-overlay"></div>',
    '  <div class="media-top">',
    '    <span class="tag" data-project-tag>' + escapeHTML(localized(project.tags, state.lang)) + '</span>',
    '    <span class="media-code">' + escapeHTML(project.mediaCode || 'PROJECT') + '</span>',
    '  </div>',
    '  <div class="media-bottom">',
    '    <span class="play-hint"><span class="play-glyph">▶</span> <span data-project-preview>' + escapeHTML(localized(project.preview, state.lang)) + '</span></span>',
    '    <span class="media-engine">' + escapeHTML(project.engine || '') + '</span>',
    '  </div>',
    '  <span class="scan-beam" aria-hidden="true"></span>',
    '</div>',
    '<div class="card-body">',
    '  <div class="meta"><span class="meta-dot"></span><span data-project-meta>' + escapeHTML(localized(project.tech, state.lang)) + '</span></div>',
    '  <h3 data-project-title>' + escapeHTML(localized(project.title, state.lang)) + '</h3>',
    '  <p data-project-desc>' + escapeHTML(localized(project.description, state.lang)) + '</p>',
    '  <div class="card-specs">' + project.specs.map((spec) => '<span data-project-spec>' + escapeHTML(localized(spec, state.lang)) + '</span>').join('') + '</div>',
    '  <div class="card-footer">',
    '    <button class="btn-detail" type="button" onclick="openModal(\'' + project.id + '\')"><span data-project-cta>' + escapeHTML(t('card.viewSheet', state.lang)) + '</span> <span class="btn-detail-arrow" aria-hidden="true">→</span></button>',
    '    ' + linkMarkup,
    '  </div>',
    '</div>'
  ].join('\n');

  const media = card.querySelector('.card-media');
  const art = createProjectArt(project);
  if (media && art) media.insertBefore(art, media.firstChild);

  return card;
}

function renderProjects() {
  const grid = document.getElementById('projects-grid');
  const empty = document.getElementById('projectsEmpty');
  if (!grid) return;

  grid.replaceChildren(...projectLibrary.projects.map(createProjectCard));
  if (empty) empty.hidden = projectLibrary.projects.length > 0;

  updateProjectTotal();
  applyProjectFilter(state.filter, { refresh: false });
  bindProjectReveals();
}

function bindProjectReveals() {
  const cards = document.querySelectorAll('.bento-grid .card');
  if (!cards.length) return;

  if (window.gsap && window.ScrollTrigger && !reducedMotion) {
    initCardReveals();
    window.ScrollTrigger.refresh();
    return;
  }

  cards.forEach((card) => card.classList.add('is-revealed'));
  initTiltAll();
}

function updateProjectCardsLanguage() {
  const lang = state.lang;

  document.querySelectorAll('.card[data-project-id]').forEach((card) => {
    const project = projectLibrary.byId.get(card.dataset.projectId);
    if (!project) return;

    const setText = (selector, value) => {
      const element = card.querySelector(selector);
      if (element) element.textContent = value;
    };

    setText('[data-project-tag]', localized(project.tags, lang));
    setText('[data-project-preview]', localized(project.preview, lang));
    setText('[data-project-meta]', localized(project.tech, lang));
    setText('[data-project-title]', localized(project.title, lang));
    setText('[data-project-desc]', localized(project.description, lang));
    setText('[data-project-cta]', t('card.viewSheet', lang));
    setText('[data-project-link]', localized(project.link && project.link.label, lang));

    card.querySelectorAll('[data-project-spec]').forEach((element, index) => {
      if (project.specs[index] != null) element.textContent = localized(project.specs[index], lang);
    });

    const artTitle = card.querySelector('[data-project-art-title]');
    if (artTitle) artTitle.textContent = clipText(localized(project.title, lang), 42);

    const artCode = card.querySelector('[data-project-art-code]');
    if (artCode) {
      artCode.textContent = (project.mediaCode || 'PROJECT') + ' // ' + categoryLabel(project.category, lang).toUpperCase();
    }
  });

  updateFilterLabels();
}

/* ------------------------------------------------------------
   4D. PROJECT MODAL
   ------------------------------------------------------------ */

let lastFocusedElement = null;

function normalizeMediaVideo(video, lang) {
  if (!video || typeof video !== 'object') return null;
  const src = safeURL(video.src);
  if (!src) return null;

  const type = typeof video.type === 'string' && /^video\/[a-z0-9.+-]+$/i.test(video.type.trim())
    ? video.type.trim()
    : 'video/mp4';

  return {
    src,
    poster: safeURL(video.poster),
    type,
    duration: typeof video.duration === 'string' ? video.duration.trim() : '',
    caption: localized(video.caption, lang)
  };
}

function normalizeGalleryItem(item, lang) {
  if (!item || typeof item !== 'object') return null;
  const src = safeURL(item.src);
  if (!src) return null;

  const caption = localized(item.caption, lang);
  return {
    src,
    caption,
    alt: localized(item.alt, lang) || caption
  };
}

function normalizeSheetRows(rows, fields, lang) {
  if (!Array.isArray(rows)) return [];

  return rows
    .map((row) => {
      if (!row || typeof row !== 'object') return null;
      const entry = {};
      fields.forEach((field) => {
        entry[field] = localized(row[field], lang);
      });
      return entry;
    })
    .filter((entry) => entry && fields.every((field) => entry[field]));
}

function getProjectDetails(id) {
  const project = projectLibrary.byId.get(id);
  if (!project) return null;

  const lang = state.lang === 'en' ? 'en' : 'es';
  const details = project.details
    ? (project.details[lang] || project.details.es || project.details.en || {})
    : {};
  const media = project.media && typeof project.media === 'object' ? project.media : {};
  const sheet = project.sheet && typeof project.sheet === 'object' ? project.sheet : {};
  const video = normalizeMediaVideo(media.video, lang);
  const gallery = Array.isArray(media.gallery)
    ? media.gallery.map((item) => normalizeGalleryItem(item, lang)).filter(Boolean)
    : [];

  return {
    title: localized(project.title, lang),
    tech: localized(project.tech, lang),
    description: localized(project.description, lang),
    category: categoryLabel(project.category, lang).toUpperCase(),
    mediaCode: project.mediaCode || '',
    specs: Array.isArray(project.specs) ? project.specs.map((spec) => localized(spec, lang)) : [],
    challenge: localized(details.challenge, lang),
    solution: localized(details.solution, lang),
    metrics: localized(details.metrics, lang),
    eyebrow: localized(sheet.eyebrow, lang),
    overview: localized(sheet.overview, lang),
    note: localized(sheet.note, lang),
    video,
    gallery,
    facts: normalizeSheetRows(sheet.facts, ['label', 'value'], lang),
    features: normalizeSheetRows(sheet.features, ['title', 'text'], lang),
    techRows: normalizeSheetRows(sheet.tech, ['label', 'value'], lang),
    hasMedia: Boolean(video || gallery.length)
  };
}

function pauseModalMedia() {
  if (!dom.modalBody) return;

  dom.modalBody.querySelectorAll('video').forEach((video) => {
    if (!video.paused) {
      try {
        video.pause();
      } catch (error) {
        /* Ignore media teardown errors while the sheet is re-rendered. */
      }
    }
  });
}

function renderSheetSectionHead(label, aside) {
  return '<div class="sheet-section-head"><h4>' + escapeHTML(label) + '</h4>' +
    (aside ? '<span>' + escapeHTML(aside) + '</span>' : '') +
    '</div>';
}

function renderSheetVideo(video, data, allowAutoplay) {
  if (!video) return '';

  const poster = video.poster ? ' poster="' + escapeHTML(video.poster) + '"' : '';
  const autoplay = allowAutoplay && !reducedMotion ? ' autoplay' : '';
  const duration = video.duration
    ? '<span class="sheet-media-duration">' + escapeHTML(video.duration) + '</span>'
    : '';
  const caption = video.caption
    ? '<figcaption class="sheet-media-caption">' + escapeHTML(video.caption) + '</figcaption>'
    : '';

  return [
    '<figure class="sheet-media">',
    '  <div class="sheet-media-bar">',
    '    <span class="sheet-media-tag">' + escapeHTML(t('modal.trailerTag')) + '</span>',
    duration,
    '  </div>',
    '  <video class="sheet-video" controls playsinline muted loop' + autoplay + ' preload="metadata"' + poster +
      ' aria-label="' + escapeHTML(data.title + ' — ' + t('modal.trailer')) + '">',
    '    <source src="' + escapeHTML(video.src) + '" type="' + escapeHTML(video.type) + '">',
    '    <p class="sheet-video-fallback">' + escapeHTML(t('modal.videoFallback')) +
      ' <a href="' + escapeHTML(video.src) + '" download>' + escapeHTML(t('modal.downloadVideo')) + '</a></p>',
    '  </video>',
    caption,
    '</figure>'
  ].join('\n');
}

function renderSheetGallery(gallery) {
  if (!gallery.length) return '';

  const figures = gallery.map((item, index) => [
    '<figure class="sheet-shot">',
    '  <div class="sheet-shot-frame"><img src="' + escapeHTML(item.src) + '" alt="' + escapeHTML(item.alt) +
      '" width="1280" height="720" loading="lazy" decoding="async"></div>',
    '  <figcaption><span class="sheet-shot-index">' + String(index + 1).padStart(2, '0') + '</span><span>' +
      escapeHTML(item.caption) + '</span></figcaption>',
    '</figure>'
  ].join('')).join('');

  return '<section class="sheet-section sheet-section--gallery">' +
    renderSheetSectionHead(t('modal.gallery'), String(gallery.length).padStart(2, '0') + ' ' + t('modal.shots')) +
    '<div class="sheet-gallery">' + figures + '</div>' +
    '</section>';
}

function renderRichSheet(data, allowAutoplay) {
  const tags = data.specs
    .map((spec) => '<span>' + escapeHTML(spec) + '</span>')
    .join('');

  const facts = data.facts.map((fact) => (
    '<div class="sheet-fact"><dt>' + escapeHTML(fact.label) + '</dt><dd>' + escapeHTML(fact.value) + '</dd></div>'
  )).join('');

  const summaryParts = [];
  if (data.overview) {
    summaryParts.push(
      '<section class="sheet-overview">' + renderSheetSectionHead(t('modal.overview')) +
      '<p>' + escapeHTML(data.overview) + '</p></section>'
    );
  }
  if (facts) {
    summaryParts.push(
      '<aside class="sheet-facts-panel">' + renderSheetSectionHead(t('modal.facts')) +
      '<dl class="sheet-facts">' + facts + '</dl></aside>'
    );
  }

  const features = data.features.map((feature) => (
    '<article class="sheet-feature"><h5>' + escapeHTML(feature.title) + '</h5><p>' +
    escapeHTML(feature.text) + '</p></article>'
  )).join('');

  const techRows = data.techRows.map((row) => (
    '<div class="sheet-tech-row"><dt>' + escapeHTML(row.label) + '</dt><dd>' + escapeHTML(row.value) + '</dd></div>'
  )).join('');

  return [
    renderSheetVideo(data.video, data, allowAutoplay),
    '<div class="sheet-inner">',
    '  <header class="sheet-head">',
    '    <div class="sheet-eyebrow">',
    '      <span class="meta"><span class="meta-dot"></span>' + escapeHTML(data.tech) + '</span>',
    '      <span class="sheet-code">' + escapeHTML(data.mediaCode) + '</span>',
    '    </div>',
    '    <h3 id="modalTitle">' + escapeHTML(data.title) + '</h3>',
    data.eyebrow ? '    <p class="sheet-kicker">' + escapeHTML(data.eyebrow) + '</p>' : '',
    data.description ? '    <p class="sheet-lede">' + escapeHTML(data.description) + '</p>' : '',
    tags ? '    <div class="sheet-tags">' + tags + '</div>' : '',
    '  </header>',
    renderSheetGallery(data.gallery),
    summaryParts.length
      ? '<div class="sheet-summary' + (summaryParts.length === 1 ? ' sheet-summary--single' : '') + '">' +
        summaryParts.join('') + '</div>'
      : '',
    features
      ? '<section class="sheet-section">' + renderSheetSectionHead(t('modal.features')) +
        '<div class="sheet-features">' + features + '</div></section>'
      : '',
    techRows
      ? '<section class="sheet-section">' + renderSheetSectionHead(t('modal.techSheet')) +
        '<dl class="sheet-tech">' + techRows + '</dl></section>'
      : '',
    data.challenge || data.solution || data.metrics
      ? '<section class="sheet-section sheet-section--deep">' +
        renderSheetSectionHead(t('modal.deepDive')) +
        (data.challenge
          ? '<div class="modal-field"><strong>' + escapeHTML(t('modal.challenge')) + '</strong><p>' +
            escapeHTML(data.challenge) + '</p></div>'
          : '') +
        (data.solution
          ? '<div class="modal-field"><strong>' + escapeHTML(t('modal.solution')) + '</strong><p>' +
            escapeHTML(data.solution) + '</p></div>'
          : '') +
        (data.metrics
          ? '<div class="modal-result"><span>' + escapeHTML(t('modal.result')) + '</span>' +
            escapeHTML(data.metrics) + '</div>'
          : '') +
        '</section>'
      : '',
    data.note ? '<p class="sheet-note">' + escapeHTML(data.note) + '</p>' : '',
    '</div>'
  ].join('\n');
}

function renderModal(id, options) {
  const data = getProjectDetails(id);
  if (!data || !dom.modalBody) return false;

  const settings = options || {};
  const previousVideo = dom.modalBody.querySelector('video');
  const previousTime = previousVideo ? previousVideo.currentTime : 0;
  const restoreMedia = Boolean(settings.restoreMedia && previousVideo);
  const allowAutoplay = settings.autoplay !== undefined ? settings.autoplay : !reducedMotion;

  pauseModalMedia();

  dom.modalBody.innerHTML = data.hasMedia
    ? renderRichSheet(data, allowAutoplay)
    : '<span class="meta"><span class="meta-dot"></span>' + escapeHTML(data.tech) + '</span>' +
      '<h3 id="modalTitle">' + escapeHTML(data.title) + '</h3>' +
      '<div class="modal-field"><strong>' + escapeHTML(t('modal.challenge')) + '</strong><p>' + escapeHTML(data.challenge) + '</p></div>' +
      '<div class="modal-field"><strong>' + escapeHTML(t('modal.solution')) + '</strong><p>' + escapeHTML(data.solution) + '</p></div>' +
      '<div class="modal-result"><span>' + escapeHTML(t('modal.result')) + '</span>' + escapeHTML(data.metrics) + '</div>';

  if (dom.modal) dom.modal.classList.toggle('modal--rich', data.hasMedia);

  if (restoreMedia) {
    const video = dom.modalBody.querySelector('video');
    if (video) {
      const restorePosition = () => {
        try {
          video.currentTime = previousTime;
        } catch (error) {
          /* Some browsers reject seeks before metadata; the video stays paused. */
        }
        video.pause();
      };
      if (video.readyState >= 1) restorePosition();
      else video.addEventListener('loadedmetadata', restorePosition, { once: true });
    }
  }

  return true;
}

function openModal(id) {
  const data = getProjectDetails(id);
  if (!data || !dom.modal || !dom.modalBody) return;

  currentModalId = id;
  lastFocusedElement = document.activeElement;
  renderModal(id);

  dom.modal.classList.add('open');
  document.body.style.overflow = 'hidden';
  pauseScene();

  const content = dom.modal.querySelector('.modal-content');
  if (content) content.scrollTop = 0;

  const closeButton = dom.modal.querySelector('.close-modal');
  if (closeButton) {
    window.setTimeout(() => closeButton.focus(), 80);
  }

  if (window.gsap && !reducedMotion) {
    window.gsap.fromTo(dom.modal, { opacity: 0 }, { opacity: 1, duration: 0.28, ease: 'power2.out' });
    if (content) {
      window.gsap.fromTo(
        content,
        { y: 26, opacity: 0, scale: 0.985 },
        { y: 0, opacity: 1, scale: 1, duration: 0.55, ease: 'power3.out', delay: 0.04, clearProps: 'transform' }
      );
    }
  }
}

function closeModal() {
  if (!dom.modal) return;
  pauseModalMedia();
  dom.modal.classList.remove('open');
  document.body.style.overflow = '';
  currentModalId = null;
  resumeScene();

  if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
    lastFocusedElement.focus({ preventScroll: true });
  }
}

function initModal() {
  if (!dom.modal) return;

  dom.modal.addEventListener('click', (event) => {
    if (event.target === dom.modal) closeModal();
  });

  document.addEventListener('keydown', (event) => {
    if (!dom.modal.classList.contains('open')) return;

    if (event.key === 'Escape') {
      closeModal();
      return;
    }

    if (event.key === 'Tab') {
      const focusable = Array.from(
        dom.modal.querySelectorAll(
          'button, [href], input, select, textarea, video[controls], [tabindex]:not([tabindex="-1"])'
        )
      ).filter((element) => !element.disabled && element.getClientRects().length > 0);

      if (!focusable.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseModalMedia();
  });
}

window.openModal = openModal;
window.closeModal = closeModal;

/* ------------------------------------------------------------
   5. GSAP ENTRANCE / SLOW-UP / SCRAMBLE / TILT
   ------------------------------------------------------------ */

function runScan(card) {
  const media = card.querySelector('.card-media');
  if (!media) return;

  media.classList.remove('is-scanning');
  void media.offsetWidth;
  media.classList.add('is-scanning');

  window.setTimeout(() => media.classList.remove('is-scanning'), 1650);
}

function disposeTilt(card) {
  if (card && card.vanillaTilt) {
    card.vanillaTilt.destroy();
  }
  if (card) card.dataset.tiltReady = '0';
}

function initTilt(card) {
  if (!card || !finePointer || reducedMotion) return;
  if (!window.VanillaTilt) return;
  if (card.dataset.tiltReady === '1') return;

  window.VanillaTilt.init(card, {
    max: Number(card.dataset.tiltMax) || 6,
    speed: 900,
    glare: quality.tier !== 'low',
    'max-glare': Number(card.dataset.tiltMaxGlare) || 0.16,
    scale: 1.012,
    perspective: 1200,
    gyroscope: false,
    easing: 'cubic-bezier(.22,.61,.36,1)'
  });

  card.dataset.tiltReady = '1';
}

function initTiltAll() {
  document.querySelectorAll('.bento-grid .card').forEach((card) => initTilt(card));
}

function finishCardReveal(card) {
  if (!card) return;
  card.classList.add('is-revealed');

  const art = card.querySelector('.card-art');
  const media = card.querySelector('.card-media');
  const body = card.querySelector('.card-body');

  if (art) art.classList.add('is-revealed');

  if (window.gsap) {
    window.gsap.set(card, { clearProps: 'transform,filter,opacity,willChange' });
    if (art) window.gsap.set(art, { clearProps: 'transform,filter' });
    if (media) window.gsap.set(media, { clearProps: 'transform,filter' });
    if (body) window.gsap.set(body, { clearProps: 'transform,filter' });
  }

  initTilt(card);
}

function animateHero() {
  const gsap = window.gsap;
  const content = document.querySelector('.hero-content');
  const footer = document.querySelector('.hero-footer');
  const title = document.querySelector('.hero-title');
  if (!content) return;

  const children = Array.from(content.children);

  gsap.set(children, { opacity: 0, y: 30 });
  if (footer) gsap.set(footer, { opacity: 0, y: 16 });

  const timeline = gsap.timeline({ defaults: { ease: 'power3.out' }, delay: 0.15 });

  timeline.to(children, {
    opacity: 1,
    y: 0,
    duration: 1,
    stagger: 0.1,
    clearProps: 'transform'
  }, 0);

  if (title && quality.tier !== 'low') {
    timeline.fromTo(title,
      { filter: 'blur(10px)' },
      { filter: 'blur(0px)', duration: 1.35, ease: 'power2.out', clearProps: 'filter' },
      0.05
    );
  }

  if (footer) {
    timeline.to(footer, { opacity: 1, y: 0, duration: 0.9, ease: 'power2.out' }, 0.55);
  }
}

function initCardReveals() {
  if (cardRevealsReady) return;

  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  const cards = gsap.utils.toArray('.bento-grid .card');
  if (!cards.length) return;
  cardRevealsReady = true;

  const useFilter = quality.tier !== 'low';

  gsap.set(cards, useFilter
    ? { y: 45, opacity: 0, filter: 'blur(6px)' }
    : { y: 45, opacity: 0 });

  ScrollTrigger.batch(cards, {
    start: 'top 88%',
    once: true,
    interval: 0.12,
    batchMax: 4,
    onEnter: (batch) => {
      batch.forEach((card, index) => {
        const art = card.querySelector('.card-art');
        const media = card.querySelector('.card-media');

        const timeline = gsap.timeline({
          delay: index * 0.14,
          onComplete: () => finishCardReveal(card)
        });

        timeline.to(card, {
          y: 0,
          opacity: 1,
          duration: 1.05,
          ease: 'power3.out',
          ...(useFilter ? { filter: 'blur(0px)' } : {})
        }, 0);

        if (media) {
          timeline.fromTo(media,
            useFilter ? { y: 14, filter: 'blur(4px)' } : { y: 14 },
            useFilter
              ? { y: 0, filter: 'blur(0px)', duration: 1.2, ease: 'power3.out' }
              : { y: 0, duration: 1.2, ease: 'power3.out' },
            0.04
          );
        }

        if (art) {
          timeline.fromTo(art,
            { scale: 1.08 },
            { scale: 1, duration: 1.4, ease: 'power2.out' },
            0.02
          );
        }

        timeline.add(() => runScan(card), 1.3);
      });
    }
  });
}

function initScrollReveals() {
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  const revealElements = gsap.utils.toArray('[data-reveal]');
  const useFilter = quality.tier !== 'low';

  gsap.set(revealElements, useFilter
    ? { y: 45, opacity: 0, filter: 'blur(6px)' }
    : { y: 45, opacity: 0 });

  ScrollTrigger.batch(revealElements, {
    start: 'top 90%',
    once: true,
    interval: 0.1,
    onEnter: (batch) => {
      gsap.to(batch, {
        y: 0,
        opacity: 1,
        duration: 1,
        ease: 'power3.out',
        stagger: 0.1,
        ...(useFilter ? { filter: 'blur(0px)' } : {}),
        onComplete: () => {
          batch.forEach((element) => {
            element.classList.add('is-revealed');
            gsap.set(element, { clearProps: 'transform,filter,opacity,willChange' });
          });
        }
      });
    }
  });
}

function revealEverything() {
  document.documentElement.classList.add('reveal-fallback');
  document.querySelectorAll('.card, [data-reveal], .card-art').forEach((element) => {
    element.classList.add('is-revealed');
  });
  initTiltAll();
}

function initAnimations() {
  const hasGSAP = !!window.gsap;
  const hasScrollTrigger = hasGSAP && !!window.ScrollTrigger;

  if (!hasGSAP || reducedMotion) {
    revealEverything();
    window.__revealReady = true;
    return;
  }

  try {
    animateHero();

    if (hasScrollTrigger) {
      window.gsap.registerPlugin(window.ScrollTrigger);
      initScrollReveals();

      window.addEventListener('load', () => {
        window.ScrollTrigger.refresh();
      });

      window.setTimeout(() => window.ScrollTrigger.refresh(), 650);
    } else {
      document.documentElement.classList.add('reveal-fallback');
      initTiltAll();
    }

    window.__revealReady = true;
  } catch (error) {
    console.warn('[Y3st] Entrance animation fallback:', error);
    revealEverything();
    window.__revealReady = true;
  }
}

/* ------------------------------------------------------------
   BOOT PROGRESS
   ------------------------------------------------------------ */

const bootBar = (() => {
  const element = document.querySelector('.load-bar');
  const root = document.documentElement;
  const start = typeof window.__bootStart === 'number' ? window.__bootStart : 0;
  const minVisible = 500;
  const fadeMs = 420;
  const pending = new Set(['scene', 'projects']);
  let finished = false;
  let cleanupTimer = 0;
  let watchdogTimer = 0;

  const finish = () => {
    if (finished) return;
    finished = true;
    window.clearTimeout(cleanupTimer);
    window.clearTimeout(watchdogTimer);

    const wasVisible = element
      && root.classList.contains('is-booting')
      && performance.now() - start >= minVisible
      && Number(window.getComputedStyle(element).opacity) > 0.9;

    if (!element || !wasVisible) {
      root.classList.remove('is-booting');
      return;
    }

    element.classList.add('is-done');
    cleanupTimer = window.setTimeout(() => {
      element.classList.remove('is-done');
      root.classList.remove('is-booting');
    }, fadeMs + 80);
  };

  const settle = (stage) => {
    pending.delete(stage);
    if (!pending.size) finish();
  };

  /* Never let a stalled resource keep the loading bar on screen. */
  watchdogTimer = window.setTimeout(finish, 6500);

  return { settle, finish };
})();

async function init() {
  try {
    /* Paint the page first; the project library arrives a beat later. */
    initI18n();
    initPointer();
    initScroll();
    initSceneLifecycle();
    initThree();
    initModal();
    initAnimations();

    await loadProjectLibrary();
    renderFilters();
    renderProjects();
    initFilters();
    bootBar.settle('projects');
  } catch (error) {
    console.warn('[Y3st] Initialization fallback:', error);
    enableStaticScene('init-error');
    revealEverything();
    window.__revealReady = true;
    bootBar.finish();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}


