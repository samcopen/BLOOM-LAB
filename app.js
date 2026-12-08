// --- PRO BARISTA ENGINE, FREE POUR EDITOR, DIFLUID R2 BLE & SCA BREW CHART --- //

const POUR_STYLE_LABELS = {
  standard: 'Estándar',
  kasuya_46: '4:6',
  single_pour: 'Un Vertido'
};

const ROAST_LABELS = {
  nordic: 'Nórdico',
  light: 'Claro',
  medium: 'Medio',
  dark: 'Oscuro'
};

const PROCESS_LABELS = {
  lavado: 'Lavado',
  honey: 'Honey',
  natural: 'Natural',
  anaerobico: 'Anaeróbico',
  experimental: 'Thermal Shock'
};

const DIFLUID_SERVICE_UUID = 0x00FF;
const DIFLUID_CHAR_UUID = 0xAA01;
const DIFLUID_MEASURE_CMD = new Uint8Array([0xDF, 0xDF, 0x03, 0x00, 0x00, 0xC1]);

function buildFilteredPourSteps(methodId, coffee, totalWater, style = 'standard') {
  const bloomRatio = methodId === 'chemex' ? 2.5 : 3;
  const bloom = Math.min(totalWater, Math.round(coffee * bloomRatio));
  const remaining = Math.max(0, totalWater - bloom);

  if (style === 'kasuya_46') {
    const first40 = Math.round(totalWater * 0.4);
    const pour1 = Math.round(first40 * 0.5);
    const pour2 = first40;
    const rest60 = Math.max(0, totalWater - first40);
    const stepSize = Math.round(rest60 / 3);
    const pour3 = first40 + stepSize;
    const pour4 = first40 + stepSize * 2;
    const pour5 = totalWater;

    return [
      { name: '4:6 · Vertido 1', targetWater: pour1, duration: 25, isPouring: true, isDripping: true, desc: 'Primer 20% del agua total.' },
      { name: 'Pausa 1', targetWater: pour1, duration: 20, isPouring: false, isDripping: true, desc: 'Drenado antes del segundo pulso.' },
      { name: '4:6 · Vertido 2', targetWater: pour2, duration: 25, isPouring: true, isDripping: true, desc: 'Completa el 40% (acidez/dulzor).' },
      { name: 'Pausa 2', targetWater: pour2, duration: 20, isPouring: false, isDripping: true, desc: 'Drenado limpio.' },
      { name: '4:6 · Vertido 3', targetWater: pour3, duration: 25, isPouring: true, isDripping: true, desc: 'Primer pulso de fuerza.' },
      { name: 'Pausa 3', targetWater: pour3, duration: 15, isPouring: false, isDripping: true, desc: 'Descenso parcial.' },
      { name: '4:6 · Vertido 4', targetWater: pour4, duration: 25, isPouring: true, isDripping: true, desc: 'Segundo pulso de fuerza.' },
      { name: 'Pausa 4', targetWater: pour4, duration: 15, isPouring: false, isDripping: true, desc: 'Breve decantación.' },
      { name: '4:6 · Vertido 5', targetWater: pour5, duration: 25, isPouring: true, isDripping: true, desc: 'Peso final suave al centro.' },
      { name: 'Drawdown Final', targetWater: pour5, duration: 40, isPouring: false, isDripping: true, desc: 'Esperar cama plana.' }
    ];
  }

  if (style === 'single_pour') {
    const mainDur = methodId === 'chemex' ? 85 : 65;
    const drawDur = methodId === 'chemex' ? 60 : 45;
    return [
      { name: 'Bloom / Pre-infusión', targetWater: bloom, duration: 35, isPouring: true, isDripping: true, desc: 'Saturación rápida y swirl suave.' },
      { name: 'Reposo Bloom', targetWater: bloom, duration: 15, isPouring: false, isDripping: true, desc: 'Liberación de CO2.' },
      { name: 'Vertido Único', targetWater: totalWater, duration: mainDur, isPouring: true, isDripping: true, desc: 'Espiral continua centro-exterior.' },
      { name: 'Drawdown Final', targetWater: totalWater, duration: drawDur, isPouring: false, isDripping: true, desc: 'Swirl final y goteo completo.' }
    ];
  }

  if (methodId === 'origami') {
    const p1 = bloom + Math.round(remaining * 0.5);
    return [
      { name: 'Bloom', targetWater: bloom, duration: 35, isPouring: true, isDripping: true, desc: 'Saturación uniforme.' },
      { name: 'Reposo Bloom', targetWater: bloom, duration: 15, isPouring: false, isDripping: true, desc: 'Humectación del lecho.' },
      { name: 'Pulso 1', targetWater: p1, duration: 35, isPouring: true, isDripping: true, desc: 'Espiral media con caudal firme.' },
      { name: 'Pausa', targetWater: p1, duration: 15, isPouring: false, isDripping: true, desc: 'Descenso parcial.' },
      { name: 'Pulso Final', targetWater: totalWater, duration: 35, isPouring: true, isDripping: true, desc: 'Círculos suaves al centro.' },
      { name: 'Drawdown', targetWater: totalWater, duration: 40, isPouring: false, isDripping: true, desc: 'Drenado uniforme.' }
    ];
  }

  if (methodId === 'kalita') {
    const p1 = bloom + Math.round(remaining * 0.45);
    const p2 = bloom + Math.round(remaining * 0.75);
    return [
      { name: 'Bloom', targetWater: bloom, duration: 35, isPouring: true, isDripping: true, desc: 'Humedecer cama plana.' },
      { name: 'Reposo Bloom', targetWater: bloom, duration: 15, isPouring: false, isDripping: true, desc: 'Liberar CO2.' },
      { name: 'Pulso 1', targetWater: p1, duration: 30, isPouring: true, isDripping: true, desc: 'Espirales cortas al centro.' },
      { name: 'Pausa', targetWater: p1, duration: 15, isPouring: false, isDripping: true, desc: 'Estabilizar columna de agua.' },
      { name: 'Pulso 2', targetWater: p2, duration: 30, isPouring: true, isDripping: true, desc: 'Subir nivel sin turbulencia.' },
      { name: 'Pulso Final', targetWater: totalWater, duration: 25, isPouring: true, isDripping: true, desc: 'Flujo laminar lento.' },
      { name: 'Drawdown', targetWater: totalWater, duration: 40, isPouring: false, isDripping: true, desc: 'Cama plana.' }
    ];
  }

  if (methodId === 'chemex') {
    const p1 = bloom + Math.round(remaining * 0.45);
    return [
      { name: 'Bloom', targetWater: bloom, duration: 40, isPouring: true, isDripping: true, desc: 'Saturar sin mojar el papel alto.' },
      { name: 'Reposo Bloom', targetWater: bloom, duration: 20, isPouring: false, isDripping: true, desc: 'Desgasificado en papel grueso.' },
      { name: 'Vertido 1', targetWater: p1, duration: 50, isPouring: true, isDripping: true, desc: 'Espiral constante al centro.' },
      { name: 'Pausa', targetWater: p1, duration: 20, isPouring: false, isDripping: true, desc: 'Descenso parcial.' },
      { name: 'Vertido Final', targetWater: totalWater, duration: 45, isPouring: true, isDripping: true, desc: 'Flujo pausado.' },
      { name: 'Drawdown', targetWater: totalWater, duration: 60, isPouring: false, isDripping: true, desc: 'Esperar cama limpia.' }
    ];
  }

  const pour1 = bloom + Math.round(remaining * 0.4);
  const pour2 = bloom + Math.round(remaining * 0.72);
  return [
    { name: 'Bloom', targetWater: bloom, duration: 35, isPouring: true, isDripping: true, desc: 'Saturación en espiral y swirl suave.' },
    { name: 'Reposo Bloom', targetWater: bloom, duration: 15, isPouring: false, isDripping: true, desc: 'Escape de CO2.' },
    { name: 'Primer Vertido', targetWater: pour1, duration: 30, isPouring: true, isDripping: true, desc: 'Círculos concéntricos constantes.' },
    { name: 'Pausa', targetWater: pour1, duration: 15, isPouring: false, isDripping: true, desc: 'Bajar nivel ~1 cm.' },
    { name: 'Segundo Vertido', targetWater: pour2, duration: 30, isPouring: true, isDripping: true, desc: 'Turbulencia controlada.' },
    { name: 'Vertido Final', targetWater: totalWater, duration: 25, isPouring: true, isDripping: true, desc: 'Flujo laminar al centro.' },
    { name: 'Drawdown Final', targetWater: totalWater, duration: 40, isPouring: false, isDripping: true, desc: 'Swirl suave y cama plana.' }
  ];
}

const METHODS = {
  v60: {
    id: 'v60',
    name: 'Hario V60',
    defaultRatio: 16,
    defaultCoffee: 15,
    baseClicks: 20,
    baseTemp: 93,
    supportsStyles: true,
    calculateSteps: (coffee, totalWater, style) => buildFilteredPourSteps('v60', coffee, totalWater, style)
  },
  origami: {
    id: 'origami',
    name: 'Origami Dripper',
    defaultRatio: 16,
    defaultCoffee: 16,
    baseClicks: 19,
    baseTemp: 93,
    supportsStyles: true,
    calculateSteps: (coffee, totalWater, style) => buildFilteredPourSteps('origami', coffee, totalWater, style)
  },
  kalita: {
    id: 'kalita',
    name: 'Kalita Wave',
    defaultRatio: 15.8,
    defaultCoffee: 16,
    baseClicks: 21,
    baseTemp: 93,
    supportsStyles: true,
    calculateSteps: (coffee, totalWater, style) => buildFilteredPourSteps('kalita', coffee, totalWater, style)
  },
  chemex: {
    id: 'chemex',
    name: 'Chemex',
    defaultRatio: 15.5,
    defaultCoffee: 25,
    baseClicks: 26,
    baseTemp: 94,
    supportsStyles: true,
    calculateSteps: (coffee, totalWater, style) => buildFilteredPourSteps('chemex', coffee, totalWater, style)
  },
  aeropress: {
    id: 'aeropress',
    name: 'AeroPress',
    defaultRatio: 14,
    defaultCoffee: 16,
    baseClicks: 18,
    baseTemp: 89,
    supportsStyles: false,
    calculateSteps: (coffee, totalWater) => [
      { name: 'Vertido Total', targetWater: totalWater, duration: 25, isPouring: true, isDripping: false, desc: 'Cubrir todo el café en invertido.' },
      { name: 'Agitación', targetWater: totalWater, duration: 15, isPouring: false, isDripping: false, desc: 'Remover en cruz 5 veces.' },
      { name: 'Inmersión', targetWater: totalWater, duration: 65, isPouring: false, isDripping: false, desc: 'Dejar infusionar con tapa puesta.' },
      { name: 'Prensado', targetWater: totalWater, duration: 30, isPouring: false, isDripping: true, desc: 'Presionar suave y parejo.' }
    ]
  },
  switch: {
    id: 'switch',
    name: 'Hario Switch',
    defaultRatio: 15.5,
    defaultCoffee: 16,
    baseClicks: 21,
    baseTemp: 93,
    supportsStyles: false,
    calculateSteps: (coffee, totalWater) => {
      const bloom = Math.min(totalWater, Math.round(coffee * 3));
      return [
        { name: 'Bloom Abierto', targetWater: bloom, duration: 35, isPouring: true, isDripping: true, desc: 'Válvula abierta para desgasificar.' },
        { name: 'Cerrar + Vertido', targetWater: totalWater, duration: 35, isPouring: true, isDripping: false, desc: 'Cerrar válvula y completar agua.' },
        { name: 'Inmersión', targetWater: totalWater, duration: 60, isPouring: false, isDripping: false, desc: 'Extracción uniforme cerrada.' },
        { name: 'Abrir (Drawdown)', targetWater: totalWater, duration: 50, isPouring: false, isDripping: true, desc: 'Abrir válvula hasta cama plana.' }
      ];
    }
  }
};

const FILTERS_DATA = {
  sibarist: { name: 'Sibarist FAST', clickAdjust: -2, tempAdjust: 0.5 },
  origami_cone: { name: 'Origami / Wave Papel', clickAdjust: -1, tempAdjust: 0 },
  cafec_abaca: { name: 'Cafec Abaca / T-90', clickAdjust: -1, tempAdjust: 0 },
  hario_white: { name: 'Hario V60 Blanco', clickAdjust: 1, tempAdjust: 0 },
  hario_natural: { name: 'Hario Sin Blanquear', clickAdjust: 1, tempAdjust: 0 },
  chemex_bonded: { name: 'Chemex Bonded', clickAdjust: 4, tempAdjust: 1.0 },
  metal_mesh: { name: 'Malla Metálica / AeroPress', clickAdjust: -1, tempAdjust: -0.5 }
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.round(totalSeconds));
  const m = Math.floor(safe / 60).toString().padStart(2, '0');
  const s = (safe % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

class BaristaSuiteApp {
  constructor() {
    this.currentMethod = 'v60';
    this.currentPourStyle = 'standard';
    this.currentRoast = 'light';
    this.currentClicks = 20;
    this.recommendedClicks = 20;
    this.currentTemp = 94.0;
    this.recommendedTemp = 94.0;
    this.isRedClix = false;
    this.manualClicksOverride = false;
    this.manualTempOverride = false;
    this.soundEnabled = true;
    this.wakeLock = null;
    this.pendingDeleteId = null;

    this.isEditingPourSteps = false;
    this.hasCustomPourSteps = false;

    this.difluid = {
      device: null,
      server: null,
      characteristic: null,
      isConnected: false,
      lastTemp: null
    };

    this.customRecipes = JSON.parse(localStorage.getItem('red_coffee_recipes') || '[]');

    this.timerState = {
      isRunning: false,
      isPaused: false,
      isFinished: false,
      currentStepIndex: 0,
      elapsedTotal: 0,
      elapsedStep: 0,
      steps: [],
      interval: null
    };

    this.audioCtx = null;

    this.initElements();
    this.drawBrewChartGridAndRatios();
    this.bindEvents();
    this.setMethod('v60');
    this.updateTDSCalc();
    this.renderCustomRecipes();
    this.initDiFluidUIState();
  }

  initElements() {
    this.tabs = document.querySelectorAll('.tab-btn');
    this.views = document.querySelectorAll('.view-section');
    this.pourLiveDot = document.getElementById('pour-live-dot');
    this.recipesCountBadge = document.getElementById('recipes-count-badge');

    // HUD in Info
    this.hudMethodTitle = document.getElementById('hud-method-title');
    this.hudMethodSubtitle = document.getElementById('hud-method-subtitle');
    this.hudClicks = document.getElementById('hud-clicks');
    this.hudTemp = document.getElementById('hud-temp');
    this.hudTime = document.getElementById('hud-time');
    this.btnGoPour = document.getElementById('btn-go-pour');

    // Method & Style
    this.pourStyleSelect = document.getElementById('pour-style-select');

    // Free Dose / Water / Ratio
    this.inputCoffee = document.getElementById('calc-coffee');
    this.inputWater = document.getElementById('calc-water');
    this.inputRatio = document.getElementById('calc-ratio');
    this.sliderRatio = document.getElementById('calc-ratio-slider');
    this.calcSummaryGrams = document.getElementById('calc-summary-grams');

    // Grain, Roast, Filter
    this.selectFilter = document.getElementById('bean-filter-select');
    this.selectVariety = document.getElementById('bean-variety-select');
    this.inputCustomVariety = document.getElementById('bean-variety-custom');
    this.selectProcess = document.getElementById('bean-process-select');
    this.selectDensity = document.getElementById('bean-density-select');
    this.inputOrigin = document.getElementById('bean-origin-input');
    this.inputNotes = document.getElementById('bean-notes-input');
    this.roastPills = document.querySelectorAll('.roast-pill');

    // C40 & Temperature
    this.clicksSlider = document.getElementById('clicks-slider');
    this.clicksValueDisplay = document.getElementById('clicks-value-display');
    this.clicksRedclixEquiv = document.getElementById('clicks-redclix-equiv');
    this.clicksRecBadge = document.getElementById('clicks-rec-badge');
    this.btnApplyRecClicks = document.getElementById('btn-apply-rec-clicks');
    this.btnToggleRedclix = document.getElementById('btn-toggle-redclix');
    this.btnClicksMinus = document.getElementById('btn-clicks-minus');
    this.btnClicksPlus = document.getElementById('btn-clicks-plus');
    this.grindMicronsDisplay = document.getElementById('grind-microns-display');
    this.grindTextureLabel = document.getElementById('grind-texture-label');

    this.inputTemp = document.getElementById('input-temp');
    this.tempRecBadge = document.getElementById('temp-rec-badge');
    this.btnApplyRecTemp = document.getElementById('btn-apply-rec-temp');
    this.btnTempMinus = document.getElementById('btn-temp-minus');
    this.btnTempPlus = document.getElementById('btn-temp-plus');
    this.timeDisplay = document.getElementById('time-display');

    // Recommendations
    this.smartRiskPill = document.getElementById('smart-risk-pill');
    this.smartAlertsList = document.getElementById('smart-alerts-list');
    this.baristaRecGrid = document.getElementById('barista-recommendations-grid');

    // Pour Section
    this.btnToggleSound = document.getElementById('btn-toggle-sound');
    this.btnToggleWakeLock = document.getElementById('btn-toggle-wakelock');

    this.timerStepNumber = document.getElementById('timer-step-number');
    this.timerStepName = document.getElementById('timer-step-name');
    this.timerStepDesc = document.getElementById('timer-step-desc');
    this.timerDisplay = document.getElementById('timer-time');
    this.timerStepRemaining = document.getElementById('timer-step-remaining');
    this.timerStepWater = document.getElementById('timer-step-water');
    this.timerStepDelta = document.getElementById('timer-step-delta');
    this.timerProgressBar = document.getElementById('timer-progress-bar');
    this.timerTotalProgressLabel = document.getElementById('timer-total-progress-label');
    this.timerNextStepText = document.getElementById('timer-next-step-text');
    this.pourTotalDurationBadge = document.getElementById('pour-total-duration-badge');
    this.timerStepsList = document.getElementById('timer-steps-list');

    this.btnToggleEditPour = document.getElementById('btn-toggle-edit-pour');
    this.btnAddPourStep = document.getElementById('btn-add-pour-step');
    this.btnRestorePourSteps = document.getElementById('btn-restore-pour-steps');

    this.btnTimerToggle = document.getElementById('btn-timer-toggle');
    this.btnTimerReset = document.getElementById('btn-timer-reset');
    this.btnStepPrev = document.getElementById('btn-step-prev');
    this.btnStepNext = document.getElementById('btn-step-next');
    this.btnTimeMinus5 = document.getElementById('btn-time-minus5');
    this.btnTimePlus5 = document.getElementById('btn-time-plus5');

    // Pour Visualizer
    this.animPourStatusText = document.getElementById('anim-pour-status-text');
    this.animFlowRateBadge = document.getElementById('anim-flow-rate-badge');
    this.animStreamElements = document.querySelectorAll('.anim-stream-line');
    this.animRipples = document.querySelectorAll('.anim-ripple-effect');
    this.animCoffeeBed = document.getElementById('anim-coffee-bed');
    this.animBedWaterPct = document.getElementById('anim-bed-water-pct');
    this.animDripDrops = document.querySelectorAll('.anim-drip-drop');
    this.animServerFill = document.getElementById('anim-server-fill');

    // DiFluid BLE
    this.difluidStatusDot = document.getElementById('difluid-status-dot');
    this.difluidStatusText = document.getElementById('difluid-status-text');
    this.btnDifluidConnect = document.getElementById('btn-difluid-connect');
    this.btnDifluidMeasure = document.getElementById('btn-difluid-measure');
    this.difluidTelemetryBar = document.getElementById('difluid-telemetry-bar');
    this.difluidLastTds = document.getElementById('difluid-last-tds');
    this.difluidLastTemp = document.getElementById('difluid-last-temp');

    // TDS & Brew Chart
    this.tdsCoffee = document.getElementById('tds-coffee');
    this.tdsBeverage = document.getElementById('tds-beverage');
    this.tdsWaterUsed = document.getElementById('tds-water-used');
    this.tdsPercent = document.getElementById('tds-percent');
    this.btnSyncTdsRecipe = document.getElementById('btn-sync-tds-recipe');
    this.tdsResultEY = document.getElementById('tds-result-ey');
    this.tdsResultTDS = document.getElementById('tds-result-tds');
    this.tdsResultLBR = document.getElementById('tds-result-lbr');
    this.tdsResultRetention = document.getElementById('tds-result-retention');
    this.tdsBadge = document.getElementById('tds-badge');
    this.tdsExplanation = document.getElementById('tds-explanation');
    this.tdsActionAdvice = document.getElementById('tds-action-advice');
    this.brewChartGrid = document.getElementById('brew-chart-grid');
    this.brewChartRatioLines = document.getElementById('brew-chart-ratio-lines');
    this.brewChartPoint = document.getElementById('brew-chart-point');
    this.brewChartTooltipBg = document.getElementById('brew-chart-tooltip-bg');
    this.brewChartTooltipText = document.getElementById('brew-chart-tooltip-text');

    // Recipes & Modal
    this.recipesContainer = document.getElementById('recipes-container');
    this.recipesSearch = document.getElementById('recipes-search');
    this.recipesFilterMethod = document.getElementById('recipes-filter-method');
    this.saveModal = document.getElementById('save-recipe-modal');
    this.btnOpenSaveModal = document.getElementById('btn-open-save-modal');
    this.btnCloseSaveModal = document.getElementById('btn-close-save-modal');
    this.btnCancelSaveModal = document.getElementById('btn-cancel-save-modal');
    this.btnConfirmSaveRecipe = document.getElementById('btn-confirm-save-recipe');
    this.modalRecipeName = document.getElementById('modal-recipe-name');
    this.modalRecipeRating = document.getElementById('modal-recipe-rating');
    this.modalIncludeTds = document.getElementById('modal-include-tds');
    this.modalRecipeNotes = document.getElementById('modal-recipe-notes');
    this.modalRecipePreview = document.getElementById('modal-recipe-preview');
    this.toastContainer = document.getElementById('toast-container');
  }

  bindEvents() {
    this.tabs.forEach(tab => {
      tab.addEventListener('click', () => this.switchView(tab.dataset.target));
    });

    this.btnGoPour.addEventListener('click', () => this.switchView('view-pour'));

    document.querySelectorAll('[data-method]').forEach(btn => {
      btn.addEventListener('click', (e) => this.setMethod(e.currentTarget.dataset.method));
    });

    this.pourStyleSelect.addEventListener('change', () => {
      this.currentPourStyle = this.pourStyleSelect.value;
      this.hasCustomPourSteps = false;
      if (!this.timerState.isRunning) this.setupTimerSteps();
      this.updateAllDisplays();
    });

    this.roastPills.forEach(pill => {
      pill.addEventListener('click', () => {
        this.setRoastUI(pill.dataset.roast);
        this.runSmartRecommendationEngine();
      });
    });

    this.selectFilter.addEventListener('change', () => this.runSmartRecommendationEngine());
    this.selectVariety.addEventListener('change', () => {
      this.inputCustomVariety.classList.toggle('hidden', this.selectVariety.value !== 'otro');
      this.runSmartRecommendationEngine();
    });
    this.selectProcess.addEventListener('change', () => this.runSmartRecommendationEngine());
    this.selectDensity.addEventListener('change', () => this.runSmartRecommendationEngine());

    // Comandante C40 controls
    this.clicksSlider.addEventListener('input', (e) => {
      this.manualClicksOverride = true;
      this.currentClicks = parseInt(e.target.value, 10);
      this.updateGrindDisplays();
      this.evaluateAndRenderRecommendations();
    });

    this.btnClicksMinus.addEventListener('click', () => {
      if (this.currentClicks > 8) {
        this.manualClicksOverride = true;
        this.currentClicks--;
        this.clicksSlider.value = this.currentClicks;
        this.updateGrindDisplays();
        this.evaluateAndRenderRecommendations();
      }
    });

    this.btnClicksPlus.addEventListener('click', () => {
      if (this.currentClicks < 40) {
        this.manualClicksOverride = true;
        this.currentClicks++;
        this.clicksSlider.value = this.currentClicks;
        this.updateGrindDisplays();
        this.evaluateAndRenderRecommendations();
      }
    });

    this.btnApplyRecClicks.addEventListener('click', () => {
      this.manualClicksOverride = false;
      this.currentClicks = this.recommendedClicks;
      this.clicksSlider.value = this.currentClicks;
      this.updateGrindDisplays();
      this.evaluateAndRenderRecommendations();
      this.showToast(`Molienda: ${this.formatClicksDisplay(this.currentClicks)}`);
    });

    this.btnToggleRedclix.addEventListener('click', () => {
      this.isRedClix = !this.isRedClix;
      this.btnToggleRedclix.textContent = this.isRedClix ? 'Red Clix (2×)' : 'Estándar';
      this.btnToggleRedclix.classList.toggle('border-zinc-400', this.isRedClix);
      this.btnToggleRedclix.classList.toggle('text-zinc-100', this.isRedClix);
      this.updateGrindDisplays();
      this.evaluateAndRenderRecommendations();
    });

    // Free Temperature Controls (direct input + steppers)
    this.inputTemp.addEventListener('input', () => {
      const val = parseFloat(this.inputTemp.value);
      if (!Number.isNaN(val)) {
        this.manualTempOverride = true;
        this.currentTemp = val;
        this.updateTempDisplays(true);
        this.evaluateAndRenderRecommendations();
      }
    });

    this.btnTempMinus.addEventListener('click', () => {
      this.manualTempOverride = true;
      this.currentTemp = Math.max(20, Math.round((this.currentTemp - 0.5) * 10) / 10);
      this.updateTempDisplays();
      this.evaluateAndRenderRecommendations();
    });

    this.btnTempPlus.addEventListener('click', () => {
      this.manualTempOverride = true;
      this.currentTemp = Math.min(100, Math.round((this.currentTemp + 0.5) * 10) / 10);
      this.updateTempDisplays();
      this.evaluateAndRenderRecommendations();
    });

    this.btnApplyRecTemp.addEventListener('click', () => {
      this.manualTempOverride = false;
      this.currentTemp = this.recommendedTemp;
      this.updateTempDisplays();
      this.evaluateAndRenderRecommendations();
      this.showToast(`Temperatura: ${this.currentTemp.toFixed(1)}°C`);
    });

    // FREE DOSE & WATER: editing coffee or water does NOT overwrite the other; it computes Ratio!
    this.inputCoffee.addEventListener('input', () => this.updateFreeDoseOrWater());
    this.inputWater.addEventListener('input', () => this.updateFreeDoseOrWater());

    // Editing Ratio explicitly scales Water from current Coffee
    this.inputRatio.addEventListener('input', () => {
      this.sliderRatio.value = this.inputRatio.value;
      this.updateFromRatio();
    });
    this.sliderRatio.addEventListener('input', () => {
      this.inputRatio.value = this.sliderRatio.value;
      this.updateFromRatio();
    });

    // Pour Timer & Custom Editor
    this.btnTimerToggle.addEventListener('click', () => this.toggleTimer());
    this.btnTimerReset.addEventListener('click', () => this.resetTimer());
    this.btnStepPrev.addEventListener('click', () => this.jumpToStep(this.timerState.currentStepIndex - 1));
    this.btnStepNext.addEventListener('click', () => this.jumpToStep(this.timerState.currentStepIndex + 1));
    this.btnTimeMinus5.addEventListener('click', () => this.adjustTimerSeconds(-5));
    this.btnTimePlus5.addEventListener('click', () => this.adjustTimerSeconds(5));

    this.btnToggleEditPour.addEventListener('click', () => {
      this.isEditingPourSteps = !this.isEditingPourSteps;
      this.btnToggleEditPour.textContent = this.isEditingPourSteps ? '✓ Listo' : '✎ Editar vertidos';
      this.btnToggleEditPour.classList.toggle('bg-zinc-100', this.isEditingPourSteps);
      this.btnToggleEditPour.classList.toggle('text-zinc-950', this.isEditingPourSteps);
      this.btnToggleEditPour.classList.toggle('font-semibold', this.isEditingPourSteps);
      this.btnAddPourStep.classList.toggle('hidden', !this.isEditingPourSteps);
      this.btnRestorePourSteps.classList.toggle('hidden', !this.isEditingPourSteps);
      this.renderTimerStepsList();
    });

    this.btnAddPourStep.addEventListener('click', () => this.addCustomPourStep());
    this.btnRestorePourSteps.addEventListener('click', () => {
      this.hasCustomPourSteps = false;
      this.setupTimerSteps();
      this.showToast('Plantilla restaurada');
    });

    this.btnToggleSound.addEventListener('click', () => {
      this.soundEnabled = !this.soundEnabled;
      this.btnToggleSound.textContent = this.soundEnabled ? '🔊 Audio' : '🔇 Silencio';
      this.btnToggleSound.classList.toggle('text-zinc-500', !this.soundEnabled);
    });

    this.btnToggleWakeLock.addEventListener('click', () => this.toggleWakeLock());

    document.addEventListener('keydown', (e) => {
      if (e.code !== 'Space') return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const pourView = document.getElementById('view-pour');
      if (pourView && !pourView.classList.contains('hidden')) {
        e.preventDefault();
        this.toggleTimer();
      }
    });

    // DiFluid BLE
    this.btnDifluidConnect.addEventListener('click', () => this.toggleDiFluidConnection());
    this.btnDifluidMeasure.addEventListener('click', () => this.triggerDiFluidMeasure());

    // TDS Calculator
    this.tdsCoffee.addEventListener('input', () => this.updateTDSCalc());
    this.tdsBeverage.addEventListener('input', () => this.updateTDSCalc());
    this.tdsWaterUsed.addEventListener('input', () => this.updateTDSCalc());
    this.tdsPercent.addEventListener('input', () => this.updateTDSCalc());

    document.querySelectorAll('.tds-step-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const delta = parseFloat(btn.dataset.tdsDelta) || 0;
        const curr = parseFloat(this.tdsPercent.value) || 1.35;
        const next = Math.max(0.1, Math.min(5, Math.round((curr + delta) * 100) / 100));
        this.tdsPercent.value = next.toFixed(2);
        this.updateTDSCalc();
      });
    });

    this.btnSyncTdsRecipe.addEventListener('click', () => {
      const coffee = parseFloat(this.inputCoffee.value) || 15;
      const water = parseFloat(this.inputWater.value) || 240;
      const estBev = Math.max(10, Math.round(water - coffee * 2.1));
      this.tdsCoffee.value = coffee;
      this.tdsWaterUsed.value = water;
      this.tdsBeverage.value = estBev;
      this.updateTDSCalc();
      this.showToast('Sincronizado desde Info');
    });

    // Recipes & Modal
    this.recipesSearch.addEventListener('input', () => this.renderCustomRecipes());
    this.recipesFilterMethod.addEventListener('change', () => this.renderCustomRecipes());

    this.btnOpenSaveModal.addEventListener('click', () => this.openSaveModal());
    this.btnCloseSaveModal.addEventListener('click', () => this.closeSaveModal());
    this.btnCancelSaveModal.addEventListener('click', () => this.closeSaveModal());
    this.btnConfirmSaveRecipe.addEventListener('click', () => this.confirmSaveRecipe());
    this.saveModal.addEventListener('click', (e) => {
      if (e.target === this.saveModal) this.closeSaveModal();
    });
  }

  switchView(targetId) {
    this.tabs.forEach(t => t.classList.toggle('active', t.dataset.target === targetId));
    this.views.forEach(v => v.classList.toggle('hidden', v.id !== targetId));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  setRoastUI(roastKey) {
    this.currentRoast = roastKey;
    this.roastPills.forEach(p => {
      const active = p.dataset.roast === roastKey;
      p.classList.toggle('bg-zinc-100', active);
      p.classList.toggle('text-zinc-950', active);
      p.classList.toggle('border-zinc-200', active);
      p.classList.toggle('font-semibold', active);
      p.classList.toggle('bg-zinc-950', !active);
      p.classList.toggle('text-zinc-400', !active);
      p.classList.toggle('border-zinc-800', !active);
    });
  }

  setMethod(methodKey) {
    if (!METHODS[methodKey]) return;
    this.currentMethod = methodKey;
    this.manualClicksOverride = false;
    this.manualTempOverride = false;
    this.hasCustomPourSteps = false;

    document.querySelectorAll('[data-method]').forEach(btn => {
      const active = btn.dataset.method === methodKey;
      btn.classList.toggle('border-zinc-200', active);
      btn.classList.toggle('bg-zinc-800/70', active);
      btn.classList.toggle('text-zinc-100', active);
      btn.classList.toggle('border-zinc-800', !active);
      btn.classList.toggle('bg-zinc-950/60', !active);
      btn.classList.toggle('text-zinc-400', !active);
    });

    const m = METHODS[methodKey];
    this.pourStyleSelect.disabled = !m.supportsStyles;
    this.pourStyleSelect.classList.toggle('opacity-50', !m.supportsStyles);
    if (!m.supportsStyles) {
      this.pourStyleSelect.value = 'standard';
      this.currentPourStyle = 'standard';
    }

    if (methodKey === 'chemex') this.selectFilter.value = 'chemex_bonded';
    else if (methodKey === 'aeropress') this.selectFilter.value = 'metal_mesh';
    else if (this.selectFilter.value === 'chemex_bonded') this.selectFilter.value = 'hario_white';

    this.inputCoffee.value = m.defaultCoffee;
    this.inputRatio.value = m.defaultRatio;
    this.sliderRatio.value = m.defaultRatio;
    this.inputWater.value = Math.round(m.defaultCoffee * m.defaultRatio);

    this.runSmartRecommendationEngine();
    this.updateFreeDoseOrWater();
  }

  // --- FREE DOSE / WATER / RATIO HANDLERS --- //
  updateFreeDoseOrWater() {
    const coffee = parseFloat(this.inputCoffee.value) || 0;
    const water = parseFloat(this.inputWater.value) || 0;

    if (coffee > 0 && water > 0) {
      const ratio = Math.round((water / coffee) * 10) / 10;
      this.inputRatio.value = Number.isInteger(ratio) ? ratio : ratio.toFixed(1);
      this.sliderRatio.value = Math.min(22, Math.max(8, ratio));
    }

    this.refreshAfterDoseChange();
  }

  updateFromRatio() {
    const coffee = parseFloat(this.inputCoffee.value) || 0;
    const ratio = parseFloat(this.inputRatio.value) || 0;

    if (coffee > 0 && ratio > 0) {
      const water = Math.round(coffee * ratio * 10) / 10;
      this.inputWater.value = Number.isInteger(water) ? water : water.toFixed(1);
    }

    this.refreshAfterDoseChange();
  }

  refreshAfterDoseChange() {
    const coffee = parseFloat(this.inputCoffee.value) || 0;
    const water = parseFloat(this.inputWater.value) || 0;
    const estBeverage = Math.max(0, Math.round(water - coffee * 2.1));

    if (this.calcSummaryGrams) {
      this.calcSummaryGrams.textContent = `${this.inputCoffee.value || 0}g / ${this.inputWater.value || 0}g · ~${estBeverage}g en taza`;
    }

    if (!this.timerState.isRunning && !this.hasCustomPourSteps) {
      this.setupTimerSteps();
    }
    this.evaluateAndRenderRecommendations();
    this.updateAllDisplays();
  }

  // --- SMART RECOMMENDATION ENGINE --- //
  runSmartRecommendationEngine() {
    const method = METHODS[this.currentMethod];
    const filterKey = this.selectFilter.value;
    const filter = FILTERS_DATA[filterKey] || FILTERS_DATA.hario_white;
    const variety = this.selectVariety.value;
    const process = this.selectProcess.value;
    const density = this.selectDensity.value;
    const roast = this.currentRoast;

    let recClicks = method.baseClicks + (filter.clickAdjust || 0);
    if (process === 'natural' || process === 'anaerobico' || process === 'experimental') recClicks += 2;
    else if (process === 'honey') recClicks += 1;
    else if (process === 'lavado') recClicks -= 1;

    if (variety === 'etiopia' || variety === 'kenya') recClicks += 1.5;
    else if (variety === 'geisha' || variety === 'pink_bourbon') recClicks -= 0.5;

    if (density === 'high') recClicks += 0.5;
    else if (density === 'low') recClicks -= 0.5;

    if (roast === 'nordic') recClicks -= 1.5;
    else if (roast === 'light') recClicks -= 1;
    else if (roast === 'dark') recClicks += 3;

    recClicks = Math.max(10, Math.min(36, Math.round(recClicks)));
    this.recommendedClicks = recClicks;

    if (!this.manualClicksOverride) {
      this.currentClicks = recClicks;
      this.clicksSlider.value = recClicks;
    }

    let recTemp = 93.0;
    if (roast === 'nordic') recTemp = 96.0;
    else if (roast === 'light') recTemp = 94.0;
    else if (roast === 'medium') recTemp = 91.0;
    else if (roast === 'dark') recTemp = 86.0;

    if (process === 'natural' || process === 'anaerobico' || process === 'experimental') recTemp -= 1.5;
    else if (process === 'lavado') recTemp += 0.5;

    if (density === 'high') recTemp += 1.0;
    else if (density === 'low') recTemp -= 1.0;

    recTemp += (filter.tempAdjust || 0);
    if (this.currentMethod === 'aeropress') recTemp -= 3.0;

    recTemp = Math.max(82, Math.min(98, Math.round(recTemp * 2) / 2));
    this.recommendedTemp = recTemp;

    if (!this.manualTempOverride) {
      this.currentTemp = recTemp;
    }

    this.updateGrindDisplays();
    this.updateTempDisplays();
    this.evaluateAndRenderRecommendations();
  }

  formatClicksDisplay(stdClicks) {
    return this.isRedClix ? `${stdClicks * 2} Red Clix` : `${stdClicks} clicks`;
  }

  updateGrindDisplays() {
    const std = this.currentClicks;
    const rec = this.recommendedClicks;
    const microns = Math.round(std * 30 + 150);

    if (this.isRedClix) {
      this.clicksValueDisplay.textContent = `${std * 2} clicks`;
      this.clicksRedclixEquiv.textContent = `Estándar: ${std}`;
      this.clicksRecBadge.textContent = `Rec: ${rec * 2} RC`;
    } else {
      this.clicksValueDisplay.textContent = `${std} clicks`;
      this.clicksRedclixEquiv.textContent = `Red Clix: ${std * 2}`;
      this.clicksRecBadge.textContent = `Rec: ${rec}`;
    }

    this.grindMicronsDisplay.textContent = `~${microns - 40} - ${microns + 40} µm`;

    let texture = 'Sal media';
    if (std <= 14) texture = 'Sal muy fina';
    else if (std <= 18) texture = 'Sal fina';
    else if (std <= 22) texture = 'Sal fina-media';
    else if (std <= 27) texture = 'Azúcar de mesa';
    else texture = 'Sal gruesa';
    this.grindTextureLabel.textContent = texture;

    this.updateAllDisplays();
  }

  updateTempDisplays(fromDirectInput = false) {
    if (!fromDirectInput) {
      this.inputTemp.value = this.currentTemp.toFixed(1);
    }
    this.tempRecBadge.textContent = `Rec: ${this.recommendedTemp.toFixed(1)}°C`;
    this.updateAllDisplays();
  }

  getEstimatedTimeWindow() {
    const baseDuration = this.timerState.steps.reduce((acc, s) => acc + s.duration, 0);
    const filterKey = this.selectFilter.value;
    const process = this.selectProcess.value;
    const variety = this.selectVariety.value;
    const coffee = parseFloat(this.inputCoffee.value) || 15;

    let offset = 0;
    if (!this.hasCustomPourSteps) {
      offset += (this.recommendedClicks - this.currentClicks) * 6;
      if (filterKey === 'sibarist') offset -= 25;
      if (filterKey === 'chemex_bonded') offset += 20;
      if (process === 'natural' || process === 'anaerobico' || process === 'experimental') offset += 10;
      if (variety === 'etiopia') offset += 10;
      if (coffee > 22) offset += Math.round((coffee - 20) * 1.5);
    }

    const center = Math.max(60, baseDuration + offset);
    const minSec = Math.max(45, center - 15);
    const maxSec = center + 15;
    return {
      minStr: formatClock(minSec),
      maxStr: formatClock(maxSec),
      centerStr: formatClock(center)
    };
  }

  evaluateAndRenderRecommendations() {
    const method = METHODS[this.currentMethod];
    const filterKey = this.selectFilter.value;
    const filter = FILTERS_DATA[filterKey] || FILTERS_DATA.hario_white;
    const process = this.selectProcess.value;
    const variety = this.selectVariety.value;
    const density = this.selectDensity.value;
    const roast = this.currentRoast;
    const clicks = this.currentClicks;
    const temp = this.currentTemp;
    const coffee = parseFloat(this.inputCoffee.value) || method.defaultCoffee;
    const water = parseFloat(this.inputWater.value) || Math.round(coffee * method.defaultRatio);
    const ratio = parseFloat(this.inputRatio.value) || method.defaultRatio;

    const alerts = [];
    const isFermented = process === 'natural' || process === 'anaerobico' || process === 'experimental';

    // Temperature checks
    if (isFermented && temp >= 93.5) {
      alerts.push({
        level: 'warning',
        title: `Temperatura alta (${temp.toFixed(1)}°C) para proceso ${PROCESS_LABELS[process]}`,
        message: `Riesgo de sobre-extracción, notas alcohólicas o astringencia. Sugerencia: bajar hacia ${this.recommendedTemp.toFixed(1)}°C.`
      });
    } else if (roast === 'dark' && temp >= 90.0) {
      alerts.push({
        level: 'warning',
        title: `Temperatura alta (${temp.toFixed(1)}°C) para tueste oscuro`,
        message: `Riesgo de amargor y notas tostadas excesivas. Sugerencia: ${this.recommendedTemp.toFixed(1)}°C.`
      });
    } else if ((roast === 'nordic' || roast === 'light') && temp <= 89.5) {
      alerts.push({
        level: 'warning',
        title: `Temperatura baja (${temp.toFixed(1)}°C) para tueste ${ROAST_LABELS[roast].toLowerCase()}`,
        message: `Riesgo de sub-extracción (acidez agria o salina). Sugerencia: ${this.recommendedTemp.toFixed(1)}°C.`
      });
    } else if (temp - this.recommendedTemp >= 2.0) {
      alerts.push({
        level: 'caution',
        title: `Temperatura por encima de lo sugerido (${temp.toFixed(1)}°C vs ${this.recommendedTemp.toFixed(1)}°C)`,
        message: `Acelera la extracción; vigila amargor o sequedad al final.`
      });
    } else if (this.recommendedTemp - temp >= 2.5) {
      alerts.push({
        level: 'caution',
        title: `Temperatura por debajo de lo sugerido (${temp.toFixed(1)}°C vs ${this.recommendedTemp.toFixed(1)}°C)`,
        message: `Menor extracción de dulzor; vigila sub-extracción.`
      });
    }

    if (density === 'high' && temp < 91.0 && roast !== 'dark' && !alerts.some(a => a.title.includes('Temperatura baja'))) {
      alerts.push({
        level: 'caution',
        title: 'Grano de alta densidad con temperatura moderada',
        message: 'Granos +1800 msnm suelen responder mejor entre 92°C y 95°C.'
      });
    }

    // Grind & Filter checks
    if (this.currentMethod !== 'aeropress' && (filterKey === 'hario_white' || filterKey === 'hario_natural' || filterKey === 'chemex_bonded') && clicks <= 17) {
      alerts.push({
        level: 'warning',
        title: `Riesgo de estancamiento en ${filter.name}`,
        message: `Con ${this.formatClicksDisplay(clicks)} los finos pueden bloquear el filtro. Sube a ${this.formatClicksDisplay(clicks + 3)} o usa Sibarist / Abaca.`
      });
    }

    if ((isFermented || variety === 'etiopia' || variety === 'kenya') && (filterKey === 'hario_white' || filterKey === 'hario_natural') && clicks <= 19) {
      alerts.push({
        level: 'caution',
        title: 'Alta generación de microfinos',
        message: `Evita agitación o swirls agresivos con ${filter.name} para no tapar el drenado.`
      });
    }

    if (filterKey === 'sibarist' && clicks >= 24 && this.currentMethod !== 'chemex') {
      alerts.push({
        level: 'caution',
        title: 'Flujo muy rápido en Sibarist FAST',
        message: `Riesgo de sub-extracción con ${this.formatClicksDisplay(clicks)}. Sugerencia: afinar a ${this.formatClicksDisplay(clicks - 3)}.`
      });
    }

    if (this.recommendedClicks - clicks >= 3 && !alerts.some(a => a.title.includes('estancamiento'))) {
      alerts.push({
        level: 'warning',
        title: `Molienda muy fina (${this.formatClicksDisplay(clicks)})`,
        message: `Riesgo de sobre-extracción y canalización. Sugerido: ${this.formatClicksDisplay(this.recommendedClicks)}.`
      });
    } else if (clicks - this.recommendedClicks >= 3 && !alerts.some(a => a.title.includes('Sibarist'))) {
      alerts.push({
        level: 'caution',
        title: `Molienda gruesa (${this.formatClicksDisplay(clicks)})`,
        message: `Riesgo de sub-extracción o taza ligera. Sugerido: ${this.formatClicksDisplay(this.recommendedClicks)}.`
      });
    }

    // Free Ratio & Dose checks
    if (ratio > 0 && ratio < 13.0 && this.currentMethod !== 'aeropress') {
      alerts.push({
        level: 'caution',
        title: `Ratio corto (1:${ratio})`,
        message: 'Alta concentración con riesgo de sub-extracción. Si sabe agrio, aumenta agua o afina 1–2 clicks.'
      });
    } else if (ratio > 17.8) {
      alerts.push({
        level: 'caution',
        title: `Ratio largo (1:${ratio})`,
        message: 'Riesgo de sobre-extracción en el último tercio o bebida diluida. Considera engrosar +1 click.'
      });
    }

    if (coffee > 0 && coffee < 11 && this.currentMethod !== 'aeropress') {
      alerts.push({
        level: 'caution',
        title: `Dosis pequeña (${coffee}g)`,
        message: 'Lecho poco profundo: afina 1–2 clicks C40 y vierte suave al centro.'
      });
    } else if (coffee > 30 && (this.currentMethod === 'v60' || this.currentMethod === 'origami' || this.currentMethod === 'kalita')) {
      alerts.push({
        level: 'caution',
        title: `Dosis alta (${coffee}g)`,
        message: 'Columna de café profunda: engrosa 2–3 clicks C40 para evitar drenado lento.'
      });
    }

    if (alerts.length === 0) {
      alerts.push({
        level: 'safe',
        title: 'Parámetros equilibrados',
        message: `${this.formatClicksDisplay(clicks)} · ${temp.toFixed(1)}°C · 1:${ratio} con ${filter.name}.`
      });
    }

    this.renderSmartAlerts(alerts);

    // 4 short scannable operational cards
    const bloomWater = Math.min(water, Math.round(coffee * (this.currentMethod === 'chemex' ? 2.5 : 3)));
    const avgFlowRate = ((Math.max(10, water - bloomWater)) / 85).toFixed(1);
    const timeWin = this.getEstimatedTimeWindow();

    this.baristaRecGrid.innerHTML = `
      <div class="bg-zinc-950/70 border border-zinc-800/70 rounded-xl p-3.5 space-y-1">
        <div class="text-[10px] font-mono uppercase text-zinc-500">Molienda & Turbulencia</div>
        <p class="text-zinc-300 leading-relaxed">${this.formatClicksDisplay(clicks)} (${this.grindMicronsDisplay.textContent}). ${(variety === 'etiopia' || isFermented) ? 'Turbulencia baja, centro constante.' : 'Espiral media y swirl suave al final.'}</p>
      </div>
      <div class="bg-zinc-950/70 border border-zinc-800/70 rounded-xl p-3.5 space-y-1">
        <div class="text-[10px] font-mono uppercase text-zinc-500">Bloom & Caudal</div>
        <p class="text-zinc-300 leading-relaxed">Bloom de ${bloomWater}g (${isFermented ? '40–45s' : '35–40s'}). Caudal sugerido ~${avgFlowRate} g/s hasta ${water}g.</p>
      </div>
      <div class="bg-zinc-950/70 border border-zinc-800/70 rounded-xl p-3.5 space-y-1">
        <div class="text-[10px] font-mono uppercase text-zinc-500">Filtro & Agua</div>
        <p class="text-zinc-300 leading-relaxed">${filter.name} a ${temp.toFixed(1)}°C. ${(filterKey === 'hario_natural' || filterKey === 'chemex_bonded') ? 'Purgar abundantemente antes de dosificar.' : 'Enjuague previo para sellar y precalentar.'}</p>
      </div>
      <div class="bg-zinc-950/70 border border-zinc-800/70 rounded-xl p-3.5 space-y-1">
        <div class="text-[10px] font-mono uppercase text-zinc-500">Plan B en Barra</div>
        <p class="text-zinc-300 leading-relaxed">Meta ${timeWin.minStr}–${timeWin.maxStr}. Amargo → +2 clicks · Agrio → -2 clicks.</p>
      </div>
    `;
  }

  renderSmartAlerts(alerts) {
    const hasWarning = alerts.some(a => a.level === 'warning');
    const hasCaution = alerts.some(a => a.level === 'caution');

    if (hasWarning) {
      this.smartRiskPill.className = 'px-2.5 py-0.5 rounded-md text-[11px] font-mono font-medium border bg-rose-950/70 border-rose-700/70 text-rose-200';
      this.smartRiskPill.textContent = 'Riesgo';
    } else if (hasCaution) {
      this.smartRiskPill.className = 'px-2.5 py-0.5 rounded-md text-[11px] font-mono font-medium border bg-amber-950/60 border-amber-700/60 text-amber-200';
      this.smartRiskPill.textContent = 'Precaución';
    } else {
      this.smartRiskPill.className = 'px-2.5 py-0.5 rounded-md text-[11px] font-mono font-medium border bg-zinc-900 border-zinc-700 text-zinc-300';
      this.smartRiskPill.textContent = 'Balanceado';
    }

    this.smartAlertsList.innerHTML = '';
    alerts.forEach(a => {
      const box = document.createElement('div');
      let cls = 'p-3 rounded-xl border flex items-start gap-2.5 ';
      let titleCls = 'text-xs font-mono font-semibold ';
      let msgCls = 'text-xs leading-relaxed mt-0.5 ';
      let dotCls = 'w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ';

      if (a.level === 'warning') {
        cls += 'bg-rose-950/30 border-rose-800/60';
        titleCls += 'text-rose-200';
        msgCls += 'text-rose-200/80';
        dotCls += 'bg-rose-400';
      } else if (a.level === 'caution') {
        cls += 'bg-amber-950/25 border-amber-800/50';
        titleCls += 'text-amber-200';
        msgCls += 'text-amber-100/80';
        dotCls += 'bg-amber-400';
      } else {
        cls += 'bg-zinc-950/70 border-zinc-800/70';
        titleCls += 'text-zinc-200';
        msgCls += 'text-zinc-400';
        dotCls += 'bg-zinc-400';
      }

      box.className = cls;
      box.innerHTML = `
        <span class="${dotCls}"></span>
        <div>
          <div class="${titleCls}">${escapeHtml(a.title)}</div>
          <p class="${msgCls}">${escapeHtml(a.message)}</p>
        </div>
      `;
      this.smartAlertsList.appendChild(box);
    });
  }

  updateAllDisplays() {
    const method = METHODS[this.currentMethod];
    const filterName = (FILTERS_DATA[this.selectFilter.value] || FILTERS_DATA.hario_white).name;
    const styleName = method.supportsStyles ? POUR_STYLE_LABELS[this.currentPourStyle] : 'Dedicado';
    const timeWin = this.getEstimatedTimeWindow();

    this.hudMethodTitle.textContent = `${method.name} · ${styleName}`;
    this.hudMethodSubtitle.textContent = `${ROAST_LABELS[this.currentRoast]} · ${PROCESS_LABELS[this.selectProcess.value]} · ${filterName}`;
    this.hudClicks.textContent = this.isRedClix ? `${this.currentClicks * 2} RC` : `${this.currentClicks} clks`;
    this.hudTemp.textContent = `${this.currentTemp.toFixed(1)}°C`;
    this.hudTime.textContent = timeWin.centerStr;
    this.timeDisplay.textContent = `${timeWin.minStr} - ${timeWin.maxStr} min`;
  }

  // --- POUR VISUALIZER, TIMER & CUSTOM STEP EDITOR --- //
  setupTimerSteps() {
    const m = METHODS[this.currentMethod];
    const coffee = parseFloat(this.inputCoffee.value) || m.defaultCoffee;
    const water = parseFloat(this.inputWater.value) || Math.round(coffee * m.defaultRatio);

    if (!this.hasCustomPourSteps) {
      this.timerState.steps = m.calculateSteps(coffee, water, this.currentPourStyle);
    }

    this.timerState.currentStepIndex = 0;
    this.timerState.elapsedTotal = 0;
    this.timerState.elapsedStep = 0;
    this.timerState.isFinished = false;

    this.updatePourTotalDurationBadge();
    this.renderTimerStepsList();
    this.updateTimerDisplayUI();
    this.updateAnimationVisuals(false, false, false, false, false);
  }

  updatePourTotalDurationBadge() {
    const totalPlannedSec = this.timerState.steps.reduce((acc, s) => acc + (parseInt(s.duration, 10) || 0), 0);
    this.pourTotalDurationBadge.textContent = `${formatClock(totalPlannedSec)}${this.hasCustomPourSteps ? ' · Personalizado' : ''}`;
  }

  addCustomPourStep() {
    const last = this.timerState.steps[this.timerState.steps.length - 1];
    const nextWater = last ? last.targetWater + 50 : (parseFloat(this.inputWater.value) || 240);
    this.hasCustomPourSteps = true;
    this.timerState.steps.push({
      name: `Vertido ${this.timerState.steps.length + 1}`,
      targetWater: Math.round(nextWater),
      duration: 30,
      isPouring: true,
      isDripping: true,
      desc: ''
    });
    this.updatePourTotalDurationBadge();
    this.renderTimerStepsList();
    this.updateTimerDisplayUI();
  }

  deleteCustomPourStep(idx) {
    if (this.timerState.steps.length <= 1) {
      this.showToast('Debe haber al menos 1 paso');
      return;
    }
    this.hasCustomPourSteps = true;
    this.timerState.steps.splice(idx, 1);
    if (this.timerState.currentStepIndex >= this.timerState.steps.length) {
      this.timerState.currentStepIndex = this.timerState.steps.length - 1;
    }
    this.updatePourTotalDurationBadge();
    this.renderTimerStepsList();
    this.updateTimerDisplayUI();
  }

  renderTimerStepsList() {
    this.timerStepsList.innerHTML = '';

    if (this.isEditingPourSteps) {
      this.timerState.steps.forEach((step, idx) => {
        const typeVal = step.isPouring ? 'pour' : step.isDripping ? 'drip' : 'steep';
        const row = document.createElement('div');
        row.className = 'surface-card rounded-xl p-3 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center text-xs font-mono';
        row.innerHTML = `
          <div class="sm:col-span-4">
            <label class="text-[9px] text-zinc-500 uppercase block mb-0.5">Paso ${idx + 1}</label>
            <input type="text" data-edit-field="name" value="${escapeHtml(step.name)}" class="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-zinc-100 focus:outline-none focus:border-zinc-500">
          </div>
          <div class="sm:col-span-3">
            <label class="text-[9px] text-zinc-500 uppercase block mb-0.5">Tipo</label>
            <select data-edit-field="type" class="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1.5 text-zinc-200 focus:outline-none focus:border-zinc-500">
              <option value="pour" ${typeVal === 'pour' ? 'selected' : ''}>Vertido</option>
              <option value="drip" ${typeVal === 'drip' ? 'selected' : ''}>Pausa / Drenado</option>
              <option value="steep" ${typeVal === 'steep' ? 'selected' : ''}>Inmersión</option>
            </select>
          </div>
          <div class="grid grid-cols-2 gap-2 sm:col-span-4">
            <div>
              <label class="text-[9px] text-zinc-500 uppercase block mb-0.5">Báscula (g)</label>
              <input type="number" data-edit-field="targetWater" min="0" step="1" value="${step.targetWater}" class="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-zinc-100 focus:outline-none focus:border-zinc-500">
            </div>
            <div>
              <label class="text-[9px] text-zinc-500 uppercase block mb-0.5">Tiempo (s)</label>
              <input type="number" data-edit-field="duration" min="1" step="1" value="${step.duration}" class="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-zinc-100 focus:outline-none focus:border-zinc-500">
            </div>
          </div>
          <div class="sm:col-span-1 flex justify-end pt-3 sm:pt-4">
            <button type="button" data-delete-step="${idx}" class="px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-500 hover:text-rose-300 hover:border-rose-800 transition">✕</button>
          </div>
        `;

        row.querySelector('[data-edit-field="name"]').addEventListener('input', (e) => {
          this.hasCustomPourSteps = true;
          step.name = e.target.value;
          this.updateTimerDisplayUI();
        });
        row.querySelector('[data-edit-field="type"]').addEventListener('change', (e) => {
          this.hasCustomPourSteps = true;
          const v = e.target.value;
          step.isPouring = v === 'pour';
          step.isDripping = v === 'pour' || v === 'drip';
          this.updateTimerDisplayUI();
        });
        row.querySelector('[data-edit-field="targetWater"]').addEventListener('input', (e) => {
          this.hasCustomPourSteps = true;
          step.targetWater = Math.max(0, parseFloat(e.target.value) || 0);
          this.updateTimerDisplayUI();
        });
        row.querySelector('[data-edit-field="duration"]').addEventListener('input', (e) => {
          this.hasCustomPourSteps = true;
          step.duration = Math.max(1, parseInt(e.target.value, 10) || 1);
          this.updatePourTotalDurationBadge();
          this.updateTimerDisplayUI();
        });
        row.querySelector(`[data-delete-step="${idx}"]`).addEventListener('click', () => this.deleteCustomPourStep(idx));

        this.timerStepsList.appendChild(row);
      });
      return;
    }

    let accTime = 0;
    let prevWater = 0;

    this.timerState.steps.forEach((step, idx) => {
      const startTime = accTime;
      const endTime = accTime + step.duration;
      accTime = endTime;

      const deltaWater = Math.max(0, step.targetWater - prevWater);
      prevWater = step.targetWater;
      const flowRate = step.isPouring && deltaWater > 0 ? `${(deltaWater / step.duration).toFixed(1)} g/s` : '';

      const isCurrent = idx === this.timerState.currentStepIndex && !this.timerState.isFinished;
      const isCompleted = idx < this.timerState.currentStepIndex || this.timerState.isFinished;

      const item = document.createElement('button');
      item.type = 'button';
      item.className = `w-full text-left px-3.5 py-3 rounded-xl border text-xs flex items-center justify-between gap-3 transition-all ${
        isCurrent
          ? 'bg-zinc-900 border-zinc-400 text-zinc-100'
          : isCompleted
          ? 'bg-zinc-950/40 border-zinc-900 text-zinc-600'
          : 'bg-zinc-900/35 border-zinc-800/70 text-zinc-300 hover:border-zinc-700'
      }`;

      item.innerHTML = `
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-6 h-6 rounded-full flex items-center justify-center font-mono text-[11px] font-bold flex-shrink-0 ${
            isCurrent ? 'bg-zinc-100 text-zinc-950' : isCompleted ? 'bg-zinc-900 text-zinc-600' : 'bg-zinc-800 text-zinc-300'
          }">
            ${isCompleted ? '✓' : idx + 1}
          </div>
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-semibold ${isCompleted ? 'line-through text-zinc-600' : 'text-zinc-100'}">${escapeHtml(step.name)}</span>
              <span class="text-[10px] font-mono text-zinc-500">${formatClock(startTime)}–${formatClock(endTime)}</span>
              ${flowRate ? `<span class="text-[10px] font-mono text-zinc-400">· ${flowRate}</span>` : ''}
            </div>
            ${step.desc ? `<div class="text-[11px] ${isCompleted ? 'text-zinc-600' : 'text-zinc-500'} truncate">${escapeHtml(step.desc)}</div>` : ''}
          </div>
        </div>
        <div class="text-right font-mono flex-shrink-0">
          <div class="${isCurrent ? 'text-white font-bold text-sm' : 'text-zinc-200 font-semibold'}">${step.targetWater}g</div>
          <div class="text-[10px] text-zinc-500">${deltaWater > 0 ? `+${deltaWater}g` : 'Mantener'} · ${step.duration}s</div>
        </div>
      `;

      item.addEventListener('click', () => this.jumpToStep(idx));
      this.timerStepsList.appendChild(item);
    });
  }

  playBeep(freq = 880, type = 'sine', duration = 0.15) {
    if (!this.soundEnabled) return;
    try {
      if (!this.audioCtx) {
        this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.audioCtx.currentTime);
      gain.gain.setValueAtTime(0.11, this.audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(this.audioCtx.destination);
      osc.start();
      osc.stop(this.audioCtx.currentTime + duration);
    } catch (_) {
      // Ignore audio block
    }
  }

  async toggleWakeLock() {
    if (!('wakeLock' in navigator)) {
      this.showToast('Wake Lock no disponible en este navegador');
      return;
    }
    try {
      if (this.wakeLock) {
        await this.wakeLock.release();
        this.wakeLock = null;
        this.btnToggleWakeLock.textContent = '☀ Pantalla';
        this.btnToggleWakeLock.classList.remove('border-zinc-300', 'text-zinc-100');
      } else {
        this.wakeLock = await navigator.wakeLock.request('screen');
        this.btnToggleWakeLock.textContent = '☀ Activa';
        this.btnToggleWakeLock.classList.add('border-zinc-300', 'text-zinc-100');
        this.wakeLock.addEventListener('release', () => {
          this.wakeLock = null;
          this.btnToggleWakeLock.textContent = '☀ Pantalla';
          this.btnToggleWakeLock.classList.remove('border-zinc-300', 'text-zinc-100');
        });
      }
    } catch (_) {
      this.showToast('No se pudo activar bloqueo de pantalla');
    }
  }

  toggleTimer() {
    if (this.timerState.isFinished) this.resetTimer();

    if (this.timerState.isRunning) {
      clearInterval(this.timerState.interval);
      this.timerState.isRunning = false;
      this.timerState.isPaused = true;
      this.pourLiveDot.classList.add('hidden');
      this.btnTimerToggle.textContent = 'Reanudar';
      this.btnTimerToggle.className = 'px-6 py-3 bg-zinc-100 hover:bg-white text-zinc-950 font-bold rounded-xl transition flex-1 text-sm';
      this.updateAnimationVisuals(false, false, false, true, false);
    } else {
      if (!this.timerState.isPaused && this.timerState.currentStepIndex === 0 && this.timerState.elapsedTotal === 0) {
        this.playBeep(660, 'sine', 0.18);
      }
      this.timerState.isRunning = true;
      this.timerState.isPaused = false;
      this.pourLiveDot.classList.remove('hidden');
      this.btnTimerToggle.textContent = 'Pausar';
      this.btnTimerToggle.className = 'px-6 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-600 font-bold rounded-xl transition flex-1 text-sm';

      const step = this.timerState.steps[this.timerState.currentStepIndex];
      this.updateAnimationVisuals(true, !!step?.isPouring, !!step?.isDripping, false, false);
      this.timerState.interval = setInterval(() => this.timerTick(), 1000);
    }
  }

  timerTick() {
    this.timerState.elapsedTotal++;
    this.timerState.elapsedStep++;

    const currentStep = this.timerState.steps[this.timerState.currentStepIndex];
    if (currentStep && this.timerState.elapsedStep >= currentStep.duration) {
      if (this.timerState.currentStepIndex < this.timerState.steps.length - 1) {
        this.timerState.currentStepIndex++;
        this.timerState.elapsedStep = 0;
        this.playBeep(880, 'triangle', 0.22);
      } else {
        clearInterval(this.timerState.interval);
        this.timerState.isRunning = false;
        this.timerState.isPaused = false;
        this.timerState.isFinished = true;
        this.pourLiveDot.classList.add('hidden');
        this.playBeep(1046, 'sine', 0.3);
        setTimeout(() => this.playBeep(1318, 'sine', 0.4), 220);
        this.btnTimerToggle.textContent = 'Finalizado (Repetir)';
        this.btnTimerToggle.className = 'px-6 py-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-600 font-bold rounded-xl flex-1 text-sm transition';
        this.updateAnimationVisuals(false, false, false, false, true);
        this.renderTimerStepsList();
        this.updateTimerDisplayUI();
        return;
      }
      this.renderTimerStepsList();
    }

    const nextStep = this.timerState.steps[this.timerState.currentStepIndex];
    if (this.timerState.isRunning && nextStep) {
      this.updateAnimationVisuals(true, nextStep.isPouring, nextStep.isDripping, false, false);
    }
    this.updateTimerDisplayUI();
  }

  syncElapsedTotalFromStep() {
    let before = 0;
    for (let i = 0; i < this.timerState.currentStepIndex; i++) {
      before += this.timerState.steps[i].duration;
    }
    this.timerState.elapsedTotal = before + this.timerState.elapsedStep;
  }

  jumpToStep(targetIndex) {
    if (targetIndex < 0 || targetIndex >= this.timerState.steps.length) return;
    this.timerState.isFinished = false;
    this.timerState.currentStepIndex = targetIndex;
    this.timerState.elapsedStep = 0;
    this.syncElapsedTotalFromStep();

    const step = this.timerState.steps[targetIndex];
    this.updateAnimationVisuals(this.timerState.isRunning, step.isPouring, step.isDripping, this.timerState.isPaused, false);
    this.renderTimerStepsList();
    this.updateTimerDisplayUI();
  }

  adjustTimerSeconds(delta) {
    const step = this.timerState.steps[this.timerState.currentStepIndex];
    if (!step) return;
    this.timerState.isFinished = false;
    const nextStepElapsed = this.timerState.elapsedStep + delta;

    if (nextStepElapsed < 0) {
      if (this.timerState.currentStepIndex > 0) {
        this.timerState.currentStepIndex--;
        const prevStep = this.timerState.steps[this.timerState.currentStepIndex];
        this.timerState.elapsedStep = Math.max(0, prevStep.duration + nextStepElapsed);
        this.renderTimerStepsList();
      } else {
        this.timerState.elapsedStep = 0;
      }
    } else if (nextStepElapsed >= step.duration) {
      if (this.timerState.currentStepIndex < this.timerState.steps.length - 1) {
        const overflow = nextStepElapsed - step.duration;
        this.timerState.currentStepIndex++;
        const nextStep = this.timerState.steps[this.timerState.currentStepIndex];
        this.timerState.elapsedStep = Math.min(nextStep.duration - 1, overflow);
        this.renderTimerStepsList();
      } else {
        this.timerState.elapsedStep = step.duration - 1;
      }
    } else {
      this.timerState.elapsedStep = nextStepElapsed;
    }

    this.syncElapsedTotalFromStep();
    const cur = this.timerState.steps[this.timerState.currentStepIndex];
    this.updateAnimationVisuals(this.timerState.isRunning, cur.isPouring, cur.isDripping, this.timerState.isPaused, false);
    this.updateTimerDisplayUI();
  }

  resetTimer() {
    clearInterval(this.timerState.interval);
    this.timerState.isRunning = false;
    this.timerState.isPaused = false;
    this.timerState.isFinished = false;
    this.pourLiveDot.classList.add('hidden');
    this.btnTimerToggle.textContent = 'Iniciar Vertido';
    this.btnTimerToggle.className = 'px-6 py-3 bg-zinc-100 hover:bg-white text-zinc-950 font-bold rounded-xl transition flex-1 text-sm';
    this.setupTimerSteps();
  }

  updateTimerDisplayUI() {
    this.timerDisplay.textContent = formatClock(this.timerState.elapsedTotal);

    const idx = this.timerState.currentStepIndex;
    const steps = this.timerState.steps;
    const currentStep = steps[idx];
    if (!currentStep) return;

    const prevWater = idx > 0 ? steps[idx - 1].targetWater : 0;
    const deltaWater = Math.max(0, currentStep.targetWater - prevWater);
    const totalWater = steps[steps.length - 1]?.targetWater || currentStep.targetWater || 1;
    const totalDuration = steps.reduce((acc, s) => acc + s.duration, 0) || 1;

    const remainingStep = Math.max(0, currentStep.duration - this.timerState.elapsedStep);

    this.timerStepNumber.textContent = `Paso ${idx + 1} de ${steps.length}`;
    this.timerStepName.textContent = currentStep.name;
    this.timerStepDesc.textContent = currentStep.desc || '';
    this.timerStepRemaining.textContent = formatClock(remainingStep);
    this.timerStepWater.textContent = `${currentStep.targetWater}g`;
    this.timerStepDelta.textContent = deltaWater > 0 ? `+${deltaWater}g` : 'Mantener';

    if (currentStep.isPouring && deltaWater > 0) {
      this.animFlowRateBadge.textContent = `~${(deltaWater / currentStep.duration).toFixed(1)} g/s`;
    } else if (currentStep.isDripping) {
      this.animFlowRateBadge.textContent = 'Goteo';
    } else {
      this.animFlowRateBadge.textContent = 'Inmersión';
    }

    const stepPct = Math.min(100, (this.timerState.elapsedStep / currentStep.duration) * 100);
    const totalPct = Math.min(100, Math.round((this.timerState.elapsedTotal / totalDuration) * 100));
    this.timerProgressBar.style.width = `${stepPct}%`;
    this.timerTotalProgressLabel.textContent = `${totalPct}%`;

    const bedPct = Math.min(100, Math.round((currentStep.targetWater / totalWater) * 100));
    this.animBedWaterPct.textContent = `${bedPct}%`;
    const serverFillPct = this.timerState.elapsedTotal === 0 && !this.timerState.isRunning
      ? 0
      : Math.min(100, Math.max(10, totalPct));
    this.animServerFill.style.height = `${serverFillPct}%`;

    const nextStep = steps[idx + 1];
    if (nextStep) {
      const nextDelta = Math.max(0, nextStep.targetWater - currentStep.targetWater);
      const nextAction = nextDelta > 0 ? `+${nextDelta}g` : `${nextStep.targetWater}g`;
      this.timerNextStepText.textContent = `Siguiente: ${nextStep.name} · ${nextAction} (${nextStep.duration}s)`;
    } else {
      this.timerNextStepText.textContent = 'Última etapa';
    }
  }

  updateAnimationVisuals(isRunning, isPouring, isDripping, isPaused = false, isFinished = false) {
    if (!this.animPourStatusText) return;

    const showStreams = isRunning && isPouring;
    const showRipples = isRunning && isPouring;
    const showDrips = isRunning && (isPouring || isDripping);

    this.animStreamElements.forEach(el => el.classList.toggle('hidden', !showStreams));
    this.animRipples.forEach(el => el.classList.toggle('hidden', !showRipples));
    this.animDripDrops.forEach(el => el.classList.toggle('hidden', !showDrips));

    if (isFinished) {
      this.animPourStatusText.textContent = '✓ Completo';
      this.animPourStatusText.className = 'text-[11px] font-mono font-semibold text-zinc-200 uppercase tracking-wider';
      this.animCoffeeBed.className = 'w-36 h-8 bg-zinc-900 border border-zinc-600 rounded-full relative overflow-hidden transition-all duration-500 flex items-center justify-center';
      return;
    }

    if (isPaused) {
      this.animPourStatusText.textContent = '❚❚ En pausa';
      this.animPourStatusText.className = 'text-[11px] font-mono font-semibold text-zinc-400 uppercase tracking-wider';
      this.animCoffeeBed.className = 'w-36 h-8 bg-zinc-900 border border-zinc-800 rounded-full relative overflow-hidden opacity-65 flex items-center justify-center';
      return;
    }

    if (isRunning && isPouring) {
      this.animPourStatusText.textContent = '● Vertiendo';
      this.animPourStatusText.className = 'text-[11px] font-mono font-semibold text-zinc-100 uppercase tracking-wider';
      this.animCoffeeBed.className = 'w-36 h-8 bg-zinc-800 border border-zinc-400 rounded-full relative overflow-hidden animate-pulse-active flex items-center justify-center';
    } else if (isRunning && isDripping) {
      this.animPourStatusText.textContent = '○ Drenando';
      this.animPourStatusText.className = 'text-[11px] font-mono font-semibold text-zinc-300 uppercase tracking-wider';
      this.animCoffeeBed.className = 'w-36 h-8 bg-zinc-900 border border-zinc-600 rounded-full relative overflow-hidden animate-breathe flex items-center justify-center';
    } else if (isRunning) {
      this.animPourStatusText.textContent = '◌ Inmersión';
      this.animPourStatusText.className = 'text-[11px] font-mono font-semibold text-zinc-300 uppercase tracking-wider';
      this.animCoffeeBed.className = 'w-36 h-8 bg-zinc-900 border border-zinc-700 rounded-full relative overflow-hidden animate-breathe flex items-center justify-center';
    } else {
      this.animPourStatusText.textContent = 'Listo';
      this.animPourStatusText.className = 'text-[11px] font-mono font-semibold text-zinc-500 uppercase tracking-wider';
      this.animCoffeeBed.className = 'w-36 h-8 bg-zinc-900 border border-zinc-800 rounded-full relative overflow-hidden transition-all duration-500 flex items-center justify-center';
    }
  }

  // --- DIFLUID R2 EXTRACT WEB BLUETOOTH --- //
  initDiFluidUIState() {
    if (!('bluetooth' in navigator)) {
      this.difluidStatusText.textContent = 'Web Bluetooth requiere Chrome / Edge sobre localhost o HTTPS';
    }
  }

  async toggleDiFluidConnection() {
    if (this.difluid.isConnected) this.disconnectDiFluid();
    else await this.connectDiFluid();
  }

  async connectDiFluid() {
    if (!('bluetooth' in navigator)) {
      this.showToast('Web Bluetooth requiere Chrome o Edge');
      return;
    }

    try {
      this.difluidStatusText.textContent = 'Buscando DiFluid R2...';
      const device = await navigator.bluetooth.requestDevice({
        filters: [
          { services: [DIFLUID_SERVICE_UUID] },
          { namePrefix: 'R2' },
          { namePrefix: 'DiFluid' }
        ],
        optionalServices: [DIFLUID_SERVICE_UUID]
      });

      this.difluid.device = device;
      device.addEventListener('gattserverdisconnected', () => this.onDiFluidDisconnected());

      const server = await device.gatt.connect();
      this.difluid.server = server;

      const service = await server.getPrimaryService(DIFLUID_SERVICE_UUID);
      const char = await service.getCharacteristic(DIFLUID_CHAR_UUID);
      this.difluid.characteristic = char;

      await char.startNotifications();
      char.addEventListener('characteristicvaluechanged', (e) => this.handleDiFluidNotification(e));

      this.difluid.isConnected = true;
      this.difluidStatusDot.className = 'w-2 h-2 rounded-full bg-emerald-400 flex-shrink-0';
      this.difluidStatusText.textContent = `Conectado: ${device.name || 'DiFluid R2'}`;
      this.btnDifluidConnect.textContent = 'Desconectar';
      this.btnDifluidConnect.className = 'px-3.5 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 border border-zinc-600 font-semibold rounded-lg transition';
      this.btnDifluidMeasure.disabled = false;
      this.difluidTelemetryBar.classList.remove('hidden');
      this.showToast(`Conectado a ${device.name || 'DiFluid R2'}`);
    } catch (err) {
      if (err && err.name === 'NotFoundError') {
        this.difluidStatusText.textContent = 'Desconectado (Servicio 0x00FF)';
      } else {
        this.difluidStatusText.textContent = `Error BLE: ${err?.message || 'No conectado'}`;
        this.showToast('Error al conectar con DiFluid');
      }
    }
  }

  disconnectDiFluid() {
    try {
      if (this.difluid.device?.gatt?.connected) this.difluid.device.gatt.disconnect();
    } catch (_) {
      // ignore
    }
    this.onDiFluidDisconnected();
  }

  onDiFluidDisconnected() {
    this.difluid.isConnected = false;
    this.difluid.characteristic = null;
    this.difluid.server = null;
    this.difluidStatusDot.className = 'w-2 h-2 rounded-full bg-zinc-600 flex-shrink-0';
    this.difluidStatusText.textContent = 'Desconectado (Servicio 0x00FF)';
    this.btnDifluidConnect.textContent = 'Conectar';
    this.btnDifluidConnect.className = 'px-3.5 py-1.5 bg-zinc-100 hover:bg-white text-zinc-950 font-semibold rounded-lg transition';
    this.btnDifluidMeasure.disabled = true;
  }

  async triggerDiFluidMeasure() {
    if (!this.difluid.isConnected || !this.difluid.characteristic) return;
    try {
      this.difluidStatusText.textContent = 'Midiendo en DiFluid R2...';
      if (typeof this.difluid.characteristic.writeValueWithResponse === 'function') {
        await this.difluid.characteristic.writeValueWithResponse(DIFLUID_MEASURE_CMD);
      } else {
        await this.difluid.characteristic.writeValue(DIFLUID_MEASURE_CMD);
      }
    } catch (err) {
      this.difluidStatusText.textContent = `Error BLE: ${err?.message || 'Medición fallida'}`;
      this.showToast('No se pudo solicitar lectura');
    }
  }

  handleDiFluidNotification(event) {
    const dataView = event.target.value;
    if (!dataView || dataView.byteLength < 6) return;

    const bytes = new Uint8Array(dataView.buffer, dataView.byteOffset, dataView.byteLength);
    if (bytes[0] !== 0xDF || bytes[1] !== 0xDF) return;

    let sum = 0;
    for (let i = 0; i < bytes.length - 1; i++) sum += bytes[i];
    if ((sum & 0xFF) !== bytes[bytes.length - 1]) return;

    const func = bytes[2];
    const dataLen = bytes[4];
    if (bytes.length < 6 + dataLen || dataLen < 1) return;

    const data = bytes.slice(5, 5 + dataLen);
    if (func !== 0x03) return;

    const pkgType = data[0];
    if (pkgType === 0x00 && data.length >= 2) {
      if (data[1] === 3) {
        this.difluidStatusText.textContent = 'Sin líquido detectado en el prisma';
        this.showToast('Sin líquido en DiFluid R2');
      } else if (data[1] === 0) {
        this.difluidStatusText.textContent = `Conectado: ${this.difluid.device?.name || 'DiFluid R2'}`;
      }
    } else if (pkgType === 0x01 && data.length >= 3) {
      let tempC = 0;
      if (data.length >= 5) {
        tempC = (((data[1] << 8) | data[2]) + ((data[3] << 8) | data[4])) / 20.0;
      } else {
        tempC = ((data[1] << 8) | data[2]) / 10.0;
      }
      this.difluid.lastTemp = tempC;
      this.difluidLastTemp.textContent = `${tempC.toFixed(1)}°C`;
    } else if (pkgType === 0x02 && data.length >= 3) {
      const tdsPct = ((data[1] << 8) | data[2]) / 100.0;
      this.tdsPercent.value = tdsPct.toFixed(2);
      this.difluidLastTds.textContent = `${tdsPct.toFixed(2)}%`;
      this.difluidTelemetryBar.classList.remove('hidden');
      this.difluidStatusText.textContent = `Lectura: ${tdsPct.toFixed(2)}% TDS`;
      this.updateTDSCalc();
      this.showToast(`DiFluid R2: ${tdsPct.toFixed(2)}% TDS`);
    }
  }

  // --- TDS & SCA BREW CHART --- //
  drawBrewChartGridAndRatios() {
    if (!this.brewChartGrid || !this.brewChartRatioLines) return;
    const svgNS = 'http://www.w3.org/2000/svg';

    const xForEY = (ey) => 70 + ((ey - 14) / 12) * 560;
    const yForTDS = (tds) => 30 + ((1.80 - tds) / 1.00) * 310;

    [14, 16, 18, 20, 22, 24, 26].forEach(ey => {
      const x = xForEY(ey);
      const isBoundary = ey === 18 || ey === 22;
      const line = document.createElementNS(svgNS, 'line');
      line.setAttribute('x1', x);
      line.setAttribute('y1', 30);
      line.setAttribute('x2', x);
      line.setAttribute('y2', 340);
      line.setAttribute('stroke', isBoundary ? '#52525b' : '#1c1c20');
      line.setAttribute('stroke-width', isBoundary ? '1.2' : '1');
      if (isBoundary) line.setAttribute('stroke-dasharray', '4 3');
      this.brewChartGrid.appendChild(line);

      const label = document.createElementNS(svgNS, 'text');
      label.setAttribute('x', x);
      label.setAttribute('y', 358);
      label.setAttribute('text-anchor', 'middle');
      label.setAttribute('fill', isBoundary ? '#e4e4e7' : '#71717a');
      label.setAttribute('font-family', 'JetBrains Mono, monospace');
      label.setAttribute('font-size', '10');
      label.textContent = `${ey}%`;
      this.brewChartGrid.appendChild(label);
    });

    [0.8, 1.0, 1.15, 1.3, 1.45, 1.6, 1.8].forEach(tds => {
      const y = yForTDS(tds);
      const isBoundary = tds === 1.15 || tds === 1.45;
      const line = document.createElementNS(svgNS, 'line');
      line.setAttribute('x1', 70);
      line.setAttribute('y1', y);
      line.setAttribute('x2', 630);
      line.setAttribute('y2', y);
      line.setAttribute('stroke', isBoundary ? '#52525b' : '#1c1c20');
      line.setAttribute('stroke-width', isBoundary ? '1.2' : '1');
      if (isBoundary) line.setAttribute('stroke-dasharray', '4 3');
      this.brewChartGrid.appendChild(line);

      const label = document.createElementNS(svgNS, 'text');
      label.setAttribute('x', 62);
      label.setAttribute('y', y + 3);
      label.setAttribute('text-anchor', 'end');
      label.setAttribute('fill', isBoundary ? '#e4e4e7' : '#71717a');
      label.setAttribute('font-family', 'JetBrains Mono, monospace');
      label.setAttribute('font-size', '9.5');
      label.textContent = `${tds.toFixed(2)}%`;
      this.brewChartGrid.appendChild(label);
    });

    [14, 15, 16, 17, 18].forEach(ratio => {
      const lbr = ratio - 2.1;
      const pts = [];
      for (let ey = 14; ey <= 26; ey += 0.5) {
        const tds = ey / lbr;
        if (tds >= 0.80 && tds <= 1.80) pts.push({ x: xForEY(ey), y: yForTDS(tds) });
      }
      if (pts.length >= 2) {
        const pathD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
        const path = document.createElementNS(svgNS, 'path');
        path.setAttribute('d', pathD);
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke', '#2a2a2f');
        path.setAttribute('stroke-width', '1');
        path.setAttribute('stroke-dasharray', '2 3');
        this.brewChartRatioLines.appendChild(path);

        const lastPt = pts[pts.length - 1];
        const tag = document.createElementNS(svgNS, 'text');
        tag.setAttribute('x', Math.min(622, lastPt.x - 4));
        tag.setAttribute('y', Math.max(42, lastPt.y - 4));
        tag.setAttribute('text-anchor', 'end');
        tag.setAttribute('fill', '#52525b');
        tag.setAttribute('font-family', 'JetBrains Mono, monospace');
        tag.setAttribute('font-size', '8.5');
        tag.textContent = `1:${ratio}`;
        this.brewChartRatioLines.appendChild(tag);
      }
    });
  }

  updateTDSCalc() {
    const coffeeGrams = parseFloat(this.tdsCoffee.value) || 0;
    const beverageGrams = parseFloat(this.tdsBeverage.value) || 0;
    const waterUsed = parseFloat(this.tdsWaterUsed.value) || 0;
    const tdsVal = parseFloat(this.tdsPercent.value) || 0;

    if (coffeeGrams <= 0 || beverageGrams <= 0 || tdsVal <= 0) {
      this.tdsResultEY.textContent = '0.00%';
      this.tdsResultTDS.textContent = '0.00%';
      this.tdsResultLBR.textContent = '—';
      this.tdsResultRetention.textContent = '—';
      return;
    }

    const ey = (beverageGrams * tdsVal) / coffeeGrams;
    const lbr = beverageGrams / coffeeGrams;
    const retention = waterUsed > beverageGrams ? (waterUsed - beverageGrams) / coffeeGrams : null;

    this.tdsResultEY.textContent = `${ey.toFixed(2)}%`;
    this.tdsResultTDS.textContent = `${tdsVal.toFixed(2)}%`;
    this.tdsResultLBR.textContent = `1 : ${lbr.toFixed(1)}`;
    this.tdsResultRetention.textContent = retention !== null ? `${retention.toFixed(2)} g/g` : '—';

    const eyClamped = Math.max(14, Math.min(26, ey));
    const tdsClamped = Math.max(0.80, Math.min(1.80, tdsVal));
    const px = 70 + ((eyClamped - 14) / 12) * 560;
    const py = 30 + ((1.80 - tdsClamped) / 1.00) * 310;

    this.brewChartPoint.setAttribute('transform', `translate(${px.toFixed(1)}, ${py.toFixed(1)})`);
    this.brewChartTooltipText.textContent = `${ey.toFixed(1)}% · ${tdsVal.toFixed(2)}%`;

    const flipLeft = px > 500;
    const flipDown = py < 60;
    const tx = flipLeft ? -122 : 10;
    const ty = flipDown ? 10 : -24;
    this.brewChartTooltipBg.setAttribute('x', tx);
    this.brewChartTooltipBg.setAttribute('y', ty);
    this.brewChartTooltipText.setAttribute('x', tx + 56);
    this.brewChartTooltipText.setAttribute('y', ty + 14);

    const strength = tdsVal > 1.45 ? 'Fuerte' : tdsVal < 1.15 ? 'Débil' : 'Ideal';
    const extraction = ey > 22.0 ? 'Sobre-extraído' : ey < 18.0 ? 'Sub-extraído' : 'Óptimo';

    if (strength === 'Ideal' && extraction === 'Óptimo') {
      this.tdsBadge.className = 'px-2.5 py-1 bg-zinc-100 text-zinc-950 text-xs font-mono font-bold rounded-md inline-block';
      this.tdsBadge.textContent = 'Zona Óptima SCA · Ideal / Balanceado';
      this.tdsExplanation.textContent = 'Dentro de la ventana óptima (18–22% EY y 1.15–1.45% TDS). Dulzor desarrollado y acidez limpia.';
      this.tdsActionAdvice.textContent = 'Receta calibrada. Puedes guardarla en tu bitácora.';
    } else {
      this.tdsBadge.className = 'px-2.5 py-1 bg-amber-950/60 text-amber-200 border border-amber-700/70 text-xs font-mono font-bold rounded-md inline-block';
      this.tdsBadge.textContent = `${strength} / ${extraction}`;

      let flavor = '';
      let advice = '';
      if (extraction === 'Sub-extraído') {
        flavor = 'Menor extracción de azúcares: posible acidez aguda, notas herbales o final salino.';
        advice = strength === 'Fuerte'
          ? 'Afina 2 clicks en C40 y amplía ratio hacia 1:16.'
          : 'Afina 2–3 clicks en C40 o sube temperatura +1.5°C.';
      } else if (extraction === 'Sobre-extraído') {
        flavor = 'Mayor extracción de amargos: posible astringencia o sequedad final.';
        advice = strength === 'Débil'
          ? 'Engrosa 2 clicks en C40 y baja ratio hacia 1:15.'
          : 'Engrosa 2–3 clicks en C40 o baja temperatura -1.5°C.';
      } else {
        flavor = strength === 'Fuerte' ? 'Extracción balanceada pero concentrada.' : 'Extracción balanceada pero ligera.';
        advice = strength === 'Fuerte' ? 'Sube ratio ligeramente (ej. +1 punto) o agrega bypass.' : 'Reduce ratio ligeramente aumentando dosis de café.';
      }

      this.tdsExplanation.textContent = flavor;
      this.tdsActionAdvice.textContent = advice;
    }
  }

  // --- RECIPES MODAL & BITÁCORA --- //
  openSaveModal() {
    const method = METHODS[this.currentMethod];
    const varietyText = this.selectVariety.value === 'otro' && this.inputCustomVariety.value.trim()
      ? this.inputCustomVariety.value.trim()
      : this.selectVariety.options[this.selectVariety.selectedIndex].text.split(' (')[0];
    const filterName = (FILTERS_DATA[this.selectFilter.value] || FILTERS_DATA.hario_white).name;

    this.modalRecipeName.value = `${method.name} · ${varietyText} (${filterName})`;
    this.modalRecipeNotes.value = this.inputNotes.value || '';
    this.modalRecipePreview.textContent = `${this.inputCoffee.value}g / ${this.inputWater.value}g (1:${this.inputRatio.value}) · ${this.formatClicksDisplay(this.currentClicks)} C40 · ${this.currentTemp.toFixed(1)}°C`;

    this.saveModal.classList.remove('hidden');
    this.saveModal.classList.add('flex');
    this.modalRecipeName.focus();
  }

  closeSaveModal() {
    this.saveModal.classList.add('hidden');
    this.saveModal.classList.remove('flex');
  }

  confirmSaveRecipe() {
    const name = this.modalRecipeName.value.trim();
    if (!name) {
      this.showToast('Escribe un nombre');
      return;
    }

    const varietyName = this.selectVariety.value === 'otro' && this.inputCustomVariety.value.trim()
      ? this.inputCustomVariety.value.trim()
      : this.selectVariety.options[this.selectVariety.selectedIndex].text.split(' (')[0];
    const filterName = (FILTERS_DATA[this.selectFilter.value] || FILTERS_DATA.hario_white).name;

    const includeTds = this.modalIncludeTds.checked;
    const tdsVal = parseFloat(this.tdsPercent.value) || 0;
    const eyText = this.tdsResultEY.textContent;

    const newRecipe = {
      id: Date.now(),
      name,
      method: this.currentMethod,
      methodName: METHODS[this.currentMethod].name,
      pourStyle: this.currentPourStyle,
      customSteps: this.hasCustomPourSteps ? JSON.parse(JSON.stringify(this.timerState.steps)) : null,
      coffee: this.inputCoffee.value,
      water: this.inputWater.value,
      ratio: this.inputRatio.value,
      roast: this.currentRoast,
      clicks: this.currentClicks,
      temp: this.currentTemp,
      filter: this.selectFilter.value,
      filterName,
      variety: this.selectVariety.value,
      varietyName,
      process: this.selectProcess.value,
      density: this.selectDensity.value,
      origin: this.inputOrigin.value.trim(),
      notes: this.modalRecipeNotes.value.trim(),
      rating: parseInt(this.modalRecipeRating.value, 10) || 4,
      tds: includeTds && tdsVal > 0 ? tdsVal.toFixed(2) : null,
      ey: includeTds && tdsVal > 0 ? eyText : null,
      date: new Date().toLocaleDateString()
    };

    this.customRecipes.unshift(newRecipe);
    localStorage.setItem('red_coffee_recipes', JSON.stringify(this.customRecipes));
    this.closeSaveModal();
    this.renderCustomRecipes();
    this.showToast('Receta guardada');
  }

  renderCustomRecipes() {
    if (!this.recipesContainer) return;
    this.recipesCountBadge.textContent = String(this.customRecipes.length);
    this.recipesContainer.innerHTML = '';

    const query = (this.recipesSearch?.value || '').trim().toLowerCase();
    const methodFilter = this.recipesFilterMethod?.value || 'all';

    const filtered = this.customRecipes.filter(r => {
      if (methodFilter !== 'all' && r.method !== methodFilter) return false;
      if (!query) return true;
      const haystack = `${r.name} ${r.varietyName || ''} ${r.filterName || ''} ${r.origin || ''} ${r.notes || ''}`.toLowerCase();
      return haystack.includes(query);
    });

    if (filtered.length === 0) {
      this.recipesContainer.innerHTML = `
        <div class="col-span-full text-center py-12 text-zinc-500 text-xs font-mono border border-dashed border-zinc-800 rounded-2xl">
          ${this.customRecipes.length === 0 ? 'Sin recetas guardadas. Usa "+ Guardar" arriba para registrar una.' : 'Sin coincidencias.'}
        </div>
      `;
      return;
    }

    filtered.forEach(r => {
      const stars = '★'.repeat(r.rating || 4) + '☆'.repeat(Math.max(0, 5 - (r.rating || 4)));
      const isConfirming = this.pendingDeleteId === r.id;

      const card = document.createElement('div');
      card.className = 'surface-card p-4 rounded-2xl space-y-3 text-xs flex flex-col justify-between';
      card.innerHTML = `
        <div class="space-y-2">
          <div class="flex justify-between items-start gap-2">
            <div>
              <h4 class="font-semibold text-zinc-100 text-sm">${escapeHtml(r.name)}</h4>
              <div class="text-[11px] text-zinc-500 font-mono">${escapeHtml(r.methodName)} · ${escapeHtml(ROAST_LABELS[r.roast] || r.roast)} · ${r.clicks} clks${r.temp ? ` · ${r.temp}°C` : ''} · ${escapeHtml(r.date)}</div>
            </div>
            <button data-delete-id="${r.id}" class="px-2 py-1 rounded-lg text-[11px] font-mono transition ${isConfirming ? 'bg-rose-700 text-white font-bold' : 'text-zinc-500 hover:text-zinc-200'}">
              ${isConfirming ? '¿Eliminar?' : '✕'}
            </button>
          </div>

          <div class="text-[11px] text-zinc-400 font-mono space-y-0.5">
            <div>${escapeHtml(r.varietyName || r.variety)} · ${escapeHtml(PROCESS_LABELS[r.process] || r.process)} · ${escapeHtml(r.filterName || r.filter)}</div>
            <div class="flex items-center gap-2"><span class="text-amber-300">${stars}</span>${r.customSteps ? '<span class="text-zinc-500">· Vertidos personalizados</span>' : ''}</div>
            ${r.origin ? `<div class="text-zinc-300">${escapeHtml(r.origin)}</div>` : ''}
            ${r.tds && r.ey ? `<div class="text-zinc-200 font-semibold">${escapeHtml(r.ey)} EY · ${escapeHtml(r.tds)}% TDS</div>` : ''}
            ${r.notes ? `<div class="text-zinc-500 italic pt-1">"${escapeHtml(r.notes)}"</div>` : ''}
          </div>
        </div>

        <div class="space-y-2 pt-1">
          <div class="grid grid-cols-3 gap-2 bg-zinc-950 p-2 rounded-xl border border-zinc-800/70 text-center font-mono">
            <div><div class="text-[10px] text-zinc-500">Café</div><div class="font-bold text-zinc-200">${escapeHtml(r.coffee)}g</div></div>
            <div><div class="text-[10px] text-zinc-500">Agua</div><div class="font-bold text-zinc-100">${escapeHtml(r.water)}g</div></div>
            <div><div class="text-[10px] text-zinc-500">Ratio</div><div class="font-bold text-zinc-200">1:${escapeHtml(r.ratio)}</div></div>
          </div>

          <div class="grid grid-cols-2 gap-2 font-mono">
            <button data-load-info="${r.id}" class="py-2 bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 font-medium rounded-xl transition">Cargar en Info</button>
            <button data-load-pour="${r.id}" class="py-2 bg-zinc-100 hover:bg-white text-zinc-950 font-semibold rounded-xl transition">Ir a Pour ➔</button>
          </div>
        </div>
      `;

      card.querySelector(`[data-delete-id="${r.id}"]`).addEventListener('click', () => this.handleDeleteRecipe(r.id));
      card.querySelector(`[data-load-info="${r.id}"]`).addEventListener('click', () => this.loadRecipe(r.id, 'view-info'));
      card.querySelector(`[data-load-pour="${r.id}"]`).addEventListener('click', () => this.loadRecipe(r.id, 'view-pour'));

      this.recipesContainer.appendChild(card);
    });
  }

  handleDeleteRecipe(id) {
    if (this.pendingDeleteId === id) {
      this.customRecipes = this.customRecipes.filter(r => r.id !== id);
      this.pendingDeleteId = null;
      localStorage.setItem('red_coffee_recipes', JSON.stringify(this.customRecipes));
      this.renderCustomRecipes();
      this.showToast('Receta eliminada');
    } else {
      this.pendingDeleteId = id;
      this.renderCustomRecipes();
      setTimeout(() => {
        if (this.pendingDeleteId === id) {
          this.pendingDeleteId = null;
          this.renderCustomRecipes();
        }
      }, 3500);
    }
  }

  loadRecipe(id, targetView = 'view-info') {
    const r = this.customRecipes.find(item => item.id === id);
    if (!r) return;

    this.setMethod(r.method);
    if (r.pourStyle && this.pourStyleSelect.querySelector(`option[value="${r.pourStyle}"]`)) {
      this.pourStyleSelect.value = r.pourStyle;
      this.currentPourStyle = r.pourStyle;
    }

    this.inputCoffee.value = r.coffee;
    this.inputWater.value = r.water;
    this.inputRatio.value = r.ratio;
    this.sliderRatio.value = Math.min(22, Math.max(8, parseFloat(r.ratio) || 16));

    this.setRoastUI(r.roast || 'light');
    if (r.filter && FILTERS_DATA[r.filter]) this.selectFilter.value = r.filter;
    if (r.variety && this.selectVariety.querySelector(`option[value="${r.variety}"]`)) {
      this.selectVariety.value = r.variety;
      if (r.variety === 'otro') {
        this.inputCustomVariety.classList.remove('hidden');
        this.inputCustomVariety.value = r.varietyName || '';
      } else {
        this.inputCustomVariety.classList.add('hidden');
        this.inputCustomVariety.value = '';
      }
    }
    if (r.process && this.selectProcess.querySelector(`option[value="${r.process}"]`)) this.selectProcess.value = r.process;
    if (r.density && this.selectDensity.querySelector(`option[value="${r.density}"]`)) this.selectDensity.value = r.density;
    this.inputOrigin.value = r.origin || '';
    this.inputNotes.value = r.notes || '';

    this.runSmartRecommendationEngine();

    if (r.clicks) {
      this.manualClicksOverride = true;
      this.currentClicks = parseInt(r.clicks, 10);
      this.clicksSlider.value = this.currentClicks;
      this.updateGrindDisplays();
    }
    if (r.temp) {
      this.manualTempOverride = true;
      this.currentTemp = parseFloat(r.temp);
      this.updateTempDisplays();
    }

    if (Array.isArray(r.customSteps) && r.customSteps.length > 0) {
      this.hasCustomPourSteps = true;
      this.timerState.steps = JSON.parse(JSON.stringify(r.customSteps));
    } else {
      this.hasCustomPourSteps = false;
    }

    this.refreshAfterDoseChange();
    this.setupTimerSteps();
    this.switchView(targetView);
    this.showToast(`Cargada: "${r.name}"`);
  }

  showToast(message) {
    if (!this.toastContainer) return;
    const toast = document.createElement('div');
    toast.className = 'animate-toast bg-zinc-900 border border-zinc-700 text-zinc-100 text-xs font-mono px-4 py-2 rounded-xl shadow-xl';
    toast.textContent = message;
    this.toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 2500);
  }
}

let app = null;
document.addEventListener('DOMContentLoaded', () => {
  app = new BaristaSuiteApp();
});
