import { Menu, MenuItem, PredefinedMenuItem } from "@tauri-apps/api/menu";
import { Image } from "@tauri-apps/api/image";
import { TrayIcon } from "@tauri-apps/api/tray";
import type { TimerStatus } from "./timer";

export interface TrayHandlers {
  toggle: () => void;
  reset: () => void;
  show: () => Promise<void>;
  mini: () => Promise<void>;
  quit: () => Promise<void>;
}

export interface TrayState {
  status: TimerStatus;
  time: string;
  phase: string;
}

let tray: TrayIcon | null = null;
let toggleItem: MenuItem | null = null;
let lastTooltip = "";
let lastLabel = "";

function tooltipFor(state: TrayState): string {
  const paused = state.status === "paused" ? " · paused" : "";
  return `Kelo · ${state.time} · ${state.phase}${paused}`;
}

function toggleLabel(status: TimerStatus): string {
  return status === "running" ? "Pause" : status === "paused" ? "Resume" : "Start";
}

export async function initTray(handlers: TrayHandlers): Promise<void> {
  try {
    const response = await fetch("/tray.png");
    if (!response.ok) throw new Error(`tray icon: HTTP ${response.status}`);
    const icon = await Image.fromBytes(new Uint8Array(await response.arrayBuffer()));

    toggleItem = await MenuItem.new({
      id: "toggle",
      text: "Start",
      action: () => handlers.toggle(),
    });
    const resetItem = await MenuItem.new({
      id: "reset",
      text: "Reset timer",
      action: () => handlers.reset(),
    });
    const separator = await PredefinedMenuItem.new({ item: "Separator" });
    const miniItem = await MenuItem.new({
      id: "mini",
      text: "Mini timer",
      action: () => void handlers.mini(),
    });
    const showItem = await MenuItem.new({
      id: "show",
      text: "Show Kelo",
      action: () => void handlers.show(),
    });
    const quitItem = await MenuItem.new({
      id: "quit",
      text: "Quit Kelo",
      action: () => void handlers.quit(),
    });
    const menu = await Menu.new({
      items: [toggleItem, resetItem, separator, miniItem, showItem, quitItem],
    });

    tray = await TrayIcon.new({
      id: "kelo",
      icon,
      tooltip: "Kelo",
      menu,
      showMenuOnLeftClick: false,
      action: (event) => {
        if (event.type === "Click" && event.button === "Left" && event.buttonState === "Up") {
          void handlers.show();
        }
      },
    });
  } catch (err) {
    console.error("Could not create the tray icon:", err);
  }
}

/** Mirror the timer into the tray, at most once per visible change. */
export function updateTray(state: TrayState): void {
  if (!tray) return;

  const tooltip = tooltipFor(state);
  if (tooltip !== lastTooltip) {
    lastTooltip = tooltip;
    void tray.setTooltip(tooltip).catch((err) => console.error("Could not set tooltip:", err));
  }

  const label = toggleLabel(state.status);
  if (toggleItem && label !== lastLabel) {
    lastLabel = label;
    void toggleItem.setText(label).catch((err) => console.error("Could not update menu:", err));
  }
}
