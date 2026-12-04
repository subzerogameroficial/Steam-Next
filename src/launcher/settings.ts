import { getPrefs } from "../settings/preferences";

export const launcherKey = "steam-next.launcher.v1";
export const launcherDefaults = {
  header: true,
  footer: true,
  compactHeader: false,
  compactFooter: false,
  labels: true,
  console: true,
  headerHeight: 68,
  footerHeight: 64,
  opacity: 96,
  blur: 12,
  motion: true,
  downloads: true,
  online: true,
  unread: true,
};
export type LauncherPrefs = typeof launcherDefaults;
type Field = keyof LauncherPrefs;
export const ranges: Partial<Record<Field, [number, number]>> = {
  headerHeight: [64, 72],
  footerHeight: [52, 76],
  opacity: [68, 100],
  blur: [0, 24],
};
export function validateLauncher(value: unknown): LauncherPrefs {
  const p = { ...launcherDefaults };
  if (!value || typeof value !== "object") return p;
  for (const key of Object.keys(p) as Field[]) {
    const v = (value as Record<string, unknown>)[key];
    if (typeof v === "boolean" && typeof p[key] === "boolean") Object.assign(p, { [key]: v });
    const range = ranges[key];
    if (range && typeof v === "number" && Number.isFinite(v))
      Object.assign(p, { [key]: Math.min(range[1], Math.max(range[0], Math.round(v))) });
  }
  return p;
}
function read() {
  try {
    const raw = localStorage.getItem(launcherKey);
    return raw
      ? validateLauncher(JSON.parse(raw))
      : { ...launcherDefaults, compactHeader: getPrefs().compactHeader };
  } catch {
    return { ...launcherDefaults };
  }
}
let prefs = read();
const listeners = new Set<() => void>();
export const launcherPrefs = () => prefs;
export function subscribeLauncher(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
function publish(p: LauncherPrefs) {
  prefs = p;
  listeners.forEach((fn) => fn());
}
export function saveLauncher(p: Partial<LauncherPrefs>) {
  const next = validateLauncher({ ...prefs, ...p });
  try {
    localStorage.setItem(launcherKey, JSON.stringify(next));
  } catch {
    /* Manter as opções nesta sessão. */
  }
  publish(next);
}
export function launcherStorage(e: StorageEvent) {
  if (e.key === launcherKey || e.key === null) publish(read());
}
