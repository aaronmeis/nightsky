// Generative Web Audio API spatial ambient soundtrack synthesizer.
// Zero external MP3 files, zero API keys, works completely offline on mobile & desktop.

const TRACKS = [
  {
    id: 'deep_nebula',
    name: 'Deep Nebula',
    freqs: [73.42, 110.0, 146.83, 174.61], // D minor / suspended warm drone
    wave: 'sine',
    filterHz: 420,
    chimeScale: [293.66, 349.23, 440.0, 523.25, 659.25],
    chimeEveryMs: 2600,
    panRate: 0.11,
  },
  {
    id: 'starlight_glass',
    name: 'Starlight Glass',
    freqs: [130.81, 196.0, 246.94, 329.63], // Cmaj7 airy shimmer
    wave: 'triangle',
    filterHz: 680,
    chimeScale: [523.25, 587.33, 659.25, 783.99, 987.77],
    chimeEveryMs: 1900,
    panRate: 0.18,
  },
  {
    id: 'solar_wind',
    name: 'Solar Wind',
    freqs: [82.41, 123.47, 164.81, 246.94], // E5 open cosmic expanse
    wave: 'sine',
    filterHz: 520,
    chimeScale: [329.63, 392.0, 493.88, 587.33, 659.25],
    chimeEveryMs: 2900,
    panRate: 0.14,
  },
  {
    id: 'lunar_tide',
    name: 'Lunar Tide',
    freqs: [98.0, 146.83, 196.0, 233.08], // G minor floating swell
    wave: 'triangle',
    filterHz: 460,
    chimeScale: [392.0, 466.16, 587.33, 698.46, 783.99],
    chimeEveryMs: 2300,
    panRate: 0.09,
  },
  {
    id: 'pulsar_drift',
    name: 'Pulsar Drift',
    freqs: [110.0, 164.81, 220.0, 261.63], // A minor wide pad
    wave: 'sine',
    filterHz: 580,
    chimeScale: [440.0, 523.25, 659.25, 783.99, 880.0],
    chimeEveryMs: 1650,
    panRate: 0.22,
  },
];

let audioCtx = null;
let masterGain = null;
let activeNodes = [];
let chimeTimer = null;
const objectTrackMap = new Map();

function pickTrackForObject(key) {
  const savedId = objectTrackMap.get(key);
  if (savedId) {
    const found = TRACKS.find((t) => t.id === savedId);
    if (found) return found;
  }
  const chosen = TRACKS[Math.floor(Math.random() * TRACKS.length)];
  objectTrackMap.set(key, chosen.id);
  return chosen;
}

export function stopSpatialTrack() {
  if (chimeTimer) {
    clearInterval(chimeTimer);
    chimeTimer = null;
  }
  if (!audioCtx || !masterGain) {
    activeNodes = [];
    return;
  }
  const ctx = audioCtx;
  const g = masterGain;
  const nodesToStop = activeNodes.slice();
  activeNodes = [];
  masterGain = null;

  try {
    const now = ctx.currentTime;
    g.gain.cancelScheduledValues(now);
    g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
    setTimeout(() => {
      for (const n of nodesToStop) {
        try {
          if (typeof n.stop === 'function') n.stop();
          n.disconnect();
        } catch {
          // Ignore already stopped nodes
        }
      }
      try {
        g.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    }, 750);
  } catch {
    // Ignore fade-out errors
  }
}

export function startSpatialTrack(key) {
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;

  stopSpatialTrack();
  const track = pickTrackForObject(key);

  try {
    if (!audioCtx || audioCtx.state === 'closed') {
      audioCtx = new AudioCtor();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }

    const ctx = audioCtx;
    const now = ctx.currentTime;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    // Keep bed gentle underneath voice narration
    gain.gain.exponentialRampToValueAtTime(0.095, now + 0.85);
    gain.connect(ctx.destination);
    masterGain = gain;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(track.filterHz, now);
    filter.Q.setValueAtTime(1.2, now);
    filter.connect(gain);

    // Subtle slow stereo movement across headphones / phone speakers
    const hasPanner = typeof ctx.createStereoPanner === 'function';
    const panner = hasPanner ? ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.setValueAtTime(0, now);
      panner.connect(filter);
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(track.panRate, now);
      lfoGain.gain.setValueAtTime(0.55, now);
      lfo.connect(lfoGain);
      lfoGain.connect(panner.pan);
      lfo.start(now);
      activeNodes.push(lfo, lfoGain, panner);
    }

    const bus = panner || filter;

    // Warm layered pad oscillators
    track.freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = track.wave;
      osc.frequency.setValueAtTime(f, now);
      // Slight detune for lush cosmic width
      osc.detune.setValueAtTime((idx % 2 === 0 ? -1 : 1) * (3 + idx * 1.4), now);
      og.gain.setValueAtTime(0.24 / track.freqs.length, now);
      osc.connect(og);
      og.connect(bus);
      osc.start(now);
      activeNodes.push(osc, og);
    });

    // Gentle twinkling bell chimes orbiting stereo field
    chimeTimer = setInterval(() => {
      if (!audioCtx || audioCtx.state !== 'running' || !masterGain) return;
      try {
        const t = ctx.currentTime;
        const note = track.chimeScale[Math.floor(Math.random() * track.chimeScale.length)];
        const bell = ctx.createOscillator();
        const bg = ctx.createGain();
        bell.type = 'sine';
        bell.frequency.setValueAtTime(note, t);
        bg.gain.setValueAtTime(0.0001, t);
        bg.gain.exponentialRampToValueAtTime(0.08, t + 0.08);
        bg.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);

        if (hasPanner) {
          const bp = ctx.createStereoPanner();
          bp.pan.setValueAtTime(Math.random() * 1.4 - 0.7, t);
          bell.connect(bg);
          bg.connect(bp);
          bp.connect(filter);
        } else {
          bell.connect(bg);
          bg.connect(filter);
        }

        bell.start(t);
        bell.stop(t + 1.9);
      } catch {
        // Ignore chime errors
      }
    }, track.chimeEveryMs);

    return track.name;
  } catch {
    return null;
  }
}
