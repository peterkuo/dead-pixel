'use strict';

const STORAGE_LANG = 'dead-pixel.language';
const STORAGE_REPORT = 'dead-pixel.report.v1';
const REPORT_SCHEMA = 1;
const MODES = ['deadpixel', 'grayscale', 'bleed', 'burnin', 'ghosting', 'refresh'];

const el = id => document.getElementById(id);
const language = el('language');
const dialog = el('helpDialog');
const stage = el('stage');
const colorLayer = el('stageColorLayer');
const canvas = el('stageCanvas');
const ctx = canvas.getContext('2d', { alpha: false });
const gridOverlay = el('stageGridOverlay');
const pinsLayer = el('stagePinsLayer');
const banner = el('stageBanner');
const washGate = el('stageWashGate');
const hud = el('stageHud');
const unhideBtn = el('stageUnhide');
const toast = el('toast');
const toastText = el('toastText');
const toastUndo = el('toastUndo');

let toastTimer = 0;
let bannerTimer = 0;
let undoHandler = null;
let currentLang = 'en';
let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(STORAGE_LANG)); } catch {}

// ---------- Safe Global Error Escape Hatch ----------
function showErrorBanner() {
  const b = el('errorBanner');
  if (b) b.hidden = false;
}
window.addEventListener('error', showErrorBanner);
window.addEventListener('unhandledrejection', showErrorBanner);
el('errorReload').onclick = () => {
  el('errorBanner').hidden = true;
  if (location.protocol !== 'file:') location.assign(location.href);
  else {
    closeStage();
    applyTranslations();
    startRafLoop();
  }
};

// ---------- Top Layer Toast & Undo (R098 + R099) ----------
function hideToast() {
  clearTimeout(toastTimer);
  toast.classList.remove('show', 'interactive');
  toastUndo.hidden = true;
  undoHandler = null;
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
}

function showToast(message, durationMs = 1800, onUndo = null) {
  if (!toast) return;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  undoHandler = typeof onUndo === 'function' ? onUndo : null;
  toastUndo.hidden = !undoHandler;
  toast.classList.toggle('interactive', Boolean(undoHandler));
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(hideToast, durationMs);
}

toastUndo.onclick = () => {
  const fn = undoHandler;
  hideToast();
  if (fn) fn();
};

// ---------- Language & Translation ----------
const t = key => (messages[currentLang] && messages[currentLang][key]) || messages.en[key] || key;

el('version').textContent = RELEASE + ' · Beta';
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

const MODE_CARD_IDS = {
  deadpixel: 'mode-deadpixel',
  grayscale: 'mode-grayscale',
  bleed: 'mode-bleed',
  burnin: 'mode-burnin',
  ghosting: 'mode-ghosting',
  refresh: 'mode-refresh'
};

const MODE_DOT_IDS = {
  deadpixel: 'dot-deadpixel',
  grayscale: 'dot-grayscale',
  bleed: 'dot-bleed',
  burnin: 'dot-burnin',
  ghosting: 'dot-ghosting',
  refresh: 'dot-refresh'
};

function setRichText(node, raw) {
  const str = String(raw ?? '');
  if (!str.includes('**')) {
    node.textContent = str;
    return;
  }
  const parts = str.split(/\*\*(.+?)\*\*/g);
  node.replaceChildren();
  parts.forEach((part, idx) => {
    if (!part) return;
    if (idx % 2 === 1) {
      const strong = document.createElement('strong');
      strong.textContent = part;
      node.append(strong);
    } else {
      node.append(document.createTextNode(part));
    }
  });
}

function applyTranslations() {
  currentLang = choice || detectLanguage(navigator.languages, navigator.language);
  const dict = messages[currentLang] || messages.en;
  document.documentElement.lang = currentLang;
  document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
  document.title = dict.appName || 'Dead Pixel Test';
  language.options[0].textContent = dict.auto;
  language.value = choice || 'auto';

  for (const id of ['language', 'help', 'close']) {
    el(id).setAttribute('aria-label', dict[id]);
  }
  el('stageExit').setAttribute('aria-label', dict.exit);
  el('stagePrev').setAttribute('aria-label', dict.prev);
  el('stageNext').setAttribute('aria-label', dict.next);
  el('stageHide').setAttribute('aria-label', dict.hideControls);

  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (dict[key] !== undefined) setRichText(node, dict[key]);
  }
  for (const node of document.querySelectorAll('[data-aria]')) {
    const key = node.dataset.aria;
    if (dict[key] !== undefined) node.setAttribute('aria-label', dict[key]);
  }

  const fb = el('feedback');
  if (fb) {
    const params = new URLSearchParams({ app: 'dead-pixel', v: RELEASE, lang: currentLang });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }

  renderReport();
  updateSpecsUI();
  if (stageOpen) {
    renderStageChrome();
    renderActiveStep(true);
  }
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(STORAGE_LANG, choice);
    else localStorage.removeItem(STORAGE_LANG);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  applyTranslations();
};
window.addEventListener('languagechange', () => { if (!choice) applyTranslations(); });
el('help').onclick = () => dialog.showModal();

// ---------- Share Tool (R053: Pure utility -> inside Help dialog) ----------
el('shareTool').onclick = async () => {
  const url = location.protocol === 'file:'
    ? 'https://peterkuo.github.io/dead-pixel/'
    : (location.origin + location.pathname);
  const title = t('appName');
  const shareText = `${title} — ${t('descDeadPixel')} / Hz`;
  if (navigator.share) {
    try {
      await navigator.share({ title, text: shareText, url });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(`${shareText} ${url}`);
    showToast(t('shareCopied'));
  } catch {
    showToast(t('shareFailed'));
  }
};

// ---------- Report & Coordinate Pinning (Local Storage + JSON Backup) ----------
function emptyReport() {
  return {
    schemaVersion: REPORT_SCHEMA,
    statuses: {},
    pins: [],
    updatedAt: new Date().toISOString()
  };
}

function sanitizeReport(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return emptyReport();
  const statuses = {};
  if (raw.statuses && typeof raw.statuses === 'object' && !Array.isArray(raw.statuses)) {
    for (const m of MODES) {
      const v = raw.statuses[m];
      if (v === 'pass' || v === 'issue') statuses[m] = v;
    }
  }
  const pins = [];
  if (Array.isArray(raw.pins)) {
    for (const p of raw.pins.slice(0, 100)) {
      if (!p || typeof p !== 'object') continue;
      const mode = MODES.includes(p.mode) ? p.mode : 'deadpixel';
      const stepKey = typeof p.stepKey === 'string' ? p.stepKey.slice(0, 40) : 'stepBlack';
      const x = Number.isFinite(p.x) ? Math.max(0, Math.min(100, Math.round(p.x * 10) / 10)) : 50;
      const y = Number.isFinite(p.y) ? Math.max(0, Math.min(100, Math.round(p.y * 10) / 10)) : 50;
      const id = typeof p.id === 'string' ? p.id.slice(0, 32) : ('p-' + Math.random().toString(36).slice(2, 9));
      const ts = typeof p.ts === 'string' ? p.ts.slice(0, 32) : new Date().toISOString();
      pins.push({ id, mode, stepKey, x, y, ts });
    }
  }
  return {
    schemaVersion: REPORT_SCHEMA,
    statuses,
    pins,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt.slice(0, 32) : new Date().toISOString()
  };
}

let reportData = (() => {
  try {
    const raw = localStorage.getItem(STORAGE_REPORT);
    if (!raw) return emptyReport();
    return sanitizeReport(JSON.parse(raw));
  } catch {
    return emptyReport();
  }
})();

function saveReport() {
  reportData.updatedAt = new Date().toISOString();
  try {
    localStorage.setItem(STORAGE_REPORT, JSON.stringify(reportData));
  } catch {}
}

function setModeStatus(mode, status) {
  if (status === 'pass' || status === 'issue') {
    if (reportData.statuses[mode] === status) delete reportData.statuses[mode];
    else reportData.statuses[mode] = status;
  } else {
    delete reportData.statuses[mode];
  }
  saveReport();
  renderReport();
  if (stageOpen) renderStageChrome();
}

function cycleModeStatus(mode) {
  const cur = reportData.statuses[mode];
  const next = cur === undefined ? 'pass' : cur === 'pass' ? 'issue' : undefined;
  setModeStatus(mode, next);
}

const MODE_TITLE_KEYS = {
  deadpixel: 'modeDeadPixel',
  grayscale: 'modeGrayscale',
  bleed: 'modeBleed',
  burnin: 'modeBurnin',
  ghosting: 'modeGhosting',
  refresh: 'modeRefresh'
};

function renderReport() {
  let checked = 0;
  for (const m of MODES) {
    const st = reportData.statuses[m];
    if (st) checked++;
    const dot = el(MODE_DOT_IDS[m]);
    if (dot) dot.className = 'status-dot' + (st ? ' ' + st : '');
  }
  el('reportSummary').textContent = `${checked} / ${MODES.length} · ${reportData.pins.length}`;

  const list = el('checklistItems');
  list.replaceChildren();
  for (const m of MODES) {
    const st = reportData.statuses[m];
    const li = document.createElement('li');
    const name = document.createElement('span');
    name.className = 'check-name';
    name.textContent = t(MODE_TITLE_KEYS[m]);

    const btns = document.createElement('div');
    btns.className = 'check-btns';
    const passBtn = document.createElement('button');
    passBtn.type = 'button';
    passBtn.className = 'pill-toggle' + (st === 'pass' ? ' active-pass' : '');
    passBtn.textContent = t('btnPass');
    passBtn.onclick = () => setModeStatus(m, 'pass');

    const issueBtn = document.createElement('button');
    issueBtn.type = 'button';
    issueBtn.className = 'pill-toggle' + (st === 'issue' ? ' active-issue' : '');
    issueBtn.textContent = t('btnIssue');
    issueBtn.onclick = () => setModeStatus(m, 'issue');

    btns.append(passBtn, issueBtn);
    li.append(name, btns);
    list.append(li);
  }

  el('pinsCount').textContent = String(reportData.pins.length);
  const pinsUl = el('pinsList');
  pinsUl.replaceChildren();
  if (reportData.pins.length === 0) {
    const li = document.createElement('li');
    li.className = 'pin-empty';
    li.textContent = t('noPins');
    pinsUl.append(li);
  } else {
    for (const p of reportData.pins) {
      const li = document.createElement('li');
      const meta = document.createElement('span');
      meta.className = 'pin-meta';
      meta.textContent = `${t(MODE_TITLE_KEYS[p.mode])} · ${t(p.stepKey)} (${p.x}%, ${p.y}%)`;
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'pin-del';
      del.textContent = t('deletePin');
      del.onclick = () => {
        reportData.pins = reportData.pins.filter(item => item.id !== p.id);
        saveReport();
        renderReport();
        renderStagePins();
        showToast(t('pinDeleted'));
      };
      li.append(meta, del);
      pinsUl.append(li);
    }
  }
}

el('exportJson').onclick = () => {
  const payload = JSON.stringify({
    app: 'dead-pixel',
    version: RELEASE,
    exportedAt: new Date().toISOString(),
    display: {
      viewport: `${window.innerWidth}x${window.innerHeight}`,
      dpr: window.devicePixelRatio || 1,
      colorDepth: screen.colorDepth || 24,
      gamut: detectGamut(),
      measuredHz: hzEstimate ? Math.round(hzEstimate * 10) / 10 : null
    },
    report: reportData
  }, null, 2);
  try {
    const blob = new Blob([payload], { type: 'application/json' });
    const a = document.createElement('a');
    a.setAttribute('href', URL.createObjectURL(blob));
    a.setAttribute('download', `dead-pixel-report-${new Date().toISOString().slice(0, 10)}.json`);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    showToast(t('reportExported'));
  } catch {
    showToast(t('importFailed'));
  }
};

el('importJson').onclick = () => el('importFile').click();
el('importFile').onchange = async e => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const candidate = parsed && parsed.report ? parsed.report : parsed;
    if (!candidate || typeof candidate !== 'object' || (!candidate.statuses && !candidate.pins)) {
      throw Error('Invalid schema');
    }
    reportData = sanitizeReport(candidate);
    saveReport();
    renderReport();
    showToast(t('reportImported'));
  } catch {
    showToast(t('importFailed'));
  }
};

el('clearReport').onclick = () => {
  if (Object.keys(reportData.statuses).length === 0 && reportData.pins.length === 0) return;
  const snapshot = JSON.stringify(reportData);
  reportData = emptyReport();
  saveReport();
  renderReport();
  showToast(t('reportCleared'), 4500, () => {
    try { reportData = sanitizeReport(JSON.parse(snapshot)); } catch {}
    saveReport();
    renderReport();
    showToast(t('undone'));
  });
};

// ---------- Display Spec & Real-Time Hz Measurement ----------
const frameDeltas = [];
let hzRafId = 0;
let lastFrameTs = 0;
let hzEstimate = 0;
let frameMsEstimate = 0;
let droppedSpikes = 0;
let lastUiTick = 0;
const HZ_HISTORY_MAX = 120;
const hzHistory = []; // rolling frame deltas (ms)

function detectGamut() {
  try {
    if (matchMedia('(color-gamut: rec2020)').matches) return 'Rec.2020';
    if (matchMedia('(color-gamut: p3)').matches) return 'P3';
  } catch {}
  return 'sRGB';
}

function median(arr) {
  if (!arr.length) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function updateSpecsUI() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const dpr = Math.round((window.devicePixelRatio || 1) * 100) / 100;
  el('specRes').textContent = `${vw} × ${vh}`;
  el('specPhys').textContent = dpr > 1
    ? `${Math.round(vw * dpr)} × ${Math.round(vh * dpr)} · ${dpr}x`
    : `${dpr}x DPR`;
  el('specGamut').textContent = detectGamut();
  el('specDepth').textContent = `${screen.colorDepth || 24}-bit`;
  if (hzEstimate > 0) {
    el('specHz').textContent = `${hzEstimate.toFixed(1)} Hz`;
    el('specFrameMs').textContent = `${frameMsEstimate.toFixed(1)} ms`;
  }
}

function startRafLoop() {
  if (hzRafId || document.hidden) return;
  lastFrameTs = 0;
  const tick = ts => {
    hzRafId = 0;
    if (document.hidden) return;
    if (lastFrameTs > 0) {
      const dt = ts - lastFrameTs;
      if (dt > 1 && dt < 250) {
        frameDeltas.push(dt);
        if (frameDeltas.length > 60) frameDeltas.shift();
        hzHistory.push(dt);
        if (hzHistory.length > HZ_HISTORY_MAX) hzHistory.shift();
        const med = median(frameDeltas);
        if (med > 0) {
          frameMsEstimate = med;
          hzEstimate = 1000 / med;
          if (dt > med * 1.65) droppedSpikes++;
        }
      }
    }
    lastFrameTs = ts;

    if (ts - lastUiTick > 220) {
      lastUiTick = ts;
      updateSpecsUI();
    }

    if (stageOpen) drawAnimatedFrame(ts);
    hzRafId = requestAnimationFrame(tick);
  };
  hzRafId = requestAnimationFrame(tick);
}

function stopRafLoop() {
  if (hzRafId) {
    cancelAnimationFrame(hzRafId);
    hzRafId = 0;
  }
  lastFrameTs = 0;
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopRafLoop();
  else startRafLoop();
});

// ---------- Diagnostic Steps Definition ----------
const STEPS_BY_MODE = {
  deadpixel: [
    { key: 'stepBlack', type: 'solid', color: '#000000' },
    { key: 'stepWhite', type: 'solid', color: '#ffffff' },
    { key: 'stepRed', type: 'solid', color: '#ff0000' },
    { key: 'stepGreen', type: 'solid', color: '#00ff00' },
    { key: 'stepBlue', type: 'solid', color: '#0000ff' },
    { key: 'stepCyan', type: 'solid', color: '#00ffff' },
    { key: 'stepMagenta', type: 'solid', color: '#ff00ff' },
    { key: 'stepYellow', type: 'solid', color: '#ffff00' },
    { key: 'stepGray50', type: 'solid', color: '#808080' }
  ],
  grayscale: [
    { key: 'stepGrayRamp', type: 'ramp', dir: 'h' },
    { key: 'stepGrayRampV', type: 'ramp', dir: 'v' },
    { key: 'stepGraySteps', type: 'steps' },
    { key: 'stepNearBlack', type: 'near', range: 'black' },
    { key: 'stepNearWhite', type: 'near', range: 'white' },
    { key: 'stepRgbRamp', type: 'rgb-ramps' }
  ],
  bleed: [
    { key: 'stepBleedBlack', type: 'solid', color: '#000000' },
    { key: 'stepBleedDark', type: 'solid', color: '#141414' },
    { key: 'stepBleedMid', type: 'solid', color: '#404040' },
    { key: 'stepBleedWhite', type: 'solid', color: '#ffffff' }
  ],
  burnin: [
    { key: 'stepBurnDark', type: 'solid', color: '#1a1a1a' },
    { key: 'stepBurnGrid', type: 'checker', cell: 32 },
    { key: 'stepBurnRed', type: 'solid', color: '#cc0000' },
    { key: 'stepBurnBlue', type: 'solid', color: '#0033cc' },
    { key: 'stepBurnWash', type: 'wash' }
  ],
  ghosting: [
    { key: 'stepGhostTracks', type: 'ghost' },
    { key: 'stepGhostSkip', type: 'frameskip' }
  ],
  refresh: [
    { key: 'stepRefreshGraph', type: 'hzgraph' },
    { key: 'stepSharpGrid', type: 'checker', cell: 1 },
    { key: 'stepSharpText', type: 'sharpness' }
  ]
};

// Fullscreen test sequence state
let stageOpen = false;
let activeMode = 'deadpixel';
let activeStepIdx = 0;
let sequenceAll = false;
let gridVisible = false;
let hudHidden = false;
let grayStepLevels = 32; // cycles 16 -> 32 -> 64
let ghostSpeedIdx = 1; // 480, 960, 1440 px/s
const GHOST_SPEEDS = [480, 960, 1440];
let washActive = false;
let lastPointerPct = { x: 50, y: 50 };
let motionX = 0;
let lastMotionTs = 0;
let frameSkipIdx = 0;
let washOffset = 0;

function isTestActive() {
  return stageOpen;
}

function getCurrentStep() {
  const steps = STEPS_BY_MODE[activeMode];
  return steps[activeStepIdx] || steps[0];
}

function sizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2); // iOS memory safety cap
  const w = Math.max(1, Math.floor(window.innerWidth));
  const h = Math.max(1, Math.floor(window.innerHeight));
  const targetW = Math.floor(w * dpr);
  const targetH = Math.floor(h * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { w, h, dpr };
}

function showStageBanner(text, ms = 1900) {
  clearTimeout(bannerTimer);
  banner.textContent = text;
  banner.hidden = false;
  bannerTimer = setTimeout(() => { banner.hidden = true; }, ms);
}

function openStage(mode, runAll = false) {
  stageOpen = true;
  sequenceAll = runAll;
  activeMode = MODES.includes(mode) ? mode : 'deadpixel';
  activeStepIdx = 0;
  hudHidden = false;
  washActive = false;
  stage.hidden = false;
  el('hub').setAttribute('inert', '');
  renderStageChrome();
  renderActiveStep(true);
  showStageBanner(t('hintTapNext'), 2400);
  startRafLoop();
}

function closeStage() {
  stageOpen = false;
  washActive = false;
  washGate.hidden = true;
  stage.hidden = true;
  el('hub').removeAttribute('inert');
  if (document.fullscreenElement) {
    document.exitFullscreen?.().catch(() => {});
  }
  renderReport();
}

function stepForward(delta) {
  washActive = false;
  const steps = STEPS_BY_MODE[activeMode];
  let nextIdx = activeStepIdx + delta;
  if (sequenceAll) {
    if (nextIdx >= steps.length) {
      const mIdx = (MODES.indexOf(activeMode) + 1) % MODES.length;
      activeMode = MODES[mIdx];
      nextIdx = 0;
    } else if (nextIdx < 0) {
      const mIdx = (MODES.indexOf(activeMode) - 1 + MODES.length) % MODES.length;
      activeMode = MODES[mIdx];
      nextIdx = STEPS_BY_MODE[activeMode].length - 1;
    }
  } else {
    nextIdx = (nextIdx + steps.length) % steps.length;
  }
  activeStepIdx = nextIdx;
  renderStageChrome();
  renderActiveStep(true);
  if (hudHidden) {
    showStageBanner(`${t(getCurrentStep().key)} (${activeStepIdx + 1}/${STEPS_BY_MODE[activeMode].length})`, 1400);
  }
}

function renderStagePins() {
  pinsLayer.replaceChildren();
  const step = getCurrentStep();
  for (const p of reportData.pins) {
    if (p.mode !== activeMode || p.stepKey !== step.key) continue;
    const dot = document.createElement('span');
    dot.className = 'stage-pin-marker';
    dot.style.left = p.x + '%';
    dot.style.top = p.y + '%';
    pinsLayer.append(dot);
  }
}

function renderStageChrome() {
  const steps = STEPS_BY_MODE[activeMode];
  const step = getCurrentStep();
  el('stageStepName').textContent = t(step.key);
  el('stageStepIndex').textContent = `${activeStepIdx + 1} / ${steps.length}`;
  hud.hidden = hudHidden;
  unhideBtn.hidden = !hudHidden;

  const st = reportData.statuses[activeMode];
  const stBtn = el('stageStatus');
  stBtn.className = 'hud-chip' + (st === 'pass' ? ' is-pass' : st === 'issue' ? ' is-issue' : '');
  stBtn.textContent = st === 'pass' ? t('statusPass') : st === 'issue' ? t('statusIssue') : t('statusUntested');

  el('stageFs').textContent = document.fullscreenElement ? t('exitFullscreen') : t('fullscreen');
  el('stageFs').hidden = !document.documentElement.requestFullscreen;

  const optBtn = el('stageOpt');
  if (step.type === 'solid') {
    optBtn.hidden = false;
    optBtn.textContent = gridVisible ? t('gridOn') : t('gridOff');
  } else if (step.type === 'steps') {
    optBtn.hidden = false;
    optBtn.textContent = `${t('stepsLabel')}: ${grayStepLevels}`;
  } else if (step.type === 'ghost') {
    optBtn.hidden = false;
    optBtn.textContent = `${t('speedLabel')}: ${GHOST_SPEEDS[ghostSpeedIdx]} px/s`;
  } else if (step.type === 'wash') {
    optBtn.hidden = !washActive;
    optBtn.textContent = t('washPause');
  } else {
    optBtn.hidden = true;
  }

  gridOverlay.hidden = !(step.type === 'solid' && gridVisible);
  renderStagePins();
}

function renderActiveStep(forceReset = false) {
  const step = getCurrentStep();
  washGate.hidden = !(step.type === 'wash' && !washActive);

  if (step.type === 'solid') {
    colorLayer.style.background = step.color;
    colorLayer.hidden = false;
    canvas.hidden = true;
    return;
  }

  colorLayer.hidden = true;
  canvas.hidden = false;
  const { w, h } = sizeCanvas();
  if (forceReset) {
    lastMotionTs = 0;
  }

  if (step.type === 'ramp') {
    const grad = step.dir === 'v'
      ? ctx.createLinearGradient(0, 0, 0, h)
      : ctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, '#000');
    grad.addColorStop(1, '#fff');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  } else if (step.type === 'steps') {
    const count = grayStepLevels;
    const barW = w / count;
    for (let i = 0; i < count; i++) {
      const v = Math.round((i / (count - 1)) * 255);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(Math.floor(i * barW), 0, Math.ceil(barW) + 1, h);
    }
  } else if (step.type === 'near') {
    const isBlack = step.range === 'black';
    ctx.fillStyle = isBlack ? '#000000' : '#ffffff';
    ctx.fillRect(0, 0, w, h);
    const cols = 4, rows = 4;
    const padX = Math.max(16, w * 0.08);
    const padY = Math.max(24, h * 0.12);
    const gridW = w - padX * 2;
    const gridH = h - padY * 2 - 40;
    const gap = 8;
    const cw = (gridW - gap * (cols - 1)) / cols;
    const ch = (gridH - gap * (rows - 1)) / rows;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 16; i++) {
      const r = Math.floor(i / cols);
      const c = i % cols;
      const lvl = isBlack ? i + 1 : 240 + i;
      const x = padX + c * (cw + gap);
      const y = padY + r * (ch + gap);
      ctx.fillStyle = `rgb(${lvl},${lvl},${lvl})`;
      ctx.fillRect(x, y, cw, ch);
      ctx.strokeStyle = isBlack ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.14)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, cw, ch);
      ctx.fillStyle = isBlack ? '#8a8a8a' : '#555555';
      ctx.fillText(String(lvl), x + cw / 2, y + ch / 2);
    }
  } else if (step.type === 'rgb-ramps') {
    const colors = [
      ['#000', '#fff'],
      ['#000', '#f00'],
      ['#000', '#0f0'],
      ['#000', '#00f']
    ];
    const bh = h / colors.length;
    colors.forEach(([a, b], i) => {
      const g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, a);
      g.addColorStop(1, b);
      ctx.fillStyle = g;
      ctx.fillRect(0, Math.floor(i * bh), w, Math.ceil(bh) + 1);
    });
  } else if (step.type === 'checker') {
    const cell = step.cell || 32;
    if (cell === 1) {
      // High-frequency crisp 1px alternating pixel check using ImageData at physical pixels
      const pw = canvas.width;
      const ph = canvas.height;
      const img = ctx.createImageData(pw, ph);
      const d = img.data;
      for (let y = 0; y < ph; y++) {
        const yBit = y & 1;
        const rowOff = y * pw * 4;
        for (let x = 0; x < pw; x++) {
          const on = ((x & 1) ^ yBit) ? 255 : 0;
          const o = rowOff + x * 4;
          d[o] = on;
          d[o + 1] = on;
          d[o + 2] = on;
          d[o + 3] = 255;
        }
      }
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.putImageData(img, 0, 0);
      ctx.restore();
    } else {
      ctx.fillStyle = '#0e0e0e';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#efefef';
      for (let y = 0; y < h; y += cell) {
        const shift = ((y / cell) | 0) % 2 ? cell : 0;
        for (let x = shift; x < w; x += cell * 2) {
          ctx.fillRect(x, y, cell, cell);
        }
      }
    }
  } else if (step.type === 'sharpness') {
    ctx.fillStyle = '#f8f8f6';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#1f2622';
    ctx.lineWidth = 1;
    // Crisp alignment frame & corners
    ctx.strokeRect(10.5, 10.5, w - 21, h - 21);
    const pad = Math.max(24, Math.min(w, h) * 0.08);
    // Concentric fine rings at center
    ctx.strokeStyle = '#111';
    for (let r = 12; r <= 72; r += 10) {
      ctx.beginPath();
      ctx.arc(w / 2, Math.min(h * 0.3, 180), r, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Line pair bars
    const lx = pad;
    const ly = Math.min(h * 0.48, 300);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#000' : '#fff';
      ctx.fillRect(lx + i * 2, ly, 1, 36);
      ctx.fillRect(lx + 110 + i * 3, ly, 1.5, 36);
    }
    // Text legibility ladder
    ctx.fillStyle = '#111';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    let ty = ly + 56;
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillText(t('sharpSampleTitle'), pad, ty);
    ty += 28;
    const sizes = [11, 13, 15, 18];
    for (const sz of sizes) {
      ctx.font = `400 ${sz}px system-ui, sans-serif`;
      ctx.fillText(`${sz}px · 0123456789 ABCDEFG abcdefg — ${t('sharpSampleBody')}`, pad, ty, w - pad * 2);
      ty += sz + 12;
    }
    // High-contrast colored text for chroma subsampling detection
    const chroma = [
      ['#0000cc', '#cc0000', 'RGB 4:4:4'],
      ['#00aa00', '#aa00aa', 'CHROMA CHECK']
    ];
    chroma.forEach(([bg, fg, label], idx) => {
      const bx = pad + idx * 140;
      const by = Math.min(ty + 10, h - 160);
      ctx.fillStyle = bg;
      ctx.fillRect(bx, by, 128, 34);
      ctx.fillStyle = fg;
      ctx.font = '700 13px monospace';
      ctx.fillText(label, bx + 10, by + 10);
    });
  } else {
    drawAnimatedFrame(performance.now());
  }
}

function drawAnimatedFrame(ts) {
  const step = getCurrentStep();
  if (!['ghost', 'frameskip', 'hzgraph', 'wash'].includes(step.type)) return;
  const { w, h } = sizeCanvas();
  const dt = lastMotionTs ? Math.min(64, ts - lastMotionTs) : 16.67;
  lastMotionTs = ts;

  if (step.type === 'ghost') {
    const tracks = ['#121417', '#3f4448', '#7d8287'];
    const th = h / 3;
    const speed = GHOST_SPEEDS[ghostSpeedIdx];
    motionX = (motionX + (speed * dt) / 1000) % (w + 160);

    for (let i = 0; i < 3; i++) {
      const y0 = i * th;
      ctx.fillStyle = tracks[i];
      ctx.fillRect(0, y0, w, th + 1);
      // Subtle vertical reference ticks
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      for (let gx = 0; gx < w; gx += 64) ctx.fillRect(gx, y0, 1, th);

      const x = motionX - 80;
      const cy = y0 + th * 0.45;
      // Moving crisp target block + reticle stripes
      ctx.fillStyle = '#0d1012';
      ctx.fillRect(x - 28, cy - 22, 56, 44);
      ctx.fillStyle = '#f2f7f5';
      ctx.fillRect(x - 24, cy - 18, 48, 36);
      ctx.fillStyle = '#225447';
      ctx.fillRect(x - 14, cy - 10, 10, 20);
      ctx.fillStyle = '#d63d3d';
      ctx.fillRect(x + 4, cy - 10, 10, 20);
      ctx.fillStyle = '#000';
      ctx.fillRect(x - 1, cy - 22, 2, 44);
    }

    // Small top readout
    ctx.fillStyle = 'rgba(20,24,22,0.75)';
    ctx.fillRect(14, 14, 210, 30);
    ctx.fillStyle = '#f4f3ef';
    ctx.font = '600 13px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${speed} px/s · ${hzEstimate.toFixed(1)} Hz`, 24, 29);
  } else if (step.type === 'frameskip') {
    ctx.fillStyle = '#111315';
    ctx.fillRect(0, 0, w, h);
    const cols = 6;
    const rows = 3;
    const total = cols * rows;
    frameSkipIdx = (frameSkipIdx + 1) % total;
    const pad = 20;
    const cw = Math.min(110, (w - pad * 2 - 12 * (cols - 1)) / cols);
    const ch = Math.min(90, (h * 0.55 - 12 * (rows - 1)) / rows);
    const startX = (w - (cw * cols + 12 * (cols - 1))) / 2;
    const startY = Math.max(70, (h - (ch * rows + 12 * (rows - 1))) / 2 - 30);
    for (let i = 0; i < total; i++) {
      const r = Math.floor(i / cols);
      const c = i % cols;
      const x = startX + c * (cw + 12);
      const y = startY + r * (ch + 12);
      const active = i === frameSkipIdx;
      ctx.fillStyle = active ? '#ffffff' : '#1e2326';
      ctx.fillRect(x, y, cw, ch);
      ctx.strokeStyle = active ? '#82d4b5' : '#3a4247';
      ctx.lineWidth = active ? 2 : 1;
      ctx.strokeRect(x, y, cw, ch);
      ctx.fillStyle = active ? '#111' : '#8b9499';
      ctx.font = '600 13px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), x + cw / 2, y + ch / 2);
    }
    ctx.fillStyle = '#cfd6d2';
    ctx.font = '500 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(t('frameSkipNote'), w / 2, startY - 26, w - 32);
  } else if (step.type === 'hzgraph') {
    ctx.fillStyle = '#121815';
    ctx.fillRect(0, 0, w, h);
    const padX = Math.max(20, w * 0.06);
    const padTop = Math.max(44, h * 0.14);

    ctx.fillStyle = '#e7efeb';
    ctx.font = `700 ${Math.round(Math.max(28, Math.min(54, w * 0.07)))}px monospace`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`${hzEstimate ? hzEstimate.toFixed(1) : '--.-'} Hz`, padX, padTop);

    ctx.fillStyle = '#9bb0a6';
    ctx.font = '500 15px monospace';
    ctx.fillText(
      `${t('hzLiveLabel')} · ${frameMsEstimate ? frameMsEstimate.toFixed(2) : '--'} ms · ${t('hzDropped')}: ${droppedSpikes}`,
      padX,
      padTop + Math.max(38, Math.min(64, w * 0.08))
    );

    const gx = padX;
    const gy = padTop + Math.max(76, Math.min(110, w * 0.14));
    const gw = w - padX * 2;
    const gh = Math.max(120, Math.min(260, h * 0.42));

    ctx.fillStyle = '#1a231f';
    ctx.fillRect(gx, gy, gw, gh);
    ctx.strokeStyle = '#33443c';
    ctx.lineWidth = 1;
    ctx.strokeRect(gx, gy, gw, gh);

    // Reference lines: 120Hz (8.3ms), 60Hz (16.7ms), 30Hz (33.3ms)
    const maxMs = 40;
    const refs = [
      { ms: 8.33, label: '120Hz' },
      { ms: 16.67, label: '60Hz' },
      { ms: 33.33, label: '30Hz' }
    ];
    ctx.font = '500 11px monospace';
    ctx.textBaseline = 'bottom';
    for (const ref of refs) {
      const ry = gy + gh - (ref.ms / maxMs) * gh;
      ctx.strokeStyle = '#2d3f37';
      ctx.beginPath();
      ctx.moveTo(gx, ry);
      ctx.lineTo(gx + gw, ry);
      ctx.stroke();
      ctx.fillStyle = '#739184';
      ctx.fillText(ref.label, gx + 6, ry - 2);
    }

    if (hzHistory.length > 1) {
      ctx.strokeStyle = '#7ee0ba';
      ctx.lineWidth = 2;
      ctx.beginPath();
      hzHistory.forEach((msVal, idx) => {
        const px = gx + (idx / (HZ_HISTORY_MAX - 1)) * gw;
        const clamped = Math.min(maxMs, Math.max(0, msVal));
        const py = gy + gh - (clamped / maxMs) * gh;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    }
  } else if (step.type === 'wash') {
    if (!washActive) {
      ctx.fillStyle = '#181d1b';
      ctx.fillRect(0, 0, w, h);
      return;
    }
    // Gentle, low-contrast moving pastel/gray bars (slow <0.25Hz, never harsh flashing)
    washOffset = (washOffset + dt * 0.09) % (w + 1);
    const palette = ['#485258', '#60545a', '#4e5c54', '#58584e', '#4f5564'];
    const bw = Math.max(64, w / 4);
    for (let x = -bw; x < w + bw; x += bw) {
      const idx = Math.abs(Math.floor((x + washOffset) / bw)) % palette.length;
      ctx.fillStyle = palette[idx];
      ctx.fillRect(x - (washOffset % bw), 0, bw + 2, h);
    }
  }
}

// ---------- Stage Event Wiring ----------
el('startAll').onclick = () => openStage('deadpixel', true);
for (const m of MODES) {
  el(MODE_CARD_IDS[m]).onclick = () => openStage(m, false);
}

el('stageExit').onclick = closeStage;
el('stagePrev').onclick = () => stepForward(-1);
el('stageNext').onclick = () => stepForward(1);
el('stageHide').onclick = () => { hudHidden = true; renderStageChrome(); };
unhideBtn.onclick = () => { hudHidden = false; renderStageChrome(); };

el('stageOpt').onclick = () => {
  const step = getCurrentStep();
  if (step.type === 'solid') gridVisible = !gridVisible;
  else if (step.type === 'steps') grayStepLevels = grayStepLevels === 16 ? 32 : grayStepLevels === 32 ? 64 : 16;
  else if (step.type === 'ghost') ghostSpeedIdx = (ghostSpeedIdx + 1) % GHOST_SPEEDS.length;
  else if (step.type === 'wash') washActive = false;
  renderStageChrome();
  renderActiveStep(true);
};

el('stageStatus').onclick = () => cycleModeStatus(activeMode);

el('stageFs').onclick = () => {
  if (document.fullscreenElement) {
    document.exitFullscreen?.().catch(() => {});
  } else {
    document.documentElement.requestFullscreen?.().catch(() => {});
  }
};
document.addEventListener('fullscreenchange', () => {
  if (stageOpen) renderStageChrome();
});

function pinCurrentSpot(xPct, yPct) {
  const step = getCurrentStep();
  const pin = {
    id: 'p-' + Math.random().toString(36).slice(2, 9),
    mode: activeMode,
    stepKey: step.key,
    x: Math.max(0, Math.min(100, Math.round(xPct * 10) / 10)),
    y: Math.max(0, Math.min(100, Math.round(yPct * 10) / 10)),
    ts: new Date().toISOString()
  };
  reportData.pins.unshift(pin);
  if (reportData.pins.length > 100) reportData.pins.pop();
  saveReport();
  renderReport();
  renderStagePins();
  showToast(`${t('pinAdded')} (${pin.x}%, ${pin.y}%)`);
}

el('stageMark').onclick = () => pinCurrentSpot(lastPointerPct.x, lastPointerPct.y);
el('washStartBtn').onclick = () => {
  washActive = true;
  washGate.hidden = true;
  renderStageChrome();
  renderActiveStep(true);
};
el('washSkipBtn').onclick = () => stepForward(1);

// Tap / click & swipe on stage background
let touchStartX = null;
stage.addEventListener('pointerdown', e => {
  if (e.target.closest('.stage-hud, .wash-gate, .stage-unhide')) return;
  touchStartX = e.clientX;
  lastPointerPct = {
    x: (e.clientX / Math.max(1, window.innerWidth)) * 100,
    y: (e.clientY / Math.max(1, window.innerHeight)) * 100
  };
});

stage.addEventListener('pointerup', e => {
  if (touchStartX === null) return;
  const dx = e.clientX - touchStartX;
  touchStartX = null;
  if (e.target.closest('.stage-hud, .wash-gate, .stage-unhide')) return;
  if (Math.abs(dx) > 48) {
    stepForward(dx < 0 ? 1 : -1);
    return;
  }
  if (hudHidden) {
    hudHidden = false;
    renderStageChrome();
  } else if (getCurrentStep().type !== 'wash' || washActive) {
    stepForward(1);
  }
});

// Keyboard shortcuts
document.addEventListener('keydown', e => {
  if (dialog.open) {
    if (e.key === 'Escape') dialog.close();
    return;
  }
  if (!stageOpen) {
    if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      dialog.showModal();
    }
    return;
  }
  if (e.key === 'Escape') {
    e.preventDefault();
    closeStage();
  } else if (e.key === 'ArrowRight' || e.key === ' ') {
    e.preventDefault();
    stepForward(1);
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    stepForward(-1);
  } else if (e.key.toLowerCase() === 'h') {
    hudHidden = !hudHidden;
    renderStageChrome();
  } else if (e.key.toLowerCase() === 'm') {
    pinCurrentSpot(lastPointerPct.x, lastPointerPct.y);
  } else if (e.key.toLowerCase() === 'f') {
    el('stageFs').click();
  }
});

window.addEventListener('resize', () => {
  updateSpecsUI();
  if (stageOpen) renderActiveStep(false);
});

// ---------- Boot ----------
applyTranslations();
startRafLoop();
