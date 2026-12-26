import { STARS, STAR_MAP, CONSTELLATIONS, MESSIER_OBJECTS, PRESET_LOCATIONS } from './catalog.js?v=17';
import { BRIGHT_STARS } from './bright-stars.js?v=17';
import { fetchObjectMedia, getOrgLinks } from './media.js?v=17';
import { buildPassport } from './passport.js?v=17';
import { startSpatialTrack, stopSpatialTrack } from './space-audio.js?v=17';
import {
  mod,
  lstDegrees,
  equatorialToHorizontal,
  compassDirection,
  sunAltitude,
  skyConditionLabel,
  moonPhase,
  moonPosition,
  planetPositions,
  projectAltAz,
  constellationPosition,
  milkyWayCurve,
} from './astro.js?v=17';

const STORAGE_KEY = 'nightsky_state_v1';
const LOGBOOK_KEY = 'nightsky_spotted_v1';
const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const defaultState = {
  lat: 41.6611,
  lon: -91.5302,
  locationName: 'Iowa City, US',
  redMode: false,
  showLines: true,
  showLabels: true,
  showStars: true,
  showPlanets: true,
  showMessier: true,
  showGrid: true,
  heading: 0, // degrees; 0 = facing North
  zoom: 1,
  panX: 0,
  panY: 0,
  timeOffsetHours: 0,
  fixedTimeIso: null,
  activeTab: 'sky',
  filter: 'all',
  logFilter: 'all',
  searchQuery: '',
  selected: null, // { type: 'constellation' | 'star' | 'planet' | 'moon' | 'messier', id: string }
  compareFocus: null, // { a: { type, id }, b: { type, id } } | null
  compassActive: false,
};

function loadLogbook() {
  try {
    const raw = localStorage.getItem(LOGBOOK_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

let spottedLog = loadLogbook();

function saveLogbook() {
  try {
    localStorage.setItem(LOGBOOK_KEY, JSON.stringify(spottedLog));
  } catch {
    // Ignore storage errors
  }
}

function spottedKey(type, id) {
  return `${type}:${id}`;
}

function isSpotted(type, id) {
  return Boolean(spottedLog[spottedKey(type, id)]);
}

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return {
      lat: typeof parsed.lat === 'number' ? parsed.lat : defaultState.lat,
      lon: typeof parsed.lon === 'number' ? parsed.lon : defaultState.lon,
      locationName: typeof parsed.locationName === 'string' ? parsed.locationName : defaultState.locationName,
      redMode: Boolean(parsed.redMode),
      showLines: parsed.showLines ?? true,
      showLabels: parsed.showLabels ?? true,
      showStars: parsed.showStars ?? true,
      showPlanets: parsed.showPlanets ?? true,
      showMessier: parsed.showMessier ?? true,
      showGrid: parsed.showGrid ?? true,
      selected:
        parsed.selected && typeof parsed.selected.type === 'string' && typeof parsed.selected.id === 'string'
          ? { type: parsed.selected.type, id: parsed.selected.id }
          : null,
    };
  } catch {
    return {};
  }
}

const state = { ...defaultState, ...loadSaved() };

function persist() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        lat: state.lat,
        lon: state.lon,
        locationName: state.locationName,
        redMode: state.redMode,
        showLines: state.showLines,
        showLabels: state.showLabels,
        showStars: state.showStars,
        showPlanets: state.showPlanets,
        showMessier: state.showMessier,
        showGrid: state.showGrid,
        selected: state.selected,
      })
    );
  } catch {
    // Ignore storage errors (private browsing, quota, etc.)
  }
}

// DOM refs
const els = {
  canvas: document.getElementById('sky-canvas'),
  statusDot: document.getElementById('status-dot'),
  statusText: document.getElementById('status-text'),
  hudHeading: document.getElementById('hud-heading'),
  hudTime: document.getElementById('hud-time'),
  hudMoon: document.getElementById('hud-moon'),
  hudHint: document.getElementById('hud-hint'),
  btnCompass: document.getElementById('btn-compass'),
  btnRedMode: document.getElementById('btn-red-mode'),
  btnZoomIn: document.getElementById('btn-zoom-in'),
  btnZoomOut: document.getElementById('btn-zoom-out'),
  btnResetView: document.getElementById('btn-reset-view'),
  btnHelp: document.getElementById('btn-help'),
  helpModal: document.getElementById('help-modal'),
  btnHelpClose: document.getElementById('btn-help-close'),
  btnHelpDone: document.getElementById('btn-help-done'),
  targetBanner: document.getElementById('target-banner'),
  btnTargetReopen: document.getElementById('btn-target-reopen'),
  targetBannerText: document.getElementById('target-banner-text'),
  btnClearTarget: document.getElementById('btn-clear-target'),
  detailSheet: document.getElementById('detail-sheet'),
  detailTitle: document.getElementById('detail-title'),
  detailSubtitle: document.getElementById('detail-subtitle'),
  detailMetrics: document.getElementById('detail-metrics'),
  sightAltSvg: document.getElementById('sight-alt-svg'),
  sightAltCaption: document.getElementById('sight-alt-caption'),
  sightAzSvg: document.getElementById('sight-az-svg'),
  sightAzCaption: document.getElementById('sight-az-caption'),
  passportDateTag: document.getElementById('passport-date-tag'),
  passportGrid: document.getElementById('passport-grid'),
  passportCapsule: document.getElementById('passport-capsule'),
  passportQuest: document.getElementById('passport-quest'),
  detailSummary: document.getElementById('detail-summary'),
  detailLatest: document.getElementById('detail-latest'),
  detailTip: document.getElementById('detail-tip'),
  detailPhoto: document.getElementById('detail-photo'),
  detailVideo: document.getElementById('detail-video'),
  detailMediaBadge: document.getElementById('detail-media-badge'),
  mediaSwitch: document.getElementById('media-switch'),
  btnMediaPhoto: document.getElementById('btn-media-photo'),
  btnMediaVideo: document.getElementById('btn-media-video'),
  btnMediaPrev: document.getElementById('btn-media-prev'),
  btnMediaNext: document.getElementById('btn-media-next'),
  detailOrgLinks: document.getElementById('detail-org-links'),
  btnCloseDetail: document.getElementById('btn-close-detail'),
  btnDetailFound: document.getElementById('btn-detail-found'),
  btnDetailAudio: document.getElementById('btn-detail-audio'),
  detailAudioStatus: document.getElementById('detail-audio-status'),
  btnDetailCenter: document.getElementById('btn-detail-center'),
  btnDetailCompare: document.getElementById('btn-detail-compare'),
  btnDetailClear: document.getElementById('btn-detail-clear'),
  btnOpenCompare: document.getElementById('btn-open-compare'),
  compareModal: document.getElementById('compare-modal'),
  btnCompareClose: document.getElementById('btn-compare-close'),
  btnCompareDone: document.getElementById('btn-compare-done'),
  btnCompareViewA: document.getElementById('btn-compare-view-a'),
  btnCompareViewB: document.getElementById('btn-compare-view-b'),
  btnCompareSky: document.getElementById('btn-compare-sky'),
  compareTypeChips: Array.from(document.querySelectorAll('.cmp-type-chip')),
  compareSelectA: document.getElementById('compare-select-a'),
  compareSelectB: document.getElementById('compare-select-b'),
  compareBody: document.getElementById('compare-body'),
  detailSpottedStamp: document.getElementById('detail-spotted-stamp'),
  viewSky: document.getElementById('view-sky'),
  viewLookup: document.getElementById('view-lookup'),
  viewLogbook: document.getElementById('view-logbook'),
  viewSettings: document.getElementById('view-settings'),
  navLogBadge: document.getElementById('nav-log-badge'),
  logFilterChips: Array.from(document.querySelectorAll('.log-filter-chip')),
  btnLogReset: document.getElementById('btn-log-reset'),
  logRankTitle: document.getElementById('log-rank-title'),
  logTotalCount: document.getElementById('log-total-count'),
  logRankFill: document.getElementById('log-rank-fill'),
  logRankNext: document.getElementById('log-rank-next'),
  logStatsGrid: document.getElementById('log-stats-grid'),
  logListCount: document.getElementById('log-list-count'),
  logList: document.getElementById('log-list'),
  navTabs: Array.from(document.querySelectorAll('.nav-tab')),
  searchInput: document.getElementById('search-input'),
  filterChips: Array.from(document.querySelectorAll('.filter-chip')),
  lookupCount: document.getElementById('lookup-count'),
  lookupList: document.getElementById('lookup-list'),
  bestSection: document.getElementById('best-section'),
  bestSub: document.getElementById('best-sub'),
  bestStrip: document.getElementById('best-strip'),
  btnGps: document.getElementById('btn-gps'),
  locationReadout: document.getElementById('location-readout'),
  presetLocations: document.getElementById('preset-locations'),
  coordForm: document.getElementById('coord-form'),
  inputLat: document.getElementById('input-lat'),
  inputLon: document.getElementById('input-lon'),
  gpsMessage: document.getElementById('gps-message'),
  btnTimeNow: document.getElementById('btn-time-now'),
  timeReadout: document.getElementById('time-readout'),
  timeOffset: document.getElementById('time-offset'),
  offsetLabel: document.getElementById('offset-label'),
  inputDatetime: document.getElementById('input-datetime'),
  toggleLines: document.getElementById('toggle-lines'),
  toggleLabels: document.getElementById('toggle-labels'),
  toggleStars: document.getElementById('toggle-stars'),
  togglePlanets: document.getElementById('toggle-planets'),
  toggleMessier: document.getElementById('toggle-messier'),
  toggleGrid: document.getElementById('toggle-grid'),
  toggleRed: document.getElementById('toggle-red'),
};

const ctx = els.canvas.getContext('2d');

// Cached per-frame computed positions for hit-testing
let latestStarPos = {};
let latestConstPos = {};
let latestMoonPos = null;
let latestPlanets = [];
let latestMessierPos = {};
let latestScreenStars = [];
let latestScreenConsts = [];
let latestScreenPlanets = [];
let latestScreenMessier = [];
let width = 0;
let height = 0;
let dpr = 1;
let animFrameId = null;
let targetHeading = null;
let hintTimer = null;
let mediaAbort = null;
let currentMedia = null;
let mediaGallery = [];
let mediaIndex = 0;
let mediaRotateTimer = null;
let activeMediaMode = 'photo';
let lastMediaKey = null;

// Hosted ElevenLabs MP3 narrations (lazy-loaded on click, paired with Web Audio spatial track)
const HOSTED_AUDIO_MAP = {
  'constellation:orion': { file: './audio/2026-12-26-constellation-orion.mp3', voiceLabel: 'Miles (ElevenLabs)' },
  'constellation:ursa_major': { file: './audio/2026-12-26-constellation-ursa-major.mp3', voiceLabel: 'Hayden (ElevenLabs)' },
  'constellation:cassiopeia': { file: './audio/2026-12-26-constellation-cassiopeia.mp3', voiceLabel: 'Iva (ElevenLabs)' },
  'constellation:cygnus': { file: './audio/2026-12-26-constellation-cygnus.mp3', voiceLabel: 'Jan (ElevenLabs)' },
  'constellation:scorpius': { file: './audio/2026-12-26-constellation-scorpius.mp3', voiceLabel: 'Michael C. Vincent (ElevenLabs)' },
  'star:cma_alp': { file: './audio/2026-12-26-star-cma-alp.mp3', voiceLabel: 'Ananya (ElevenLabs)' },
  'star:ori_alp': { file: './audio/2026-12-26-star-ori-alp.mp3', voiceLabel: 'Boone (ElevenLabs)' },
  'star:umi_alp': { file: './audio/2026-12-26-star-umi-alp.mp3', voiceLabel: 'Bill Oxley (ElevenLabs)' },
  'planet:venus': { file: './audio/2026-12-26-planet-venus.mp3', voiceLabel: 'Blondie (ElevenLabs)' },
  'planet:jupiter': { file: './audio/2026-12-26-planet-jupiter.mp3', voiceLabel: 'NEXUS Architect (ElevenLabs)' },
  'moon:moon': { file: './audio/2026-12-26-moon-moon.mp3', voiceLabel: 'Jackie (ElevenLabs)' },
  'messier:m31': { file: './audio/2026-12-26-messier-m31.mp3', voiceLabel: 'Ethan (ElevenLabs)' },
};

// Randomized voice narration (ElevenLabs MP3s for flagship objects + Web Speech fallback)
const objectVoiceMap = new Map();
let isSpeaking = false;
let currentUtter = null;
let currentAudio = null;

function getAvailableEnglishVoices() {
  if (!('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices() || [];
  const en = voices.filter((v) => /^en/i.test(v.lang));
  return en.length > 0 ? en : voices;
}

function pickRandomVoiceForObject(key) {
  const voices = getAvailableEnglishVoices();
  if (voices.length === 0) return null;
  const savedName = objectVoiceMap.get(key);
  if (savedName) {
    const match = voices.find((v) => v.name === savedName);
    if (match) return match;
  }
  const chosen = voices[Math.floor(Math.random() * voices.length)];
  objectVoiceMap.set(key, chosen.name);
  return chosen;
}

function stopNarration(statusMessage = null) {
  isSpeaking = false;
  currentUtter = null;
  if (currentAudio) {
    try {
      currentAudio.pause();
      currentAudio.currentTime = 0;
    } catch {
      // Ignore audio pause errors
    }
    currentAudio = null;
  }
  stopSpatialTrack();
  if ('speechSynthesis' in window) {
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // Ignore cancel errors
    }
  }
  els.btnDetailAudio.setAttribute('aria-pressed', 'false');
  els.btnDetailAudio.setAttribute('aria-label', 'Listen with voice and space soundtrack');
  els.btnDetailAudio.title = 'Listen';
  if (statusMessage) {
    els.detailAudioStatus.textContent = statusMessage;
    els.detailAudioStatus.hidden = false;
  } else {
    els.detailAudioStatus.hidden = true;
    els.detailAudioStatus.textContent = '';
  }
}

function buildNarrationScript() {
  if (!state.selected) return '';
  const { type, id } = state.selected;
  const name = (els.detailTitle.textContent || '').replace(/[^\p{L}\p{N}\s.,'’\-()°]/gu, '').trim();
  const sub = (els.detailSubtitle.textContent || '').trim();
  const pos = getObjectPosition(type, id);
  const skyLine = pos
    ? pos.alt >= 0
      ? `Currently ${Math.round(pos.alt)} degrees above the horizon facing ${compassDirection(pos.az)}.`
      : `Currently below the horizon, toward ${compassDirection(pos.az)}.`
    : '';
  const summary = (els.detailSummary.textContent || '').trim();
  const quest = (els.passportQuest.textContent || '').trim();
  return [name, sub, skyLine, summary, quest].filter(Boolean).join('. ');
}

function speakWithWebSpeech(key, trackName) {
  if (!('speechSynthesis' in window)) {
    els.detailAudioStatus.textContent = trackName
      ? `Track: ${trackName} (voice unavailable in this browser)`
      : 'Audio narration is not supported in this browser.';
    els.detailAudioStatus.hidden = false;
    return;
  }
  const script = buildNarrationScript();
  if (!script) return;

  const utter = new SpeechSynthesisUtterance(script);
  currentUtter = utter;
  const voice = pickRandomVoiceForObject(key);
  if (voice) utter.voice = voice;

  utter.rate = 0.94 + Math.random() * 0.14;
  utter.pitch = 0.92 + Math.random() * 0.18;

  utter.onend = () => {
    if (currentUtter !== utter) return;
    stopNarration();
  };
  utter.onerror = (e) => {
    if (currentUtter !== utter) return;
    const reason = e?.error === 'canceled' || e?.error === 'interrupted'
      ? null
      : 'Audio playback unavailable on this browser/device.';
    stopNarration(reason);
  };

  const voicePart = voice ? `Voice: ${voice.name}` : 'Speaking';
  els.detailAudioStatus.textContent = trackName ? `${voicePart} · Track: ${trackName}` : voicePart;
  els.detailAudioStatus.hidden = false;
  window.speechSynthesis.speak(utter);
}

function toggleNarration() {
  if (isSpeaking) {
    stopNarration();
    return;
  }

  stopNarration();
  const key = state.selected ? `${state.selected.type}:${state.selected.id}` : 'default';
  const trackName = startSpatialTrack(key);
  isSpeaking = true;
  els.btnDetailAudio.setAttribute('aria-pressed', 'true');
  els.btnDetailAudio.setAttribute('aria-label', 'Stop narration');
  els.btnDetailAudio.title = 'Stop';
  const hosted = HOSTED_AUDIO_MAP[key];
  if (hosted) {
    const audio = new Audio(hosted.file);
    audio.preload = 'none';
    audio.volume = 0.95;
    currentAudio = audio;
    els.detailAudioStatus.textContent = trackName
      ? `${hosted.voiceLabel} · Track: ${trackName}`
      : hosted.voiceLabel;
    els.detailAudioStatus.hidden = false;

    audio.addEventListener('ended', () => {
      if (currentAudio !== audio) return;
      stopNarration();
    });
    audio.addEventListener('error', () => {
      if (currentAudio !== audio) return;
      currentAudio = null;
      speakWithWebSpeech(key, trackName);
    });
    audio.play().catch(() => {
      if (currentAudio !== audio) return;
      currentAudio = null;
      speakWithWebSpeech(key, trackName);
    });
    return;
  }

  speakWithWebSpeech(key, trackName);
}

function stopMediaRotation() {
  if (mediaRotateTimer) {
    clearInterval(mediaRotateTimer);
    mediaRotateTimer = null;
  }
}

function stopDetailVideo() {
  try {
    els.detailVideo.pause();
  } catch {
    // Ignore pause errors if not loaded
  }
}

function startMediaRotationIfEligible() {
  stopMediaRotation();
  // Rotate ONLY when at least 3 verified media items are available and motion is allowed
  if (REDUCED_MOTION || mediaGallery.length < 3) return;
  mediaRotateTimer = setInterval(() => {
    if (els.detailSheet.hidden || activeMediaMode === 'video') return;
    stepMediaGallery(1);
  }, 5500);
}

function showGalleryItem(idx) {
  if (mediaGallery.length === 0) {
    els.detailPhoto.hidden = false;
    els.detailVideo.hidden = true;
    els.detailPhoto.src = './star-fallback.svg';
    els.detailMediaBadge.textContent = 'Generic star preview';
    els.btnMediaPrev.hidden = true;
    els.btnMediaNext.hidden = true;
    return;
  }

  mediaIndex = mod(idx, mediaGallery.length);
  const item = mediaGallery[mediaIndex];
  const counter = mediaGallery.length >= 2 ? `${mediaIndex + 1}/${mediaGallery.length} · ` : '';
  const hasMultiple = mediaGallery.length >= 2;
  els.btnMediaPrev.hidden = !hasMultiple;
  els.btnMediaNext.hidden = !hasMultiple;

  if (item.kind === 'video') {
    activeMediaMode = 'video';
    els.detailPhoto.hidden = true;
    els.detailVideo.hidden = false;
    els.btnMediaPhoto.classList.remove('is-active');
    els.btnMediaVideo.classList.add('is-active');
    if (els.detailVideo.getAttribute('src') !== item.url) {
      els.detailVideo.setAttribute('src', item.url);
      if (item.poster) els.detailVideo.setAttribute('poster', item.poster);
      else els.detailVideo.removeAttribute('poster');
    }
    els.detailMediaBadge.textContent = `${counter}Video · ${item.source}`;
    els.detailVideo.play().catch(() => {});
  } else {
    activeMediaMode = 'photo';
    stopDetailVideo();
    els.detailVideo.hidden = true;
    els.detailPhoto.hidden = false;
    els.btnMediaPhoto.classList.add('is-active');
    els.btnMediaVideo.classList.remove('is-active');
    els.detailPhoto.src = item.url;
    els.detailPhoto.alt = item.title || 'Sky object photo';
    els.detailMediaBadge.textContent = `${counter}${item.source}`;
  }
}

function stepMediaGallery(delta) {
  if (mediaGallery.length < 2) return;
  showGalleryItem(mediaIndex + delta);
}

function setMediaMode(mode) {
  if (mode === 'video') {
    const vIdx = mediaGallery.findIndex((g) => g.kind === 'video');
    if (vIdx >= 0) {
      stopMediaRotation();
      showGalleryItem(vIdx);
    }
    return;
  }
  const pIdx = mediaGallery.findIndex((g) => g.kind === 'photo');
  if (pIdx >= 0) {
    showGalleryItem(pIdx);
    startMediaRotationIfEligible();
  }
}

function makePassportRow(label, value) {
  const row = document.createElement('div');
  row.className = 'passport-row';
  const dt = document.createElement('dt');
  dt.textContent = label;
  const dd = document.createElement('dd');
  dd.textContent = value;
  row.append(dt, dd);
  return row;
}

function renderPassport(type, item, liveExtract = null) {
  const p = buildPassport(type, item, liveExtract);
  els.passportDateTag.textContent = p.catalogDate;
  els.passportGrid.replaceChildren(
    makePassportRow('Distance from Earth', p.distanceLy),
    makePassportRow('Name Origin', p.nameOrigin),
    makePassportRow('Discovered / Cataloged', p.discoveredBy)
  );
  if (p.timeCapsule) {
    els.passportCapsule.textContent = p.timeCapsule;
    els.passportCapsule.hidden = false;
  } else {
    els.passportCapsule.hidden = true;
    els.passportCapsule.textContent = '';
  }
  els.passportQuest.textContent = `Field Quest: ${p.quest}`;
}

function renderOrgLinks(links) {
  els.detailOrgLinks.replaceChildren();
  for (const link of links) {
    const a = document.createElement('a');
    a.className = 'org-link';
    a.href = link.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.title = link.title;
    a.textContent = `${link.label} ↗`;
    els.detailOrgLinks.appendChild(a);
  }
}

function shortExcerpt(text) {
  if (!text) return '';
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= 240) return clean;
  const cut = clean.slice(0, 240);
  const lastPeriod = cut.lastIndexOf('. ');
  return lastPeriod > 90 ? cut.slice(0, lastPeriod + 1) : `${cut.trim()}…`;
}

function resetDetailMedia() {
  stopNarration();
  stopMediaRotation();
  stopDetailVideo();
  els.detailVideo.removeAttribute('src');
  els.detailVideo.hidden = true;
  els.detailPhoto.hidden = false;
  els.detailPhoto.src = './star-fallback.svg';
  els.detailPhoto.alt = 'Generic star preview';
  els.mediaSwitch.hidden = true;
  els.btnMediaPrev.hidden = true;
  els.btnMediaNext.hidden = true;
  els.detailMediaBadge.textContent = 'Generic star preview';
  els.detailLatest.hidden = true;
  els.detailLatest.textContent = '';
  currentMedia = null;
  mediaGallery = [];
  mediaIndex = 0;
  activeMediaMode = 'photo';
}

function loadDetailMedia(type, item) {
  const key = `${type}:${item.id}`;
  if (lastMediaKey === key) return;
  lastMediaKey = key;

  if (mediaAbort) {
    mediaAbort.abort();
  }
  mediaAbort = new AbortController();
  const { signal } = mediaAbort;

  resetDetailMedia();
  renderPassport(type, item);
  renderOrgLinks(getOrgLinks(type, item));
  els.detailMediaBadge.textContent = 'Checking latest photo…';

  fetchObjectMedia(type, item, signal)
    .then((data) => {
      if (signal.aborted || lastMediaKey !== key) return;
      currentMedia = data;
      mediaGallery = Array.isArray(data.gallery) ? data.gallery.slice() : [];

      if (data.extract) {
        els.detailLatest.textContent = shortExcerpt(data.extract);
        els.detailLatest.hidden = false;
        renderPassport(type, item, data.extract);
      }

      renderOrgLinks(data.links);

      const hasVideo = mediaGallery.some((g) => g.kind === 'video');
      const hasPhoto = mediaGallery.some((g) => g.kind === 'photo');
      els.mediaSwitch.hidden = !(hasVideo && hasPhoto);

      if (mediaGallery.length > 0) {
        // Start on the first verified photo so users see a crisp picture right away;
        // auto-rotate ONLY when 3+ verified items are found.
        showGalleryItem(0);
        startMediaRotationIfEligible();
      } else {
        showGalleryItem(0);
      }
    })
    .catch(() => {
      if (signal.aborted || lastMediaKey !== key) return;
      els.detailPhoto.src = './star-fallback.svg';
      els.detailMediaBadge.textContent = 'Generic star preview';
    });
}

function effectiveDate() {
  const base = state.fixedTimeIso ? new Date(state.fixedTimeIso) : new Date();
  return new Date(base.getTime() + state.timeOffsetHours * 3600 * 1000);
}

function formatCoords(lat, lon) {
  const latStr = `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'N' : 'S'}`;
  const lonStr = `${Math.abs(lon).toFixed(2)}°${lon >= 0 ? 'E' : 'W'}`;
  return `${latStr}, ${lonStr}`;
}

function formatTimeShort(date) {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function toDatetimeLocalValue(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function applyTheme() {
  document.documentElement.dataset.theme = state.redMode ? 'red' : 'night';
  els.btnRedMode.setAttribute('aria-pressed', String(state.redMode));
  els.toggleRed.checked = state.redMode;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', state.redMode ? '#180505' : '#060912');
  }
}

function syncSettingsUI() {
  els.locationReadout.textContent = `${state.locationName} · ${formatCoords(state.lat, state.lon)}`;
  els.inputLat.value = state.lat.toFixed(2);
  els.inputLon.value = state.lon.toFixed(2);
  els.toggleLines.checked = state.showLines;
  els.toggleLabels.checked = state.showLabels;
  els.toggleStars.checked = state.showStars;
  els.togglePlanets.checked = state.showPlanets;
  els.toggleMessier.checked = state.showMessier;
  els.toggleGrid.checked = state.showGrid;
  els.toggleRed.checked = state.redMode;
  els.timeOffset.value = String(state.timeOffsetHours);
  els.offsetLabel.textContent = `${state.timeOffsetHours > 0 ? '+' : ''}${state.timeOffsetHours} h`;

  const now = effectiveDate();
  if (state.fixedTimeIso) {
    els.timeReadout.textContent = `Custom: ${now.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`;
  } else if (state.timeOffsetHours !== 0) {
    els.timeReadout.textContent = `Preview: ${now.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`;
  } else {
    els.timeReadout.textContent = `Live clock · ${formatTimeShort(now)}`;
  }

  for (const btn of els.presetLocations.querySelectorAll('.preset-btn')) {
    const isMatch = btn.dataset.name === state.locationName;
    btn.classList.toggle('is-active', isMatch);
  }
}

function renderPresets() {
  els.presetLocations.replaceChildren();
  for (const loc of PRESET_LOCATIONS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'preset-btn';
    btn.textContent = loc.name;
    btn.dataset.name = loc.name;
    btn.addEventListener('click', () => {
      state.lat = loc.lat;
      state.lon = loc.lon;
      state.locationName = loc.name;
      els.gpsMessage.textContent = '';
      persist();
      syncSettingsUI();
      updateSkyMath();
      renderLookup();
    });
    els.presetLocations.appendChild(btn);
  }
}

function resizeCanvas() {
  const rect = els.viewSky.getBoundingClientRect();
  width = Math.max(1, rect.width);
  height = Math.max(1, rect.height);
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  els.canvas.width = Math.floor(width * dpr);
  els.canvas.height = Math.floor(height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function updateSkyMath() {
  const date = effectiveDate();
  const lst = lstDegrees(date, state.lon);

  const starPos = {};
  for (const star of STARS) {
    starPos[star.id] = equatorialToHorizontal(star.ra, star.dec, state.lat, lst);
  }
  latestStarPos = starPos;

  const constPos = {};
  for (const c of CONSTELLATIONS) {
    constPos[c.id] = constellationPosition(c, starPos);
  }
  latestConstPos = constPos;

  latestMoonPos = moonPosition(date, state.lat, state.lon);
  latestPlanets = planetPositions(date, state.lat, state.lon);

  const messierPos = {};
  for (const m of MESSIER_OBJECTS) {
    messierPos[m.id] = equatorialToHorizontal(m.ra, m.dec, state.lat, lst);
  }
  latestMessierPos = messierPos;

  const sAlt = sunAltitude(date, state.lat, state.lon);
  const cond = skyConditionLabel(sAlt);
  const moon = moonPhase(date);

  els.statusDot.dataset.tone = cond.tone;
  els.statusText.textContent = cond.label;
  els.hudTime.textContent = formatTimeShort(date);
  els.hudMoon.textContent = `${moon.emoji} ${moon.illumination}%`;

  if (state.selected) {
    updateDetailSheet();
  }
  syncLogBadge();
}

const RANK_TIERS = [
  { min: 0, title: 'First Glance', next: 1 },
  { min: 1, title: 'Backyard Spotter', next: 5 },
  { min: 5, title: 'Horizon Scout', next: 12 },
  { min: 12, title: 'Constellation Ranger', next: 25 },
  { min: 25, title: 'Deep-Sky Navigator', next: 50 },
  { min: 50, title: 'Master Stargazer', next: null },
];

function getRankTier(count) {
  let current = RANK_TIERS[0];
  for (const tier of RANK_TIERS) {
    if (count >= tier.min) current = tier;
  }
  return current;
}

function syncLogBadge() {
  const count = Object.keys(spottedLog).length;
  els.navLogBadge.textContent = String(count);
  els.navLogBadge.hidden = count === 0;
  els.btnLogReset.hidden = count === 0;
}

function syncFoundButton() {
  if (!state.selected) return;
  const entry = spottedLog[spottedKey(state.selected.type, state.selected.id)];
  if (entry) {
    els.btnDetailFound.setAttribute('aria-pressed', 'true');
    els.btnDetailFound.textContent = '✓ Spotted';
    const d = new Date(entry.foundAt);
    const when = d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    els.detailSpottedStamp.textContent = `Logged ${when} · ${entry.locationName} (${entry.dir} ${Math.round(entry.alt)}°)`;
    els.detailSpottedStamp.hidden = false;
  } else {
    els.btnDetailFound.setAttribute('aria-pressed', 'false');
    els.btnDetailFound.textContent = '★ Found It!';
    els.detailSpottedStamp.hidden = true;
    els.detailSpottedStamp.textContent = '';
  }
}

function toggleFoundSelected() {
  if (!state.selected) return;
  const { type, id } = state.selected;
  const key = spottedKey(type, id);
  if (spottedLog[key]) {
    delete spottedLog[key];
  } else {
    const pos = getObjectPosition(type, id);
    const name = getObjectName(type, id) || id;
    spottedLog[key] = {
      type,
      id,
      name,
      foundAt: new Date().toISOString(),
      locationName: state.locationName,
      alt: pos ? pos.alt : 0,
      az: pos ? pos.az : 0,
      dir: pos ? compassDirection(pos.az) : 'N',
    };
  }
  saveLogbook();
  syncFoundButton();
  syncLogBadge();
  if (state.activeTab === 'lookup') renderLookup();
  if (state.activeTab === 'logbook') renderLogbook();
}

function makeLogStat(value, label) {
  const box = document.createElement('div');
  box.className = 'log-stat';
  const num = document.createElement('span');
  num.className = 'log-stat-num';
  num.textContent = value;
  const lbl = document.createElement('span');
  lbl.className = 'log-stat-label';
  lbl.textContent = label;
  box.append(num, lbl);
  return box;
}

function renderLogbook() {
  const allEntries = Object.values(spottedLog).sort(
    (a, b) => new Date(b.foundAt).getTime() - new Date(a.foundAt).getTime()
  );
  const total = allEntries.length;
  const constCount = allEntries.filter((e) => e.type === 'constellation').length;
  const planetCount = allEntries.filter((e) => e.type === 'planet' || e.type === 'moon').length;
  const messierCount = allEntries.filter((e) => e.type === 'messier').length;
  const starCount = allEntries.filter((e) => e.type === 'star').length;

  const tier = getRankTier(total);
  els.logRankTitle.textContent = tier.title;
  els.logTotalCount.textContent = String(total);
  if (tier.next === null) {
    els.logRankFill.style.inlineSize = '100%';
    els.logRankNext.textContent = 'Top rank reached! Keep logging every clear night.';
  } else {
    const span = Math.max(1, tier.next - tier.min);
    const pct = Math.max(0, Math.min(100, ((total - tier.min) / span) * 100));
    els.logRankFill.style.inlineSize = `${pct}%`;
    const remain = tier.next - total;
    els.logRankNext.textContent = total === 0
      ? 'Tap any star, planet, or constellation and hit "Found It!" to start your life list.'
      : `${remain} more sighting${remain === 1 ? '' : 's'} to reach the next explorer rank!`;
  }

  els.logStatsGrid.replaceChildren(
    makeLogStat(`${constCount}/${CONSTELLATIONS.length}`, 'Consts'),
    makeLogStat(`${planetCount}/6`, 'Solar Sys'),
    makeLogStat(`${messierCount}/${MESSIER_OBJECTS.length}`, 'Deep Sky'),
    makeLogStat(`${starCount}`, 'Stars')
  );

  const filter = state.logFilter;
  const filtered = allEntries.filter((e) => {
    if (filter === 'all') return true;
    if (filter === 'planet') return e.type === 'planet' || e.type === 'moon';
    return e.type === filter;
  });

  els.logListCount.textContent = `${filtered.length} logged`;
  els.logList.replaceChildren();

  if (filtered.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'inline-note';
    empty.textContent = total === 0
      ? 'No sightings logged yet. Head to Sky or Lookup, tap an object you see outside, and hit "★ Found It!"'
      : 'No sightings in this category yet.';
    els.logList.appendChild(empty);
    return;
  }

  filtered.forEach((entry, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = isSelected(entry.type, entry.id) ? 'log-entry is-selected' : 'log-entry';

    const rank = document.createElement('span');
    rank.className = 'log-rank-num';
    rank.textContent = `#${idx + 1}`;

    const main = document.createElement('div');
    main.className = 'log-entry-main';
    const nameEl = document.createElement('span');
    nameEl.className = 'log-entry-name';
    nameEl.textContent = entry.name;
    const d = new Date(entry.foundAt);
    const when = d.toLocaleString([], { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const metaEl = document.createElement('span');
    metaEl.className = 'log-entry-meta';
    metaEl.textContent = `${when} · ${entry.locationName} · ${entry.dir} ${Math.round(entry.alt)}°`;
    main.append(nameEl, metaEl);

    const badge = document.createElement('span');
    badge.className = 'badge badge-spotted';
    badge.textContent = entry.type === 'messier'
      ? 'Deep Sky'
      : entry.type === 'moon'
        ? 'Moon'
        : entry.type.charAt(0).toUpperCase() + entry.type.slice(1);

    btn.append(rank, main, badge);
    btn.addEventListener('click', () => {
      switchTab('sky');
      selectObject(entry.type, entry.id, { center: true });
    });
    els.logList.appendChild(btn);
  });
}

function drawSky(timestamp = 0) {
  if (width <= 1 || height <= 1) return;

  // Smoothly animate heading when locating a target
  if (targetHeading !== null && !state.compassActive) {
    let diff = mod(targetHeading - state.heading + 540, 360) - 180;
    if (Math.abs(diff) < 0.4 || REDUCED_MOTION) {
      state.heading = mod(targetHeading, 360);
      targetHeading = null;
    } else {
      state.heading = mod(state.heading + diff * 0.14, 360);
    }
  }

  const hNorm = mod(state.heading, 360);
  els.hudHeading.textContent = `Heading ${compassDirection(hNorm)} (${Math.round(hNorm)}°)`;

  const date = effectiveDate();
  const lst = lstDegrees(date, state.lon);
  const red = state.redMode;

  const cx = width / 2;
  const cy = height / 2 + 8;
  const baseRadius = Math.min(width, height) * 0.44;
  const radius = baseRadius * state.zoom;

  ctx.clearRect(0, 0, width, height);

  // Subtle sky dome gradient inside horizon
  const domeGrad = ctx.createRadialGradient(
    cx + state.panX,
    cy + state.panY,
    radius * 0.05,
    cx + state.panX,
    cy + state.panY,
    radius * 1.15
  );
  if (red) {
    domeGrad.addColorStop(0, 'rgba(38, 8, 8, 0.92)');
    domeGrad.addColorStop(0.75, 'rgba(20, 4, 4, 0.95)');
    domeGrad.addColorStop(1, 'rgba(10, 2, 2, 1)');
  } else {
    domeGrad.addColorStop(0, 'rgba(14, 24, 52, 0.92)');
    domeGrad.addColorStop(0.7, 'rgba(7, 13, 29, 0.96)');
    domeGrad.addColorStop(1, 'rgba(4, 7, 16, 1)');
  }

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx + state.panX, cy + state.panY, radius, 0, Math.PI * 2);
  ctx.fillStyle = domeGrad;
  ctx.fill();
  ctx.clip();

  // Milky Way soft band
  const mw = milkyWayCurve(state.lat, lst);
  ctx.beginPath();
  let mwStarted = false;
  for (const pt of mw) {
    if (pt.alt < -8) {
      mwStarted = false;
      continue;
    }
    const p = projectAltAz(pt.alt, pt.az, hNorm, cx, cy, radius, state.panX, state.panY);
    if (!mwStarted) {
      ctx.moveTo(p.x, p.y);
      mwStarted = true;
    } else {
      ctx.lineTo(p.x, p.y);
    }
  }
  ctx.strokeStyle = red ? 'rgba(160, 40, 35, 0.12)' : 'rgba(150, 185, 255, 0.08)';
  ctx.lineWidth = Math.max(24, radius * 0.2);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  // Altitude & Azimuth grid
  if (state.showGrid) {
    ctx.strokeStyle = red ? 'rgba(180, 55, 45, 0.2)' : 'rgba(130, 165, 230, 0.14)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    for (const altRing of [30, 60]) {
      const rRing = ((90 - altRing) / 90) * radius;
      ctx.beginPath();
      ctx.arc(cx + state.panX, cy + state.panY, rRing, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Crosshairs (N-S, E-W)
    ctx.strokeStyle = red ? 'rgba(180, 55, 45, 0.16)' : 'rgba(130, 165, 230, 0.1)';
    for (let az = 0; az < 180; az += 45) {
      const p1 = projectAltAz(0, az, hNorm, cx, cy, radius, state.panX, state.panY);
      const p2 = projectAltAz(0, az + 180, hNorm, cx, cy, radius, state.panX, state.panY);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }

    // Zenith marker
    ctx.strokeStyle = red ? 'rgba(220, 75, 60, 0.45)' : 'rgba(170, 200, 255, 0.32)';
    ctx.beginPath();
    ctx.moveTo(cx + state.panX - 6, cy + state.panY);
    ctx.lineTo(cx + state.panX + 6, cy + state.panY);
    ctx.moveTo(cx + state.panX, cy + state.panY - 6);
    ctx.lineTo(cx + state.panX, cy + state.panY + 6);
    ctx.stroke();
  }

  // Determine if we are in "Solo Compare" sky mode (show ONLY the 2 compared items)
  const cmp = state.compareFocus;
  const cmpConstIds = new Set();
  const cmpStarIds = new Set();
  const cmpMessierIds = new Set();
  const cmpPlanetIds = new Set();
  if (cmp) {
    for (const entry of [cmp.a, cmp.b]) {
      if (entry.type === 'constellation') {
        cmpConstIds.add(entry.id);
        const c = CONSTELLATIONS.find((x) => x.id === entry.id);
        if (c) {
          for (const [sa, sb] of c.lines) {
            cmpStarIds.add(sa);
            cmpStarIds.add(sb);
          }
        }
      } else if (entry.type === 'star') {
        cmpStarIds.add(entry.id);
      } else if (entry.type === 'messier') {
        cmpMessierIds.add(entry.id);
      } else if (entry.type === 'planet' || entry.type === 'moon') {
        cmpPlanetIds.add(entry.id);
      }
    }
  }

  // Real J2000 bright star field (hidden during Solo Compare mode for maximum clarity)
  if (!cmp) {
    const twinklePhase = REDUCED_MOTION ? 0 : timestamp * 0.0014;
    const magLimit = state.zoom >= 1.7 ? 5.0 : state.zoom >= 1.25 ? 4.65 : 4.25;
    for (let i = 0; i < BRIGHT_STARS.length; i++) {
      const [ra, dec, mag] = BRIGHT_STARS[i];
      if (mag > magLimit) break; // BRIGHT_STARS is sorted brightest-first
      const h = equatorialToHorizontal(ra, dec, state.lat, lst);
      if (h.alt < -1) continue;
      const p = projectAltAz(h.alt, h.az, hNorm, cx, cy, radius, state.panX, state.panY);
      const magFade = Math.max(0.22, Math.min(0.92, (5.4 - mag) / 4.2));
      const twinkle = 0.85 + 0.15 * Math.sin(twinklePhase + i * 1.7);
      const alpha = Math.min(1, (h.alt + 1) / 8) * magFade * twinkle;
      const r = Math.max(0.65, Math.min(2.2, (5.5 - mag) * 0.42));
      ctx.fillStyle = red ? `rgba(215, 72, 60, ${alpha})` : `rgba(218, 232, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Constellation stick lines
  latestScreenConsts = [];
  if (state.showLines || cmp) {
    for (const c of CONSTELLATIONS) {
      if (cmp && !cmpConstIds.has(c.id)) continue;
      const isCmpA = cmp && cmp.a.type === 'constellation' && cmp.a.id === c.id;
      const isCmpB = cmp && cmp.b.type === 'constellation' && cmp.b.id === c.id;
      const isSelected = isCmpA || isCmpB || (state.selected?.type === 'constellation' && state.selected.id === c.id);
      ctx.beginPath();
      let hasVisibleSegment = false;
      for (const [idA, idB] of c.lines) {
        const a = latestStarPos[idA];
        const b = latestStarPos[idB];
        if (!a || !b) continue;
        if (!cmp && a.alt < -6 && b.alt < -6) continue;
        const pa = projectAltAz(a.alt, a.az, hNorm, cx, cy, radius, state.panX, state.panY);
        const pb = projectAltAz(b.alt, b.az, hNorm, cx, cy, radius, state.panX, state.panY);
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        hasVisibleSegment = true;
      }
      if (!hasVisibleSegment) continue;
      if (isCmpB) {
        ctx.strokeStyle = red ? 'rgba(255, 160, 120, 0.95)' : 'rgba(95, 230, 175, 0.95)';
        ctx.lineWidth = 2.6;
      } else if (isSelected) {
        ctx.strokeStyle = red ? 'rgba(255, 105, 85, 0.95)' : 'rgba(120, 195, 255, 0.95)';
        ctx.lineWidth = 2.4;
      } else {
        ctx.strokeStyle = red ? 'rgba(205, 65, 55, 0.36)' : 'rgba(125, 168, 240, 0.36)';
        ctx.lineWidth = 1.25;
      }
      ctx.stroke();
    }
  }

  // Catalog bright stars
  latestScreenStars = [];
  for (const star of STARS) {
    if (cmp && !cmpStarIds.has(star.id)) continue;
    const pos = latestStarPos[star.id];
    if (!pos || (!cmp && pos.alt < -2)) continue;
    const p = projectAltAz(pos.alt, pos.az, hNorm, cx, cy, radius, state.panX, state.panY);
    const fade = cmp ? 1 : Math.min(1, (pos.alt + 2) / 7);
    const isStarSelected = (cmp && cmpStarIds.has(star.id)) || (state.selected?.type === 'star' && state.selected.id === star.id);
    const size = Math.max(1.8, (4.4 - Math.max(-1.5, star.mag)) * (cmp ? 1.15 : 0.95));

    // Glow halo for brighter stars or selected star
    if (star.mag < 2.1 || isStarSelected) {
      const haloR = isStarSelected ? size * 5.2 : size * 3.1;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, haloR);
      if (red) {
        g.addColorStop(0, `rgba(255, 95, 78, ${0.42 * fade})`);
        g.addColorStop(1, 'rgba(255, 60, 45, 0)');
      } else {
        g.addColorStop(0, `rgba(210, 232, 255, ${0.42 * fade})`);
        g.addColorStop(1, 'rgba(120, 175, 255, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, haloR, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = red ? `rgba(255, 118, 96, ${0.95 * fade})` : star.color;
    ctx.globalAlpha = fade;
    ctx.beginPath();
    ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Bright star labels
    if ((state.showStars && (star.mag <= 1.35 || isStarSelected || (state.zoom >= 1.4 && star.mag <= 2.25))) || (cmp && ((cmp.a.type === 'star' && cmp.a.id === star.id) || (cmp.b.type === 'star' && cmp.b.id === star.id)))) {
      ctx.font = isStarSelected
        ? '600 12px -apple-system, BlinkMacSystemFont, sans-serif'
        : '500 10.5px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillStyle = red ? `rgba(255, 128, 108, ${0.88 * fade})` : `rgba(232, 240, 255, ${0.84 * fade})`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(star.name, p.x + size + 4, p.y);
    }

    latestScreenStars.push({ id: star.id, x: p.x, y: p.y, alt: pos.alt, mag: star.mag });
  }

  // Constellation names & pulsing target reticle
  const pulse = REDUCED_MOTION ? 1 : 0.85 + 0.15 * Math.sin(timestamp * 0.005);
  for (const c of CONSTELLATIONS) {
    if (cmp && !cmpConstIds.has(c.id)) continue;
    const pos = latestConstPos[c.id];
    if (!pos || (!cmp && pos.alt < -4)) continue;
    const p = projectAltAz(pos.alt, pos.az, hNorm, cx, cy, radius, state.panX, state.panY);
    const isCmpA = cmp && cmp.a.type === 'constellation' && cmp.a.id === c.id;
    const isCmpB = cmp && cmp.b.type === 'constellation' && cmp.b.id === c.id;
    const isSelected = isCmpA || isCmpB || (state.selected?.type === 'constellation' && state.selected.id === c.id);

    latestScreenConsts.push({ id: c.id, x: p.x, y: p.y, alt: pos.alt });

    if (isSelected) {
      ctx.strokeStyle = isCmpB
        ? (red ? 'rgba(255, 160, 120, 0.92)' : 'rgba(95, 230, 175, 0.92)')
        : (red ? 'rgba(255, 110, 90, 0.9)' : 'rgba(110, 195, 255, 0.9)');
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 18 * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (state.showLabels || isSelected) {
      const fade = cmp ? 1 : Math.min(1, (pos.alt + 4) / 10);
      ctx.font = isSelected
        ? '700 12.5px -apple-system, BlinkMacSystemFont, sans-serif'
        : '600 10.5px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.letterSpacing = '0.06em';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isCmpB
        ? (red ? '#ffab88' : '#7ef0be')
        : isSelected
          ? (red ? '#ff8b78' : '#a8dcff')
          : (red ? `rgba(225, 88, 72, ${0.72 * fade})` : `rgba(155, 192, 255, ${0.68 * fade})`);
      ctx.fillText(c.name.toUpperCase(), p.x, p.y - (isSelected ? 26 : 0));
      ctx.letterSpacing = '0px';
    }
  }

  // Messier deep-sky objects
  latestScreenMessier = [];
  if (state.showMessier || cmp) {
    for (const m of MESSIER_OBJECTS) {
      if (cmp && !cmpMessierIds.has(m.id)) continue;
      const pos = latestMessierPos[m.id];
      if (!pos || (!cmp && pos.alt < -2)) continue;
      const p = projectAltAz(pos.alt, pos.az, hNorm, cx, cy, radius, state.panX, state.panY);
      const isSelected = (cmp && cmpMessierIds.has(m.id)) || (state.selected?.type === 'messier' && state.selected.id === m.id);
      const fade = cmp ? 1 : Math.min(1, (pos.alt + 2) / 8);

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.PI / 4);
      const box = isSelected ? 7.5 : 4.5;
      ctx.strokeStyle = red
        ? `rgba(255, 110, 90, ${(isSelected ? 0.95 : 0.65) * fade})`
        : `rgba(120, 225, 200, ${(isSelected ? 0.95 : 0.68) * fade})`;
      ctx.lineWidth = isSelected ? 2 : 1.25;
      ctx.strokeRect(-box / 2, -box / 2, box, box);
      ctx.restore();

      if (state.showLabels || isSelected || state.zoom >= 1.3) {
        ctx.font = isSelected
          ? '700 11.5px -apple-system, BlinkMacSystemFont, sans-serif'
          : '500 9.5px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.fillStyle = red
          ? `rgba(255, 125, 105, ${(isSelected ? 0.95 : 0.72) * fade})`
          : `rgba(140, 232, 208, ${(isSelected ? 0.95 : 0.74) * fade})`;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(cmp ? m.name : m.short, p.x + 6, p.y);
      }

      latestScreenMessier.push({ id: m.id, x: p.x, y: p.y, alt: pos.alt });
    }
  }

  // Planets & Moon
  latestScreenPlanets = [];
  if (state.showPlanets || cmp) {
    const solarBodies = latestMoonPos ? [latestMoonPos, ...latestPlanets] : [...latestPlanets];
    for (const body of solarBodies) {
      if (cmp && !cmpPlanetIds.has(body.id)) continue;
      if (!cmp && body.alt < -2) continue;
      const isMoon = body.id === 'moon';
      const type = isMoon ? 'moon' : 'planet';
      const p = projectAltAz(body.alt, body.az, hNorm, cx, cy, radius, state.panX, state.panY);
      const isSelected = (cmp && cmpPlanetIds.has(body.id)) || (state.selected?.type === type && state.selected.id === body.id);
      const fade = cmp ? 1 : Math.min(1, (body.alt + 2) / 8);

      const discR = isMoon ? 7.5 : body.id === 'venus' || body.id === 'jupiter' ? 5.2 : 4.2;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, discR * 3.1);
      if (red) {
        g.addColorStop(0, `rgba(255, 105, 85, ${0.52 * fade})`);
        g.addColorStop(1, 'rgba(255, 65, 45, 0)');
      } else {
        g.addColorStop(0, `rgba(255, 224, 155, ${0.46 * fade})`);
        g.addColorStop(1, 'rgba(255, 200, 120, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, discR * 3.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = red ? `rgba(255, 128, 105, ${0.95 * fade})` : body.color;
      ctx.globalAlpha = fade;
      ctx.beginPath();
      ctx.arc(p.x, p.y, discR, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      if (body.id === 'saturn') {
        ctx.strokeStyle = red ? `rgba(255, 125, 100, ${0.85 * fade})` : `rgba(240, 220, 165, ${0.85 * fade})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, discR * 1.9, discR * 0.6, -0.35, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (isSelected) {
        ctx.strokeStyle = red ? 'rgba(255, 120, 100, 0.95)' : 'rgba(255, 218, 120, 0.95)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 16 * pulse, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.font = '700 11px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillStyle = red ? `rgba(255, 140, 118, ${0.92 * fade})` : `rgba(255, 226, 152, ${0.92 * fade})`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(isMoon ? `${body.emoji} Moon` : body.name, p.x + discR + 5, p.y);

      latestScreenPlanets.push({ type, id: body.id, x: p.x, y: p.y, alt: body.alt });
    }
  }

  // Dashed angular-separation line between A and B during Solo Compare mode
  if (cmp) {
    const posA = getObjectPosition(cmp.a.type, cmp.a.id);
    const posB = getObjectPosition(cmp.b.type, cmp.b.id);
    if (posA && posB) {
      const pa = projectAltAz(posA.alt, posA.az, hNorm, cx, cy, radius, state.panX, state.panY);
      const pb = projectAltAz(posB.alt, posB.az, hNorm, cx, cy, radius, state.panX, state.panY);
      ctx.save();
      ctx.strokeStyle = red ? 'rgba(255, 145, 110, 0.65)' : 'rgba(190, 225, 255, 0.58)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();
      ctx.setLineDash([]);

      const sep = angularSeparationDeg(posA.alt, posA.az, posB.alt, posB.az);
      const mx = (pa.x + pb.x) / 2;
      const my = (pa.y + pb.y) / 2;
      ctx.font = '700 11px -apple-system, BlinkMacSystemFont, sans-serif';
      const label = `${Math.round(sep)}° apart`;
      const tw = ctx.measureText(label).width + 14;
      ctx.fillStyle = red ? 'rgba(30, 8, 8, 0.9)' : 'rgba(10, 18, 38, 0.9)';
      ctx.strokeStyle = red ? 'rgba(255, 120, 100, 0.6)' : 'rgba(120, 195, 255, 0.6)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(mx - tw / 2, my - 11, tw, 22, 11);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = red ? '#ff9f88' : '#d8eeff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, mx, my);
      ctx.restore();
    }
  }

  // Pulsing reticle for selected star
  if (state.selected?.type === 'star') {
    const pos = latestStarPos[state.selected.id];
    if (pos && pos.alt >= -2) {
      const p = projectAltAz(pos.alt, pos.az, hNorm, cx, cy, radius, state.panX, state.panY);
      ctx.strokeStyle = red ? 'rgba(255, 110, 90, 0.92)' : 'rgba(110, 195, 255, 0.92)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 15 * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.restore(); // end horizon clip

  // Horizon Ring
  ctx.strokeStyle = red ? 'rgba(220, 75, 62, 0.55)' : 'rgba(120, 168, 255, 0.42)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(cx + state.panX, cy + state.panY, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Cardinal Direction Labels outside horizon ring
  const cardinals = [
    { az: 0, label: 'N', major: true },
    { az: 45, label: 'NE', major: false },
    { az: 90, label: 'E', major: true },
    { az: 135, label: 'SE', major: false },
    { az: 180, label: 'S', major: true },
    { az: 225, label: 'SW', major: false },
    { az: 270, label: 'W', major: true },
    { az: 315, label: 'NW', major: false },
  ];
  for (const card of cardinals) {
    const p = projectAltAz(0, card.az, hNorm, cx, cy, radius + (card.major ? 16 : 14), state.panX, state.panY);
    ctx.font = card.major
      ? '700 13px -apple-system, BlinkMacSystemFont, sans-serif'
      : '500 10px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (card.az === 0) {
      ctx.fillStyle = red ? '#ff6f5b' : '#7ec4ff';
    } else if (card.major) {
      ctx.fillStyle = red ? 'rgba(235, 95, 80, 0.9)' : 'rgba(226, 236, 255, 0.88)';
    } else {
      ctx.fillStyle = red ? 'rgba(195, 70, 58, 0.58)' : 'rgba(165, 185, 220, 0.52)';
    }
    ctx.fillText(card.label, p.x, p.y);
  }
}

function animate(ts) {
  if (state.activeTab === 'sky') {
    drawSky(ts);
  }
  animFrameId = requestAnimationFrame(animate);
}

function getObjectPosition(type, id) {
  if (type === 'constellation') return latestConstPos[id] || null;
  if (type === 'star') return latestStarPos[id] || null;
  if (type === 'moon') return latestMoonPos;
  if (type === 'planet') return latestPlanets.find((p) => p.id === id) || null;
  if (type === 'messier') return latestMessierPos[id] || null;
  return null;
}

function getObjectName(type, id) {
  if (type === 'constellation') return CONSTELLATIONS.find((c) => c.id === id)?.name;
  if (type === 'star') return STAR_MAP[id]?.name;
  if (type === 'moon') return 'Moon';
  if (type === 'planet') return latestPlanets.find((p) => p.id === id)?.name;
  if (type === 'messier') return MESSIER_OBJECTS.find((m) => m.id === id)?.name;
  return null;
}

function isSelected(type, id) {
  return state.selected?.type === type && state.selected?.id === id;
}

function angularSeparationDeg(alt1, az1, alt2, az2) {
  const r = Math.PI / 180;
  const a1 = alt1 * r;
  const a2 = alt2 * r;
  const dz = (az1 - az2) * r;
  const cosSep = Math.sin(a1) * Math.sin(a2) + Math.cos(a1) * Math.cos(a2) * Math.cos(dz);
  return Math.acos(Math.max(-1, Math.min(1, cosSep))) * (180 / Math.PI);
}

function syncTargetBanner() {
  if (state.compareFocus) {
    const { a, b } = state.compareFocus;
    const nameA = getObjectName(a.type, a.id) || a.id;
    const nameB = getObjectName(b.type, b.id) || b.id;
    const posA = getObjectPosition(a.type, a.id);
    const posB = getObjectPosition(b.type, b.id);
    const sepText =
      posA && posB
        ? ` · ${Math.round(angularSeparationDeg(posA.alt, posA.az, posB.alt, posB.az))}° apart`
        : '';
    els.targetBannerText.textContent = `Comparing ${nameA} vs ${nameB}${sepText}`;
    els.btnClearTarget.textContent = 'Show All Stars';
    els.targetBanner.hidden = false;
    return;
  }

  els.btnClearTarget.textContent = 'Clear';
  if (!state.selected) {
    els.targetBanner.hidden = true;
    return;
  }
  const { type, id } = state.selected;
  const pos = getObjectPosition(type, id);
  const name = getObjectName(type, id);
  if (!name) {
    els.targetBanner.hidden = true;
    return;
  }
  const dir = pos ? `${compassDirection(pos.az)} · ${Math.round(pos.alt)}°` : '';
  els.targetBannerText.textContent = dir ? `${name} (${dir})` : name;
  els.targetBanner.hidden = false;
}

// Selection & Detail Sheet
function selectObject(type, id, { center = false } = {}) {
  state.selected = { type, id };
  persist();
  updateDetailSheet();
  els.detailSheet.hidden = false;
  syncTargetBanner();

  const pos = getObjectPosition(type, id);
  if (center && pos) {
    targetHeading = mod(pos.az, 360);
    state.panX = 0;
    state.panY = 0;
    state.zoom = Math.max(state.zoom, pos.alt > 50 ? 1.05 : 1.15);
  }
}

function clearSelection() {
  if (state.compareFocus) {
    state.compareFocus = null;
    syncTargetBanner();
    return;
  }
  state.selected = null;
  persist();
  lastMediaKey = null;
  if (mediaAbort) mediaAbort.abort();
  stopNarration();
  stopMediaRotation();
  stopDetailVideo();
  els.detailSheet.hidden = true;
  els.targetBanner.hidden = true;
  if (state.activeTab === 'lookup') renderLookup();
  if (state.activeTab === 'logbook') renderLogbook();
}

function svgEl(tag, attrs = {}, text = null) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  if (text !== null) el.textContent = text;
  return el;
}

function armLengthRuleOfThumb(altDeg) {
  if (altDeg < 0) return 'Below horizon right now';
  if (altDeg < 4) return 'Right along the horizon';
  if (altDeg <= 12) return '~1 fist at arm’s length';
  if (altDeg <= 24) return '~1 handspan up';
  if (altDeg <= 38) return '~1/3 up the sky';
  if (altDeg <= 56) return '~halfway to overhead';
  if (altDeg <= 74) return '~3/4 up the sky';
  return 'Nearly straight overhead';
}

function renderSightGuide(altDeg, azDeg, dirLabel) {
  const roundedAlt = Math.round(altDeg);
  const roundedAz = Math.round(mod(azDeg, 360));
  const clampedAlt = Math.max(-30, Math.min(90, altDeg));
  const isAbove = altDeg >= 0;

  // --- Panel 1: Side-view horizon & elevation angle ---
  const altSvg = els.sightAltSvg;
  altSvg.replaceChildren();

  const ox = 28; // observer x
  const oy = 70; // horizon y
  const rayLen = 82;
  const rad = (clampedAlt * Math.PI) / 180;
  const sx = ox + rayLen * Math.cos(rad);
  const sy = oy - rayLen * Math.sin(rad);

  // Subtle sky dome quarter-arc (0° to 90°)
  altSvg.append(
    svgEl('path', {
      d: `M ${ox + 68} ${oy} A 68 68 0 0 0 ${ox} ${oy - 68}`,
      fill: 'none',
      stroke: 'var(--border)',
      'stroke-width': 1.2,
      'stroke-dasharray': '3 4',
    }),
    // Ground / Horizon line
    svgEl('line', {
      x1: 8,
      y1: oy,
      x2: 170,
      y2: oy,
      stroke: 'var(--text-muted)',
      'stroke-width': 1.6,
      'stroke-opacity': 0.7,
    }),
    // Zenith guide
    svgEl('line', {
      x1: ox,
      y1: oy,
      x2: ox,
      y2: 8,
      stroke: 'var(--border)',
      'stroke-width': 1,
    }),
    svgEl('text', {
      x: ox + 5,
      y: 12,
      fill: 'var(--text-muted)',
      'font-size': 8.5,
      'font-family': 'var(--font-ui)',
    }, '90° zenith'),
    svgEl('text', {
      x: 168,
      y: oy + 12,
      'text-anchor': 'end',
      fill: 'var(--text-muted)',
      'font-size': 8.5,
      'font-family': 'var(--font-ui)',
    }, '0° horizon')
  );

  // Angle wedge arc from horizon to sightline
  const arcR = 30;
  const ax = ox + arcR * Math.cos(rad);
  const ay = oy - arcR * Math.sin(rad);
  const sweepFlag = isAbove ? 0 : 1;
  if (Math.abs(clampedAlt) >= 2) {
    altSvg.append(
      svgEl('path', {
        d: `M ${ox + arcR} ${oy} A ${arcR} ${arcR} 0 0 ${sweepFlag} ${ax} ${ay}`,
        fill: 'none',
        stroke: isAbove ? 'var(--accent)' : 'var(--text-muted)',
        'stroke-width': 2.2,
      })
    );
  }

  // Sightline ray
  altSvg.append(
    svgEl('line', {
      x1: ox,
      y1: oy,
      x2: sx,
      y2: sy,
      stroke: isAbove ? 'var(--accent)' : 'var(--text-muted)',
      'stroke-width': 2,
      'stroke-dasharray': isAbove ? 'none' : '4 3',
    }),
    // Observer dot
    svgEl('circle', {
      cx: ox,
      cy: oy,
      r: 3.5,
      fill: 'var(--text)',
    }),
    svgEl('text', {
      x: ox,
      y: oy + 14,
      'text-anchor': 'middle',
      fill: 'var(--text-muted)',
      'font-size': 8,
      'font-family': 'var(--font-ui)',
    }, 'You'),
    // Star target dot + glow
    svgEl('circle', {
      cx: sx,
      cy: sy,
      r: 7.5,
      fill: isAbove ? 'var(--accent)' : 'var(--text-muted)',
      opacity: isAbove ? 0.25 : 0.14,
    }),
    svgEl('circle', {
      cx: sx,
      cy: sy,
      r: 3.5,
      fill: isAbove ? 'var(--good)' : 'var(--text-muted)',
    }),
    // Angle label near star
    svgEl('text', {
      x: Math.min(166, Math.max(46, sx + 10)),
      y: Math.min(oy + 22, Math.max(16, sy - 4)),
      'text-anchor': sx > 130 ? 'end' : 'start',
      fill: isAbove ? 'var(--text)' : 'var(--text-muted)',
      'font-size': 10,
      'font-weight': 700,
      'font-family': 'var(--font-ui)',
    }, `${roundedAlt}°`)
  );

  els.sightAltCaption.textContent = isAbove
    ? `${roundedAlt}° up · ${armLengthRuleOfThumb(roundedAlt)}`
    : `${roundedAlt}° · ${armLengthRuleOfThumb(roundedAlt)}`;

  // --- Panel 2: Top-down compass dial (N=0, E=90, S=180, W=270) ---
  const azSvg = els.sightAzSvg;
  azSvg.replaceChildren();

  const cx = 56;
  const cy = 48;
  const r = 30;
  const azRad = (roundedAz * Math.PI) / 180;
  const nx = cx + (r - 4) * Math.sin(azRad);
  const ny = cy - (r - 4) * Math.cos(azRad);

  azSvg.append(
    svgEl('circle', {
      cx,
      cy,
      r,
      fill: 'none',
      stroke: 'var(--border)',
      'stroke-width': 1.4,
    }),
    svgEl('text', { x: cx, y: cy - r - 6, 'text-anchor': 'middle', fill: 'var(--accent)', 'font-size': 9.5, 'font-weight': 700, 'font-family': 'var(--font-ui)' }, 'N'),
    svgEl('text', { x: cx + r + 8, y: cy + 3, 'text-anchor': 'middle', fill: 'var(--text-muted)', 'font-size': 8.5, 'font-family': 'var(--font-ui)' }, 'E'),
    svgEl('text', { x: cx, y: cy + r + 12, 'text-anchor': 'middle', fill: 'var(--text-muted)', 'font-size': 8.5, 'font-family': 'var(--font-ui)' }, 'S'),
    svgEl('text', { x: cx - r - 9, y: cy + 3, 'text-anchor': 'middle', fill: 'var(--text-muted)', 'font-size': 8.5, 'font-family': 'var(--font-ui)' }, 'W'),
    // Needle
    svgEl('line', {
      x1: cx,
      y1: cy,
      x2: nx,
      y2: ny,
      stroke: isAbove ? 'var(--accent)' : 'var(--text-muted)',
      'stroke-width': 2.5,
      'stroke-linecap': 'round',
    }),
    svgEl('circle', {
      cx: nx,
      cy: ny,
      r: 3.6,
      fill: isAbove ? 'var(--good)' : 'var(--text-muted)',
    }),
    svgEl('circle', {
      cx,
      cy,
      r: 2.8,
      fill: 'var(--text)',
    })
  );

  els.sightAzCaption.textContent = `Face ${dirLabel} (${roundedAz}°)`;
}

function makeMetricChip(text, extraClass = '') {
  const span = document.createElement('span');
  span.className = extraClass ? `metric-chip ${extraClass}` : 'metric-chip';
  span.textContent = text;
  return span;
}

function updateDetailSheet() {
  if (!state.selected) return;
  const { type, id } = state.selected;

  if (type === 'constellation') {
    const c = CONSTELLATIONS.find((item) => item.id === id);
    const pos = latestConstPos[id];
    if (!c || !pos) return;
    els.detailTitle.textContent = c.name;
    els.detailSubtitle.textContent = `${c.subtitle} · ${c.abbr} · Best in ${c.bestSeason}`;
    const visible = pos.isVisible;
    els.detailMetrics.replaceChildren(
      makeMetricChip(visible ? 'Visible now' : 'Below horizon', visible ? 'is-good' : 'is-low'),
      makeMetricChip(`Alt ${Math.round(pos.alt)}°`),
      makeMetricChip(`${pos.direction} (${Math.round(pos.az)}°)`),
      makeMetricChip(c.hemisphere)
    );
    renderSightGuide(pos.alt, pos.az, pos.direction);
    els.detailSummary.textContent = c.summary;
    els.detailTip.textContent = `Spotter tip: ${c.tip} Brightest: ${c.brightest}.`;
    els.targetBannerText.textContent = `${c.name} (${pos.direction} · ${Math.round(pos.alt)}°)`;
    loadDetailMedia('constellation', c);
  } else if (type === 'star') {
    const s = STAR_MAP[id];
    const pos = latestStarPos[id];
    if (!s || !pos) return;
    const parent = CONSTELLATIONS.find((c) => c.lines.some(([a, b]) => a === id || b === id));
    els.detailTitle.textContent = s.name;
    els.detailSubtitle.textContent = `${s.bayer}${parent ? ` · ${parent.name}` : ''}`;
    const visible = pos.alt > 0;
    els.detailMetrics.replaceChildren(
      makeMetricChip(visible ? 'Above horizon' : 'Below horizon', visible ? 'is-good' : 'is-low'),
      makeMetricChip(`Alt ${Math.round(pos.alt)}°`),
      makeMetricChip(`${compassDirection(pos.az)} (${Math.round(pos.az)}°)`),
      makeMetricChip(`Mag ${s.mag.toFixed(2)}`)
    );
    renderSightGuide(pos.alt, pos.az, compassDirection(pos.az));
    els.detailSummary.textContent = parent
      ? `${s.name} is a landmark star inside ${parent.name} (${parent.subtitle}). Lower magnitude numbers indicate brighter stars.`
      : `${s.name} is one of the brightest reference stars in the night sky. Lower magnitude numbers indicate brighter stars.`;
    els.detailTip.textContent = parent
      ? `Constellation tip: ${parent.tip}`
      : `Best seen when facing ${compassDirection(pos.az)} at about ${Math.max(0, Math.round(pos.alt))}° above the horizon.`;
    els.targetBannerText.textContent = `${s.name} (${compassDirection(pos.az)} · ${Math.round(pos.alt)}°)`;
    loadDetailMedia('star', s);
  } else if (type === 'moon' || type === 'planet') {
    const body = getObjectPosition(type, id);
    if (!body) return;
    const dir = compassDirection(body.az);
    const visible = body.alt > 0;
    els.detailTitle.textContent = type === 'moon' ? `${body.emoji} Moon` : body.name;
    els.detailSubtitle.textContent = body.subtitle;
    els.detailMetrics.replaceChildren(
      makeMetricChip(visible ? 'Above horizon' : 'Below horizon', visible ? 'is-good' : 'is-low'),
      makeMetricChip(`Alt ${Math.round(body.alt)}°`),
      makeMetricChip(`${dir} (${Math.round(body.az)}°)`),
      makeMetricChip(type === 'moon' ? `${body.illumination}% lit` : `Mag ${body.mag.toFixed(1)}`)
    );
    renderSightGuide(body.alt, body.az, dir);
    els.detailSummary.textContent = type === 'moon'
      ? `Currently in ${body.phaseName} (${body.illumination}% illuminated). Use the horizon visual above to locate it.`
      : `${body.name} position calculated from built-in J2000 Keplerian orbital elements (~0.5°–1° accuracy).`;
    els.detailTip.textContent = type === 'moon'
      ? 'Bright moonlight washes out faint nebulae — great nights for craters, planets, and double stars!'
      : `Look toward ${dir} about ${Math.max(0, Math.round(body.alt))}° above the horizon for a steady, non-twinkling light.`;
    els.targetBannerText.textContent = `${body.name} (${dir} · ${Math.round(body.alt)}°)`;
    loadDetailMedia(type, body);
  } else if (type === 'messier') {
    const m = MESSIER_OBJECTS.find((item) => item.id === id);
    const pos = latestMessierPos[id];
    if (!m || !pos) return;
    const dir = compassDirection(pos.az);
    const visible = pos.alt > 0;
    els.detailTitle.textContent = m.name;
    els.detailSubtitle.textContent = `${m.typeLabel} · Messier Catalog`;
    els.detailMetrics.replaceChildren(
      makeMetricChip(visible ? 'Above horizon' : 'Below horizon', visible ? 'is-good' : 'is-low'),
      makeMetricChip(`Alt ${Math.round(pos.alt)}°`),
      makeMetricChip(`${dir} (${Math.round(pos.az)}°)`),
      makeMetricChip(`Mag ${m.mag.toFixed(1)}`)
    );
    renderSightGuide(pos.alt, pos.az, dir);
    els.detailSummary.textContent = m.summary;
    els.detailTip.textContent = `Spotter tip: ${m.tip}`;
    els.targetBannerText.textContent = `${m.short} (${dir} · ${Math.round(pos.alt)}°)`;
    loadDetailMedia('messier', m);
  }
  syncFoundButton();
}

// Tabs
function switchTab(tab) {
  state.activeTab = tab;
  els.viewSky.hidden = tab !== 'sky';
  els.viewLookup.hidden = tab !== 'lookup';
  els.viewLogbook.hidden = tab !== 'logbook';
  els.viewSettings.hidden = tab !== 'settings';
  for (const btn of els.navTabs) {
    const active = btn.dataset.tab === tab;
    btn.classList.toggle('is-active', active);
    if (active) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  }
  if (tab === 'sky') {
    resizeCanvas();
  } else if (tab === 'lookup') {
    renderLookup();
  } else if (tab === 'logbook') {
    renderLogbook();
  } else if (tab === 'settings') {
    syncSettingsUI();
  }
}

function computeBestTargets() {
  const candidates = [];

  // 1. Visible bright planets (up to 2 highest/brightest)
  const visPlanets = latestPlanets
    .filter((p) => p.alt >= 6)
    .sort((a, b) => a.mag - b.mag || b.alt - a.alt)
    .slice(0, 2);
  for (const p of visPlanets) {
    const hook = p.id === 'venus'
      ? 'Dazzling planet beacon'
      : p.id === 'jupiter'
        ? 'Bright king of planets'
        : p.id === 'mars'
          ? 'Steady red glow'
          : p.id === 'saturn'
            ? 'Ringed gas giant'
            : 'Elusive inner planet';
    candidates.push({
      type: 'planet',
      id: p.id,
      kind: 'Planet',
      name: p.name,
      alt: p.alt,
      az: p.az,
      hook,
    });
  }

  // 2. Moon (if comfortably above horizon)
  if (latestMoonPos && latestMoonPos.alt >= 6) {
    candidates.push({
      type: 'moon',
      id: 'moon',
      kind: 'Moon',
      name: `${latestMoonPos.emoji} Moon`,
      alt: latestMoonPos.alt,
      az: latestMoonPos.az,
      hook: `${latestMoonPos.illumination}% lit · ${latestMoonPos.phaseName}`,
    });
  }

  // 3. Top visible constellations (prefer iconic ones highest in the sky)
  const iconicIds = new Set(['orion', 'ursa_major', 'cassiopeia', 'cygnus', 'scorpius', 'crux', 'leo', 'taurus', 'pegasus', 'lyra']);
  const visConsts = CONSTELLATIONS
    .map((c) => ({ c, pos: latestConstPos[c.id] }))
    .filter(({ pos }) => pos && pos.isVisible && pos.alt >= 15)
    .sort((a, b) => {
      const aIconic = iconicIds.has(a.c.id) ? 1 : 0;
      const bIconic = iconicIds.has(b.c.id) ? 1 : 0;
      if (aIconic !== bIconic) return bIconic - aIconic;
      return b.pos.alt - a.pos.alt;
    })
    .slice(0, 2);
  for (const { c, pos } of visConsts) {
    candidates.push({
      type: 'constellation',
      id: c.id,
      kind: 'Constellation',
      name: c.name,
      alt: pos.alt,
      az: pos.az,
      hook: c.subtitle,
    });
  }

  // 4. Best visible Messier deep-sky object (brightest high target)
  const visMessier = MESSIER_OBJECTS
    .map((m) => ({ m, pos: latestMessierPos[m.id] }))
    .filter(({ pos }) => pos && pos.alt >= 12)
    .sort((a, b) => a.m.mag - b.m.mag || b.pos.alt - a.pos.alt)
    .slice(0, 2);
  for (const { m, pos } of visMessier) {
    candidates.push({
      type: 'messier',
      id: m.id,
      kind: 'Deep Sky',
      name: `${m.short} ${m.name.replace(m.short, '').trim()}`,
      alt: pos.alt,
      az: pos.az,
      hook: `${m.typeLabel} · mag ${m.mag.toFixed(1)}`,
    });
  }

  return candidates.slice(0, 6);
}

function renderBestTargets() {
  const showStrip = state.searchQuery.trim().length === 0 && state.filter === 'all';
  if (!showStrip) {
    els.bestSection.hidden = true;
    return;
  }

  const picks = computeBestTargets();
  if (picks.length === 0) {
    els.bestSection.hidden = true;
    return;
  }

  els.bestSection.hidden = false;
  els.bestSub.textContent = `${picks.length} highlights · ${formatTimeShort(effectiveDate())}`;
  els.bestStrip.replaceChildren();

  for (const item of picks) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = isSelected(item.type, item.id) ? 'best-card is-selected' : 'best-card';

    const kind = document.createElement('span');
    kind.className = 'best-card-kind';
    kind.textContent = isSpotted(item.type, item.id) ? `✓ ${item.kind}` : item.kind;

    const name = document.createElement('span');
    name.className = 'best-card-name';
    name.textContent = item.name;

    const meta = document.createElement('span');
    meta.className = 'best-card-meta';
    meta.textContent = `${compassDirection(item.az)} · ${Math.round(item.alt)}° up`;

    const hook = document.createElement('span');
    hook.className = 'best-card-hook';
    hook.textContent = item.hook;

    card.append(kind, name, meta, hook);
    card.addEventListener('click', () => {
      switchTab('sky');
      selectObject(item.type, item.id, { center: true });
    });
    els.bestStrip.appendChild(card);
  }
}

// Lookup view rendering
function renderLookup() {
  renderBestTargets();
  const q = state.searchQuery.trim().toLowerCase();
  const filter = state.filter;
  const items = [];

  if (filter === 'planets' || filter === 'all' || filter === 'visible') {
    const solarBodies = latestMoonPos ? [latestMoonPos, ...latestPlanets] : [...latestPlanets];
    for (const body of solarBodies) {
      const isMoon = body.id === 'moon';
      const visible = body.alt > 0;
      if (filter === 'visible' && !visible) continue;
      if (q) {
        const hay = `${body.name} ${body.subtitle} ${isMoon ? 'moon lunar phase' : 'planet solar system'}`.toLowerCase();
        if (!hay.includes(q)) continue;
      } else if (filter === 'all' && !isMoon) {
        // Keep all 5 planets visible at the top/sorted naturally in All too
      }
      items.push({
        type: isMoon ? 'moon' : 'planet',
        id: body.id,
        name: isMoon ? `${body.emoji} Moon` : body.name,
        sub: isMoon ? `Moon · ${body.subtitle}` : `Planet · ${body.subtitle}`,
        alt: body.alt,
        az: body.az,
        dir: compassDirection(body.az),
        visible,
      });
    }
  }

  if (filter === 'messier' || (filter === 'all' && q.length > 0)) {
    for (const m of MESSIER_OBJECTS) {
      const pos = latestMessierPos[m.id];
      if (!pos) continue;
      if (q) {
        const hay = `${m.name} ${m.short} ${m.typeLabel} ${m.summary} messier deep sky`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      items.push({
        type: 'messier',
        id: m.id,
        name: m.name,
        sub: `${m.typeLabel} · Mag ${m.mag.toFixed(1)}`,
        alt: pos.alt,
        az: pos.az,
        dir: compassDirection(pos.az),
        visible: pos.alt > 0,
      });
    }
  }

  if (filter !== 'stars' && filter !== 'planets' && filter !== 'messier') {
    for (const c of CONSTELLATIONS) {
      const pos = latestConstPos[c.id];
      if (!pos) continue;
      if (filter === 'visible' && !pos.isVisible) continue;
      if (filter === 'Northern' && c.hemisphere !== 'Northern' && c.hemisphere !== 'Both') continue;
      if (filter === 'Southern' && c.hemisphere !== 'Southern' && c.hemisphere !== 'Both') continue;
      if (q) {
        const hay = `${c.name} ${c.subtitle} ${c.abbr} ${c.brightest} ${c.summary} ${c.bestSeason}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      items.push({
        type: 'constellation',
        id: c.id,
        name: c.name,
        sub: `${c.subtitle} · Best in ${c.bestSeason}`,
        alt: pos.alt,
        az: pos.az,
        dir: pos.direction,
        visible: pos.isVisible,
      });
    }
  }

  if (filter === 'stars' || (filter === 'all' && q.length > 0)) {
    for (const s of STARS) {
      const pos = latestStarPos[s.id];
      if (!pos) continue;
      if (filter === 'stars' && s.mag > 2.7 && !q) continue;
      if (q) {
        const hay = `${s.name} ${s.bayer}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      items.push({
        type: 'star',
        id: s.id,
        name: s.name,
        sub: `Star · ${s.bayer} · Mag ${s.mag.toFixed(2)}`,
        alt: pos.alt,
        az: pos.az,
        dir: compassDirection(pos.az),
        visible: pos.alt > 0,
      });
    }
  }

  items.sort((a, b) => {
    if (a.visible !== b.visible) return a.visible ? -1 : 1;
    return b.alt - a.alt;
  });

  const visCount = items.filter((i) => i.visible).length;
  els.lookupCount.textContent = `${items.length} found · ${visCount} currently above horizon`;
  els.lookupList.replaceChildren();

  if (items.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'inline-note';
    empty.textContent = 'No matching constellations or stars. Try searching "Orion", "Sirius", "Dipper", or switch filters.';
    els.lookupList.appendChild(empty);
    return;
  }

  for (const item of items) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = isSelected(item.type, item.id) ? 'result-card is-selected' : 'result-card';

    const main = document.createElement('div');
    main.className = 'result-main';
    const nameEl = document.createElement('span');
    nameEl.className = 'result-name';
    nameEl.textContent = isSpotted(item.type, item.id) ? `✓ ${item.name}` : item.name;
    const subEl = document.createElement('span');
    subEl.className = 'result-sub';
    subEl.textContent = item.sub;
    main.append(nameEl, subEl);

    const status = document.createElement('div');
    status.className = 'result-status';
    const badge = document.createElement('span');
    badge.className = item.visible ? 'badge badge-visible' : 'badge';
    badge.textContent = item.visible ? 'Visible' : 'Below';
    const bearing = document.createElement('span');
    bearing.className = 'bearing-text';
    bearing.textContent = `${item.dir} · ${Math.round(item.alt)}°`;
    status.append(badge, bearing);

    card.append(main, status);
    card.addEventListener('click', () => {
      switchTab('sky');
      selectObject(item.type, item.id, { center: true });
    });
    els.lookupList.appendChild(card);
  }
}

// Live Compass (DeviceOrientationEvent) with 2.5s watchdog fallback for flaky Android/desktop sensors
let orientationHandler = null;
let compassWatchdog = null;
let compassGotReading = false;

function stopCompass(message = null) {
  state.compassActive = false;
  clearTimeout(compassWatchdog);
  compassWatchdog = null;
  if (orientationHandler) {
    window.removeEventListener('deviceorientation', orientationHandler, true);
    window.removeEventListener('deviceorientationabsolute', orientationHandler, true);
    orientationHandler = null;
  }
  els.btnCompass.setAttribute('aria-pressed', 'false');
  if (message) {
    els.gpsMessage.textContent = message;
    els.hudHint.textContent = message;
    els.hudHint.classList.remove('is-faded');
    scheduleHintFade();
  }
}

async function toggleCompass() {
  if (state.compassActive) {
    stopCompass();
    return;
  }

  if (!('DeviceOrientationEvent' in window)) {
    stopCompass('Compass unavailable — drag to rotate manually.');
    return;
  }

  if (typeof DeviceOrientationEvent.requestPermission === 'function') {
    try {
      const res = await DeviceOrientationEvent.requestPermission();
      if (res !== 'granted') {
        stopCompass('Compass permission denied — drag to rotate manually.');
        return;
      }
    } catch {
      stopCompass('Compass unavailable — drag to rotate manually.');
      return;
    }
  }

  compassGotReading = false;
  orientationHandler = (e) => {
    let heading = null;
    if (typeof e.webkitCompassHeading === 'number' && Number.isFinite(e.webkitCompassHeading)) {
      heading = e.webkitCompassHeading;
    } else if (typeof e.alpha === 'number' && Number.isFinite(e.alpha)) {
      heading = mod(360 - e.alpha, 360);
    }
    if (heading === null) return;
    if (!compassGotReading) {
      compassGotReading = true;
      clearTimeout(compassWatchdog);
      compassWatchdog = null;
    }
    const diff = mod(heading - state.heading + 540, 360) - 180;
    state.heading = mod(state.heading + diff * 0.25, 360);
    targetHeading = null;
  };

  window.addEventListener('deviceorientationabsolute', orientationHandler, true);
  window.addEventListener('deviceorientation', orientationHandler, true);
  state.compassActive = true;
  els.btnCompass.setAttribute('aria-pressed', 'true');
  els.hudHint.textContent = 'Live compass active — point toward the sky';
  els.hudHint.classList.remove('is-faded');

  // If no valid compass reading arrives within 2.5s, fall back clearly instead of failing silently
  compassWatchdog = setTimeout(() => {
    if (state.compassActive && !compassGotReading) {
      stopCompass('Compass sensor not responding — drag to rotate manually.');
    }
  }, 2500);
}

function scheduleHintFade() {
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => {
    els.hudHint.classList.add('is-faded');
  }, 4500);
}

// Pointer / Touch gestures on canvas (drag rotate, pinch zoom, tap select)
const pointers = new Map();
let gestureStart = null;
let movedDist = 0;

els.canvas.addEventListener('pointerdown', (e) => {
  els.canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  els.hudHint.classList.add('is-faded');
  if (pointers.size === 1) {
    movedDist = 0;
    gestureStart = {
      type: 'drag',
      x: e.clientX,
      y: e.clientY,
      heading: state.heading,
      panX: state.panX,
      panY: state.panY,
    };
  } else if (pointers.size === 2) {
    const pts = Array.from(pointers.values());
    gestureStart = {
      type: 'pinch',
      dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y),
      zoom: state.zoom,
    };
  }
});

els.canvas.addEventListener('pointermove', (e) => {
  if (!pointers.has(e.pointerId) || !gestureStart) return;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

  if (pointers.size === 1 && gestureStart.type === 'drag') {
    const dx = e.clientX - gestureStart.x;
    const dy = e.clientY - gestureStart.y;
    movedDist += Math.hypot(dx, dy);
    if (!state.compassActive) {
      targetHeading = null;
      state.heading = mod(gestureStart.heading + dx * 0.35, 360);
    }
    const maxPan = Math.min(width, height) * 0.32 * state.zoom;
    state.panY = Math.max(-maxPan, Math.min(maxPan, gestureStart.panY + dy * 0.65));
  } else if (pointers.size === 2 && gestureStart.type === 'pinch') {
    const pts = Array.from(pointers.values());
    const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    if (gestureStart.dist > 10) {
      const nextZoom = gestureStart.zoom * (dist / gestureStart.dist);
      state.zoom = Math.max(0.8, Math.min(2.8, nextZoom));
    }
  }
});

function handlePointerEnd(e) {
  const wasSingleTap = pointers.size === 1 && movedDist < 12;
  pointers.delete(e.pointerId);
  if (pointers.size === 0) {
    gestureStart = null;
    if (wasSingleTap) {
      const rect = els.canvas.getBoundingClientRect();
      handleCanvasTap(e.clientX - rect.left, e.clientY - rect.top);
    }
  }
}

els.canvas.addEventListener('pointerup', handlePointerEnd);
els.canvas.addEventListener('pointercancel', handlePointerEnd);

els.canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  const factor = e.deltaY < 0 ? 1.12 : 0.89;
  state.zoom = Math.max(0.8, Math.min(2.8, state.zoom * factor));
}, { passive: false });

function handleCanvasTap(x, y) {
  // Prefer Moon & planets within 24px
  let bestBody = null;
  let bestBodyDist = 24;
  for (const b of latestScreenPlanets) {
    const d = Math.hypot(b.x - x, b.y - y);
    if (d < bestBodyDist) {
      bestBodyDist = d;
      bestBody = b;
    }
  }
  if (bestBody) {
    selectObject(bestBody.type, bestBody.id);
    return;
  }

  // Next Messier deep-sky objects within 22px
  let bestMessier = null;
  let bestMessierDist = 22;
  for (const m of latestScreenMessier) {
    const d = Math.hypot(m.x - x, m.y - y);
    if (d < bestMessierDist) {
      bestMessierDist = d;
      bestMessier = m;
    }
  }
  if (bestMessier) {
    selectObject('messier', bestMessier.id);
    return;
  }

  // Bright stars within 24px
  let bestStar = null;
  let bestStarDist = 24;
  for (const s of latestScreenStars) {
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestStarDist && s.mag <= 3.6) {
      bestStarDist = d;
      bestStar = s;
    }
  }
  if (bestStar) {
    selectObject('star', bestStar.id);
    return;
  }

  // Otherwise nearest constellation centroid within 44px
  let bestConst = null;
  let bestConstDist = 44;
  for (const c of latestScreenConsts) {
    const d = Math.hypot(c.x - x, c.y - y);
    if (d < bestConstDist) {
      bestConstDist = d;
      bestConst = c;
    }
  }
  if (bestConst) {
    selectObject('constellation', bestConst.id);
    return;
  }

  // Keep the selected target highlighted when tapping empty sky;
  // users can explicitly clear it with the "Clear" button.
  if (!els.detailSheet.hidden) {
    stopMediaRotation();
    stopDetailVideo();
    els.detailSheet.hidden = true;
  }
}

// Wire controls
els.navTabs.forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

els.btnCompass.addEventListener('click', toggleCompass);

els.btnRedMode.addEventListener('click', () => {
  state.redMode = !state.redMode;
  applyTheme();
  persist();
});

els.btnZoomIn.addEventListener('click', () => {
  state.zoom = Math.min(2.8, state.zoom * 1.2);
});

els.btnZoomOut.addEventListener('click', () => {
  state.zoom = Math.max(0.8, state.zoom / 1.2);
});

els.btnResetView.addEventListener('click', () => {
  state.compareFocus = null;
  targetHeading = 0;
  state.panX = 0;
  state.panY = 0;
  state.zoom = 1;
  syncTargetBanner();
});

els.btnTargetReopen.addEventListener('click', () => {
  if (state.compareFocus) {
    openCompare(state.compareFocus.a.type, state.compareFocus.a.id);
    return;
  }
  if (!state.selected) return;
  selectObject(state.selected.type, state.selected.id, { center: false });
});
els.btnClearTarget.addEventListener('click', clearSelection);
els.btnCloseDetail.addEventListener('click', () => {
  stopNarration();
  stopMediaRotation();
  stopDetailVideo();
  els.detailSheet.hidden = true;
});
els.btnDetailAudio.addEventListener('click', toggleNarration);
els.btnMediaPhoto.addEventListener('click', () => setMediaMode('photo'));
els.btnMediaVideo.addEventListener('click', () => setMediaMode('video'));
els.btnMediaPrev.addEventListener('click', () => {
  stepMediaGallery(-1);
  startMediaRotationIfEligible();
});
els.btnMediaNext.addEventListener('click', () => {
  stepMediaGallery(1);
  startMediaRotationIfEligible();
});
els.detailPhoto.addEventListener('error', () => {
  if (!els.detailPhoto.src.endsWith('star-fallback.svg')) {
    els.detailPhoto.src = './star-fallback.svg';
    els.detailMediaBadge.textContent = 'Generic star preview';
  }
});
els.btnDetailFound.addEventListener('click', toggleFoundSelected);
els.btnDetailClear.addEventListener('click', clearSelection);
els.btnDetailCenter.addEventListener('click', () => {
  if (!state.selected) return;
  selectObject(state.selected.type, state.selected.id, { center: true });
});

els.logFilterChips.forEach((chip) => {
  chip.addEventListener('click', () => {
    state.logFilter = chip.dataset.logFilter;
    els.logFilterChips.forEach((c) => {
      const active = c === chip;
      c.classList.toggle('is-active', active);
      c.setAttribute('aria-selected', String(active));
    });
    renderLogbook();
  });
});

els.btnLogReset.addEventListener('click', () => {
  if (!window.confirm('Clear your entire spotted logbook?')) return;
  spottedLog = {};
  saveLogbook();
  syncLogBadge();
  syncFoundButton();
  renderLogbook();
  if (state.activeTab === 'lookup') renderLookup();
});

els.searchInput.addEventListener('input', (e) => {
  state.searchQuery = e.target.value;
  renderLookup();
});

els.filterChips.forEach((chip) => {
  chip.addEventListener('click', () => {
    state.filter = chip.dataset.filter;
    els.filterChips.forEach((c) => {
      const active = c === chip;
      c.classList.toggle('is-active', active);
      c.setAttribute('aria-selected', String(active));
    });
    renderLookup();
  });
});

els.btnGps.addEventListener('click', () => {
  if (!('geolocation' in navigator)) {
    els.gpsMessage.textContent = 'Geolocation is not supported in this browser.';
    return;
  }
  els.gpsMessage.textContent = 'Requesting your location…';
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      state.lat = pos.coords.latitude;
      state.lon = pos.coords.longitude;
      state.locationName = 'My Location';
      els.gpsMessage.textContent = `Updated to ${formatCoords(state.lat, state.lon)}.`;
      persist();
      syncSettingsUI();
      updateSkyMath();
      renderLookup();
    },
    (err) => {
      els.gpsMessage.textContent = `Location denied or unavailable (${err.message}). Pick a city or enter coordinates below.`;
    },
    { enableHighAccuracy: false, timeout: 10000 }
  );
});

els.coordForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const lat = Number(els.inputLat.value);
  const lon = Number(els.inputLon.value);
  if (Number.isFinite(lat) && Number.isFinite(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
    state.lat = lat;
    state.lon = lon;
    state.locationName = 'Custom';
    els.gpsMessage.textContent = `Set to ${formatCoords(lat, lon)}.`;
    persist();
    syncSettingsUI();
    updateSkyMath();
    renderLookup();
  }
});

els.timeOffset.addEventListener('input', (e) => {
  state.timeOffsetHours = Number(e.target.value);
  syncSettingsUI();
  updateSkyMath();
  renderLookup();
});

els.inputDatetime.addEventListener('change', (e) => {
  if (!e.target.value) return;
  state.fixedTimeIso = new Date(e.target.value).toISOString();
  state.timeOffsetHours = 0;
  syncSettingsUI();
  updateSkyMath();
  renderLookup();
});

els.btnTimeNow.addEventListener('click', () => {
  state.fixedTimeIso = null;
  state.timeOffsetHours = 0;
  els.inputDatetime.value = toDatetimeLocalValue(new Date());
  syncSettingsUI();
  updateSkyMath();
  renderLookup();
});

els.toggleLines.addEventListener('change', (e) => { state.showLines = e.target.checked; persist(); });
els.toggleLabels.addEventListener('change', (e) => { state.showLabels = e.target.checked; persist(); });
els.toggleStars.addEventListener('change', (e) => { state.showStars = e.target.checked; persist(); });
els.togglePlanets.addEventListener('change', (e) => { state.showPlanets = e.target.checked; persist(); });
els.toggleMessier.addEventListener('change', (e) => { state.showMessier = e.target.checked; persist(); });
els.toggleGrid.addEventListener('change', (e) => { state.showGrid = e.target.checked; persist(); });
els.toggleRed.addEventListener('change', (e) => {
  state.redMode = e.target.checked;
  applyTheme();
  persist();
});

// Keyboard accessibility for sky dome & Escape handling
els.canvas.addEventListener('keydown', (e) => {
  const stepPan = 18;
  const maxPan = Math.min(width, height) * 0.32 * state.zoom;
  switch (e.key) {
    case 'ArrowLeft':
      targetHeading = null;
      state.heading = mod(state.heading - 10, 360);
      e.preventDefault();
      break;
    case 'ArrowRight':
      targetHeading = null;
      state.heading = mod(state.heading + 10, 360);
      e.preventDefault();
      break;
    case 'ArrowUp':
      state.panY = Math.max(-maxPan, Math.min(maxPan, state.panY + stepPan));
      e.preventDefault();
      break;
    case 'ArrowDown':
      state.panY = Math.max(-maxPan, Math.min(maxPan, state.panY - stepPan));
      e.preventDefault();
      break;
    case '+':
    case '=':
      state.zoom = Math.min(2.8, state.zoom * 1.15);
      e.preventDefault();
      break;
    case '-':
    case '_':
      state.zoom = Math.max(0.8, state.zoom / 1.15);
      e.preventDefault();
      break;
    case '0':
    case 'r':
    case 'R':
      targetHeading = 0;
      state.panX = 0;
      state.panY = 0;
      state.zoom = 1;
      e.preventDefault();
      break;
    default:
      break;
  }
});

// Side-by-Side Comparison Pop-Up
let compareType = 'constellation';
let compareA = 'orion';
let compareB = 'ursa_major';

const COMPARE_DEFAULTS = {
  constellation: ['orion', 'ursa_major'],
  star: ['cma_alp', 'ori_alp'],
  planet: ['venus', 'jupiter'],
  messier: ['m31', 'm42'],
};

function getCompareItems(type) {
  const byName = (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
  if (type === 'constellation') {
    return CONSTELLATIONS.map((c) => ({ type: 'constellation', id: c.id, name: c.name, raw: c })).sort(byName);
  }
  if (type === 'star') {
    return STARS.map((s) => ({ type: 'star', id: s.id, name: `${s.name} (${s.bayer})`, raw: s })).sort(byName);
  }
  if (type === 'planet') {
    const bodies = latestMoonPos ? [latestMoonPos, ...latestPlanets] : [...latestPlanets];
    return bodies.map((b) => ({
      type: b.id === 'moon' ? 'moon' : 'planet',
      id: b.id,
      name: b.id === 'moon' ? 'Moon' : b.name,
      raw: b,
    })).sort(byName);
  }
  return MESSIER_OBJECTS.map((m) => ({ type: 'messier', id: m.id, name: m.name, raw: m })).sort(byName);
}

function makeCompareRow(label, valA, valB, winner = null) {
  const row = document.createElement('div');
  row.className = 'cmp-row';
  const lbl = document.createElement('span');
  lbl.className = 'cmp-label';
  lbl.textContent = label;
  const cols = document.createElement('div');
  cols.className = 'cmp-cols';

  const cellA = document.createElement('div');
  cellA.className = winner === 'a' ? 'cmp-cell is-winner' : 'cmp-cell';
  cellA.textContent = valA;

  const cellB = document.createElement('div');
  cellB.className = winner === 'b' ? 'cmp-cell is-winner' : 'cmp-cell';
  cellB.textContent = valB;

  cols.append(cellA, cellB);
  row.append(lbl, cols);
  return row;
}

function populateCompareSelects() {
  const items = getCompareItems(compareType);
  const fill = (selectEl, selectedId) => {
    selectEl.replaceChildren();
    for (const item of items) {
      const opt = document.createElement('option');
      opt.value = item.id;
      opt.textContent = item.name;
      if (item.id === selectedId) opt.selected = true;
      selectEl.appendChild(opt);
    }
  };
  if (!items.some((i) => i.id === compareA)) compareA = items[0]?.id || '';
  if (!items.some((i) => i.id === compareB)) compareB = items[1]?.id || items[0]?.id || '';
  fill(els.compareSelectA, compareA);
  fill(els.compareSelectB, compareB);

  for (const chip of els.compareTypeChips) {
    const active = chip.dataset.cmpType === compareType;
    chip.classList.toggle('is-active', active);
    chip.setAttribute('aria-selected', String(active));
  }
}

function renderComparison() {
  const items = getCompareItems(compareType);
  const itemA = items.find((i) => i.id === compareA);
  const itemB = items.find((i) => i.id === compareB);
  els.compareBody.replaceChildren();
  if (!itemA || !itemB) return;

  const posA = getObjectPosition(itemA.type, itemA.id);
  const posB = getObjectPosition(itemB.type, itemB.id);
  const passA = buildPassport(itemA.type, itemA.raw);
  const passB = buildPassport(itemB.type, itemB.raw);

  const visA = posA ? (itemA.type === 'constellation' ? posA.isVisible : posA.alt > 0) : false;
  const visB = posB ? (itemB.type === 'constellation' ? posB.isVisible : posB.alt > 0) : false;
  const altA = posA ? Math.round(posA.alt) : -90;
  const altB = posB ? Math.round(posB.alt) : -90;

  els.btnCompareViewA.textContent = `View ${getObjectName(itemA.type, itemA.id) || 'A'}`;
  els.btnCompareViewB.textContent = `View ${getObjectName(itemB.type, itemB.id) || 'B'}`;

  const rows = [
    makeCompareRow(
      'Visible Right Now',
      visA ? '✓ Above horizon' : 'Below horizon',
      visB ? '✓ Above horizon' : 'Below horizon',
      visA !== visB ? (visA ? 'a' : 'b') : null
    ),
    makeCompareRow(
      'Altitude (Height)',
      posA ? `${altA}° (${armLengthRuleOfThumb(altA)})` : '—',
      posB ? `${altB}° (${armLengthRuleOfThumb(altB)})` : '—',
      altA !== altB ? (altA > altB ? 'a' : 'b') : null
    ),
    makeCompareRow(
      'Compass Direction',
      posA ? `${compassDirection(posA.az)} (${Math.round(posA.az)}°)` : '—',
      posB ? `${compassDirection(posB.az)} (${Math.round(posB.az)}°)` : '—'
    ),
  ];

  if (compareType === 'constellation') {
    rows.push(
      makeCompareRow('Brightest Star', itemA.raw.brightest, itemB.raw.brightest),
      makeCompareRow('Best Season', itemA.raw.bestSeason, itemB.raw.bestSeason),
      makeCompareRow('Hemisphere', itemA.raw.hemisphere, itemB.raw.hemisphere)
    );
  } else {
    const magA = typeof itemA.raw.mag === 'number' ? itemA.raw.mag : null;
    const magB = typeof itemB.raw.mag === 'number' ? itemB.raw.mag : null;
    if (magA !== null && magB !== null) {
      rows.push(
        makeCompareRow(
          'Brightness (Magnitude)',
          `Mag ${magA.toFixed(2)}`,
          `Mag ${magB.toFixed(2)}`,
          magA !== magB ? (magA < magB ? 'a' : 'b') : null
        )
      );
    } else if (itemA.type === 'moon' || itemB.type === 'moon') {
      rows.push(
        makeCompareRow(
          'Key Metric',
          itemA.type === 'moon' ? `${itemA.raw.illumination}% lit` : `Mag ${itemA.raw.mag.toFixed(1)}`,
          itemB.type === 'moon' ? `${itemB.raw.illumination}% lit` : `Mag ${itemB.raw.mag.toFixed(1)}`
        )
      );
    }
  }

  rows.push(
    makeCompareRow('Distance from Earth', passA.distanceLy, passB.distanceLy),
    makeCompareRow('Name Origin', passA.nameOrigin, passB.nameOrigin),
    makeCompareRow('Cataloged', passA.catalogDate, passB.catalogDate),
    makeCompareRow(
      'Your Logbook',
      isSpotted(itemA.type, itemA.id) ? '✓ Spotted' : 'Not yet',
      isSpotted(itemB.type, itemB.id) ? '✓ Spotted' : 'Not yet',
      isSpotted(itemA.type, itemA.id) !== isSpotted(itemB.type, itemB.id)
        ? (isSpotted(itemA.type, itemA.id) ? 'a' : 'b')
        : null
    )
  );

  els.compareBody.replaceChildren(...rows);
}

function openCompare(presetType = null, presetIdA = null) {
  if (presetType) {
    compareType = presetType === 'moon' ? 'planet' : presetType;
    const defaults = COMPARE_DEFAULTS[compareType] || [];
    compareA = presetIdA || defaults[0] || '';
    compareB = defaults.find((id) => id !== compareA) || defaults[1] || '';
  }
  populateCompareSelects();
  renderComparison();
  els.compareModal.hidden = false;
  els.btnCompareClose.focus();
}

function closeCompare() {
  els.compareModal.hidden = true;
}

els.btnOpenCompare.addEventListener('click', () => openCompare());
els.btnDetailCompare.addEventListener('click', () => {
  if (!state.selected) {
    openCompare();
    return;
  }
  openCompare(state.selected.type, state.selected.id);
});
els.btnCompareClose.addEventListener('click', closeCompare);
els.btnCompareDone.addEventListener('click', closeCompare);
els.compareModal.addEventListener('click', (e) => {
  if (e.target === els.compareModal) closeCompare();
});
els.compareTypeChips.forEach((chip) => {
  chip.addEventListener('click', () => {
    compareType = chip.dataset.cmpType;
    const defaults = COMPARE_DEFAULTS[compareType] || [];
    compareA = defaults[0] || '';
    compareB = defaults[1] || '';
    populateCompareSelects();
    renderComparison();
  });
});
els.compareSelectA.addEventListener('change', (e) => {
  compareA = e.target.value;
  renderComparison();
});
els.compareSelectB.addEventListener('change', (e) => {
  compareB = e.target.value;
  renderComparison();
});
els.btnCompareViewA.addEventListener('click', () => {
  const item = getCompareItems(compareType).find((i) => i.id === compareA);
  if (!item) return;
  closeCompare();
  switchTab('sky');
  selectObject(item.type, item.id, { center: true });
});
els.btnCompareViewB.addEventListener('click', () => {
  const item = getCompareItems(compareType).find((i) => i.id === compareB);
  if (!item) return;
  state.compareFocus = null;
  closeCompare();
  switchTab('sky');
  selectObject(item.type, item.id, { center: true });
});
els.btnCompareSky.addEventListener('click', () => {
  const items = getCompareItems(compareType);
  const itemA = items.find((i) => i.id === compareA);
  const itemB = items.find((i) => i.id === compareB);
  if (!itemA || !itemB) return;
  state.compareFocus = {
    a: { type: itemA.type, id: itemA.id },
    b: { type: itemB.type, id: itemB.id },
  };
  closeCompare();
  stopMediaRotation();
  stopDetailVideo();
  els.detailSheet.hidden = true;
  switchTab('sky');
  state.zoom = 1;
  state.panX = 0;
  state.panY = 0;
  syncTargetBanner();
});

function openHelp() {
  els.helpModal.hidden = false;
  els.btnHelp.setAttribute('aria-expanded', 'true');
  els.btnHelpClose.focus();
}

function closeHelp() {
  els.helpModal.hidden = true;
  els.btnHelp.setAttribute('aria-expanded', 'false');
  els.btnHelp.focus();
}

els.btnHelp.addEventListener('click', openHelp);
els.btnHelpClose.addEventListener('click', closeHelp);
els.btnHelpDone.addEventListener('click', closeHelp);
els.helpModal.addEventListener('click', (e) => {
  if (e.target === els.helpModal) closeHelp();
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!els.compareModal.hidden) {
      closeCompare();
      return;
    }
    if (!els.helpModal.hidden) {
      closeHelp();
      return;
    }
    if (!els.detailSheet.hidden) {
      stopNarration();
      stopMediaRotation();
      stopDetailVideo();
      els.detailSheet.hidden = true;
    }
  }
});

window.addEventListener('resize', resizeCanvas);

// Init
renderPresets();
applyTheme();
els.inputDatetime.value = toDatetimeLocalValue(new Date());
syncSettingsUI();
resizeCanvas();
updateSkyMath();
syncTargetBanner();
renderLookup();
scheduleHintFade();

// Update sky positions every 15 seconds for live clock
setInterval(() => {
  if (!state.fixedTimeIso) {
    updateSkyMath();
    if (state.activeTab === 'lookup') renderLookup();
  }
}, 15000);

animFrameId = requestAnimationFrame(animate);
