import { isTauri } from "./store";

let ctx: AudioContext | null = null;

/** Must be called from a user gesture before any sound can play. */
export function primeAudio(): void {
  if (!ctx) ctx = new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
}

/** A soft three-note marimba-ish chime. */
export function chime(): void {
  if (!ctx) return;
  const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
  const now = ctx.currentTime;
  notes.forEach((freq, i) => {
    const osc = ctx!.createOscillator();
    const gain = ctx!.createGain();
    osc.type = i === notes.length - 1 ? "triangle" : "sine";
    osc.frequency.value = freq;
    const t = now + i * 0.14;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.16, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    osc.connect(gain).connect(ctx!.destination);
    osc.start(t);
    osc.stop(t + 1);
  });
}

export async function ensureNotificationPermission(): Promise<void> {
  try {
    if (isTauri()) {
      const { isPermissionGranted, requestPermission } = await import(
        "@tauri-apps/plugin-notification"
      );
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

export async function notify(title: string, body: string): Promise<boolean> {  if (isTauri()) {
    const { isPermissionGranted, requestPermission, sendNotification } = await import(
      "@tauri-apps/plugin-notification"
    );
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
