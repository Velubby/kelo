import { isTauri } from "./store";
import type { AmbientMode, ChimeSound } from "./types";

let ctx: AudioContext | null = null;

function audioContext(): AudioContext | null {
  try {
    if (!ctx) ctx = new AudioContext();
    return ctx;
  } catch {
    // A webview without an audio device still runs the timer; sound is optional.
    return null;
  }
}

/** Warm up audio on a user gesture so the first chime is not delayed. */
export function primeAudio(): void {
  const context = audioContext();
  if (context?.state === "suspended") void context.resume().catch(() => {});
}

/* ── chimes ───────────────────────────────────────────── */

export interface ChimeNote {
  freq: number;
  offset: number;
  duration: number;
  gain: number;
  type: OscillatorType;
  partials?: readonly { multiple: number; gain: number }[];
}

export const CHIME_PATTERNS: Record<ChimeSound, readonly ChimeNote[]> = {
  marimba: [
    { freq: 523.25, offset: 0, duration: 0.9, gain: 0.9, type: "sine" },
    { freq: 659.25, offset: 0.14, duration: 0.9, gain: 0.8, type: "sine" },
    { freq: 783.99, offset: 0.28, duration: 1.0, gain: 1, type: "triangle" },
  ],
  bell: [
    {
      freq: 659.25,
      offset: 0,
      duration: 1.7,
      gain: 0.85,
      type: "sine",
      partials: [
        { multiple: 2.01, gain: 0.35 },
        { multiple: 2.74, gain: 0.16 },
      ],
    },
    {
      freq: 880,
      offset: 0.2,
      duration: 1.9,
      gain: 0.8,
      type: "sine",
      partials: [
        { multiple: 2.02, gain: 0.32 },
        { multiple: 2.71, gain: 0.14 },
      ],
    },
  ],
  soft: [
    { freq: 440, offset: 0, duration: 1.25, gain: 0.55, type: "sine" },
    { freq: 659.25, offset: 0.24, duration: 1.4, gain: 0.5, type: "sine" },
  ],
  bright: [
    { freq: 1046.5, offset: 0, duration: 0.55, gain: 0.62, type: "triangle" },
    { freq: 1318.51, offset: 0.09, duration: 0.55, gain: 0.58, type: "triangle" },
    { freq: 1567.98, offset: 0.18, duration: 0.7, gain: 0.66, type: "triangle" },
  ],
};

function clampPercent(value: number): number {
  return Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0));
}

function playOscillator(
  context: AudioContext,
  destination: AudioNode,
  note: ChimeNote,
  volume: number,
  startAt: number,
): void {
  const gain = context.createGain();
  const peak = Math.max(0.0001, volume * note.gain);
  const t = startAt + note.offset;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(peak, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + note.duration);
  gain.connect(destination);

  const osc = context.createOscillator();
  osc.type = note.type;
  osc.frequency.value = note.freq;
  osc.connect(gain);
  osc.start(t);
  osc.stop(t + note.duration + 0.05);

  for (const partial of note.partials ?? []) {
    const partialGain = context.createGain();
    partialGain.gain.setValueAtTime(peak * partial.gain, t);
    partialGain.gain.exponentialRampToValueAtTime(0.0001, t + note.duration * 0.7);
    partialGain.connect(destination);

    const partialOsc = context.createOscillator();
    partialOsc.type = "sine";
    partialOsc.frequency.value = note.freq * partial.multiple;
    partialOsc.connect(partialGain);
    partialOsc.start(t);
    partialOsc.stop(t + note.duration * 0.7 + 0.05);
  }
}

/** Play the selected phase-end chime. Volume is a 0–100 percentage. */
export function chime(sound: ChimeSound = "marimba", volumePercent = 80): void {
  const volume = clampPercent(volumePercent) / 100;
  if (volume <= 0) return;

  const context = audioContext();
  if (!context) return;

  const play = () => {
    const master = context.createGain();
    master.gain.setValueAtTime(volume * 0.16, context.currentTime);
    master.connect(context.destination);
    for (const note of CHIME_PATTERNS[sound] ?? CHIME_PATTERNS.marimba) {
      playOscillator(context, master, note, 1, context.currentTime);
    }
  };

  // A context created while the webview was hidden can start suspended; wait for
  // resume() before scheduling notes, otherwise the chime is silently dropped.
  if (context.state === "suspended") {
    void context
      .resume()
      .then(play)
      .catch(() => {});
  } else {
    play();
  }
}

/* ── ambient loops (all generated locally; no audio assets) ── */

export interface AmbientRequest {
  mode: AmbientMode;
  volume: number; // 0–100
  audible: boolean;
}

interface AmbientState {
  key: string;
  master: GainNode;
  sources: AudioScheduledSourceNode[];
  crackleTimer?: number;
}

let ambientState: AmbientState | null = null;
let desiredAmbientKey = "";
let ambientGeneration = 0;

function noiseBuffer(context: AudioContext, brown = false): AudioBuffer {
  const length = context.sampleRate * 2;
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    if (brown) {
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    } else {
      data[i] = white;
    }
  }
  return buffer;
}

function loopSource(
  context: AudioContext,
  buffer: AudioBuffer,
  state: AmbientState,
): AudioBufferSourceNode {
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  state.sources.push(source);
  return source;
}

function chain(
  context: AudioContext,
  input: AudioNode,
  nodes: AudioNode[],
  master: GainNode,
): void {
  let node: AudioNode = input;
  for (const next of nodes) {
    node.connect(next);
    node = next;
  }
  node.connect(master);
  void context;
}

function lfo(
  context: AudioContext,
  state: AmbientState,
  frequency: number,
  depth: number,
  target: AudioParam,
): void {
  const osc = context.createOscillator();
  osc.type = "sine";
  osc.frequency.value = frequency;
  const gain = context.createGain();
  gain.gain.value = depth;
  osc.connect(gain);
  gain.connect(target);
  osc.start();
  state.sources.push(osc);
}

function stopAmbientNodes(fadeSeconds = 0.25): void {
  ambientGeneration += 1;
  const state = ambientState;
  ambientState = null;
  if (!state) return;

  if (state.crackleTimer !== undefined) window.clearInterval(state.crackleTimer);
  const context = ctx;
  try {
    if (context) {
      const now = context.currentTime;
      state.master.gain.cancelScheduledValues(now);
      state.master.gain.setValueAtTime(state.master.gain.value, now);
      state.master.gain.linearRampToValueAtTime(0.0001, now + fadeSeconds);
    }
  } catch {
    // The context may already be closing; disconnect below is still attempted.
  }

  window.setTimeout(
    () => {
      for (const source of state.sources) {
        try {
          source.stop();
        } catch {
          // Already stopped.
        }
        try {
          source.disconnect();
        } catch {
          // Already disconnected.
        }
      }
      try {
        state.master.disconnect();
      } catch {
        // Already disconnected.
      }
    },
    Math.round(fadeSeconds * 1000) + 30,
  );
}

function startAmbient(context: AudioContext, mode: AmbientMode, volumePercent: number): void {
  const volume = clampPercent(volumePercent) / 100;
  if (volume <= 0 || mode === "off") return;

  const master = context.createGain();
  master.gain.setValueAtTime(0.0001, context.currentTime);
  master.gain.linearRampToValueAtTime(volume * 0.42, context.currentTime + 0.6);
  master.connect(context.destination);

  const key = `${mode}:${Math.round(volumePercent)}`;
  const state: AmbientState = { key, master, sources: [] };
  ambientState = state;

  const white = noiseBuffer(context, false);
  const brown = noiseBuffer(context, true);

  if (mode === "rain") {
    const mainGain = context.createGain();
    mainGain.gain.value = 0.75;
    const lowPass = context.createBiquadFilter();
    lowPass.type = "lowpass";
    lowPass.frequency.value = 950;
    const source = loopSource(context, white, state);
    chain(context, source, [lowPass, mainGain], master);
    source.start();
    lfo(context, state, 0.13, 0.08, mainGain.gain);

    const patterGain = context.createGain();
    patterGain.gain.value = 0.16;
    const bandPass = context.createBiquadFilter();
    bandPass.type = "bandpass";
    bandPass.frequency.value = 2800;
    bandPass.Q.value = 0.8;
    const patter = loopSource(context, white, state);
    patter.playbackRate.value = 1.31;
    chain(context, patter, [bandPass, patterGain], master);
    patter.start();
  } else if (mode === "ocean") {
    const gain = context.createGain();
    gain.gain.value = 0.72;
    const lowPass = context.createBiquadFilter();
    lowPass.type = "lowpass";
    lowPass.frequency.value = 520;
    const source = loopSource(context, white, state);
    chain(context, source, [lowPass, gain], master);
    source.start();
    lfo(context, state, 0.07, 190, lowPass.frequency);
    lfo(context, state, 0.045, 0.18, gain.gain);
  } else if (mode === "wind") {
    const gain = context.createGain();
    gain.gain.value = 0.62;
    const bandPass = context.createBiquadFilter();
    bandPass.type = "bandpass";
    bandPass.frequency.value = 480;
    bandPass.Q.value = 0.65;
    const source = loopSource(context, white, state);
    chain(context, source, [bandPass, gain], master);
    source.start();
    lfo(context, state, 0.05, 240, bandPass.frequency);
    lfo(context, state, 0.11, 0.14, gain.gain);
  } else if (mode === "fireplace") {
    const gain = context.createGain();
    gain.gain.value = 0.9;
    const lowPass = context.createBiquadFilter();
    lowPass.type = "lowpass";
    lowPass.frequency.value = 430;
    const source = loopSource(context, brown, state);
    chain(context, source, [lowPass, gain], master);
    source.start();

    const hissGain = context.createGain();
    hissGain.gain.value = 0.045;
    const highPass = context.createBiquadFilter();
    highPass.type = "highpass";
    highPass.frequency.value = 2200;
    const hiss = loopSource(context, white, state);
    chain(context, hiss, [highPass, hissGain], master);
    hiss.start();

    state.crackleTimer = window.setInterval(() => {
      if (ambientState !== state || context.state !== "running" || Math.random() > 0.55) return;
      const burst = context.createBufferSource();
      burst.buffer = white;
      const filter = context.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 1200 + Math.random() * 2400;
      filter.Q.value = 1.2;
      const burstGain = context.createGain();
      const now = context.currentTime;
      const peak = 0.04 + Math.random() * 0.16;
      const duration = 0.015 + Math.random() * 0.04;
      burstGain.gain.setValueAtTime(peak, now);
      burstGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      burst.connect(filter);
      filter.connect(burstGain);
      burstGain.connect(master);
      burst.start(now, Math.random() * 1.5, duration + 0.02);
    }, 110);
  } else {
    const gain = context.createGain();
    gain.gain.value = 0.85;
    const lowPass = context.createBiquadFilter();
    lowPass.type = "lowpass";
    lowPass.frequency.value = 720;
    const source = loopSource(context, brown, state);
    chain(context, source, [lowPass, gain], master);
    source.start();
  }
}

/**
 * Keep the generated ambient loop in sync with the requested mode/volume.
 * Safe to call on every timer tick: unchanged requests are a no-op.
 */
export function syncAmbient(request: AmbientRequest): void {
  const volume = clampPercent(request.volume);
  const key =
    request.audible && request.mode !== "off" && volume > 0
      ? `${request.mode}:${Math.round(volume)}`
      : "";

  if (key === desiredAmbientKey && (key === "" || ambientState?.key === key)) return;

  const previousKey = desiredAmbientKey;
  desiredAmbientKey = key;
  if (!key) {
    stopAmbientNodes();
    return;
  }

  const context = audioContext();
  if (!context) return;

  if (ambientState && previousKey !== key) stopAmbientNodes(0.12);
  const generation = ambientGeneration;
  void context
    .resume()
    .then(() => {
      if (
        desiredAmbientKey === key &&
        generation === ambientGeneration &&
        ambientState?.key !== key
      ) {
        startAmbient(context, request.mode, volume);
      }
    })
    .catch(() => {});
}

export function stopAmbient(): void {
  desiredAmbientKey = "";
  stopAmbientNodes();
}

/* ── notifications ────────────────────────────────────── */

export type NotificationState = "granted" | "not-granted" | "unsupported";

export async function notificationState(): Promise<NotificationState> {
  try {
    if (isTauri()) {
      const { isPermissionGranted } = await import("@tauri-apps/plugin-notification");
      return (await isPermissionGranted()) ? "granted" : "not-granted";
    }
    if (!("Notification" in window)) return "unsupported";
    return Notification.permission === "granted" ? "granted" : "not-granted";
  } catch {
    return "not-granted";
  }
}

/** Map the plugin result to a friendly label for the settings sheet. */
export function notificationStateLabel(state: NotificationState): string {
  if (state === "granted") return "Granted";
  if (state === "unsupported") return "Unsupported here";
  return "Off or blocked";
}

export async function ensureNotificationPermission(): Promise<boolean> {
  try {
    if (isTauri()) {
      const { isPermissionGranted, requestPermission } =
        await import("@tauri-apps/plugin-notification");
      if (await isPermissionGranted()) return true;
      return (await requestPermission()) === "granted";
    }
    if (!("Notification" in window)) return false;
    if (Notification.permission === "granted") return true;
    if (Notification.permission === "default") {
      return (await Notification.requestPermission()) === "granted";
    }
    return false;
  } catch {
    // Permission prompts can fail (no window, denied by policy); the app stays usable.
    return false;
  }
}

export async function notify(title: string, body: string): Promise<boolean> {
  const granted = await ensureNotificationPermission();
  if (!granted) return false;

  try {
    if (isTauri()) {
      const { sendNotification } = await import("@tauri-apps/plugin-notification");
      sendNotification({ title, body });
      return true;
    }
    new Notification(title, { body });
    return true;
  } catch {
    return false;
  }
}
