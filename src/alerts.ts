import { isTauri } from "./store";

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

/** A soft three-note marimba-ish chime. */
export function chime(): void {
  const context = audioContext();
  if (!context) return;

  const play = () => {
    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
    const now = context.currentTime;
    notes.forEach((freq, i) => {
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = i === notes.length - 1 ? "triangle" : "sine";
      osc.frequency.value = freq;
      const t = now + i * 0.14;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      osc.connect(gain).connect(context.destination);
      osc.start(t);
      osc.stop(t + 1);
    });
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

export async function ensureNotificationPermission(): Promise<void> {
  try {
    if (isTauri()) {
      const { isPermissionGranted, requestPermission } =
        await import("@tauri-apps/plugin-notification");
      if (!(await isPermissionGranted())) await requestPermission();
      return;
    }
    if ("Notification" in window && Notification.permission === "default") {
      await Notification.requestPermission();
    }
  } catch {
    // Permission prompts can fail (no window, denied by policy); the app stays usable.
  }
}

export async function notify(title: string, body: string): Promise<boolean> {
  if (isTauri()) {
    const { isPermissionGranted, requestPermission, sendNotification } =
      await import("@tauri-apps/plugin-notification");
    let granted = await isPermissionGranted();
    if (!granted) granted = (await requestPermission()) === "granted";
    if (granted) {
      sendNotification({ title, body });
      return true;
    }
    return false;
  }

  if (!("Notification" in window)) return false;
  let permission = Notification.permission;
  if (permission === "default") permission = await Notification.requestPermission();
  if (permission === "granted") {
    new Notification(title, { body });
    return true;
  }
  return false;
}
