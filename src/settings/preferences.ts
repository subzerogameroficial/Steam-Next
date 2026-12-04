export const key = "steam-next.library.settings.v1";
export const presets = ["Modern Library", "Cinematic Mode", "Compact Mode", "OLED Black"] as const;
export const defaults = {
  enabled: true,
  preset: "Modern Library",
  accent: "#66a8ff",
  background: "#0d0f14",
  glass: 76,
  blur: 12,
  radius: 18,
  shadow: 28,
  font: "Sistema",
  textSize: 15,
  dynamic: true,
  cover: 146,
  gap: 15,
  banner: true,
  height: 355,
  recent: true,
  collections: true,
  stats: true,
  density: "Normal",
  order: "Recentes primeiro",
  heroSource: "Último jogo",
  heroId: 0,
  rail: "Expandido",
  railWidth: 190,
  autoHide: false,
  compactHeader: false,
  icons: true,
  animations: true,
  speed: 180,
  strength: 3,
  hover: true,
  transitions: true,
  performance: false,
  noBlur: false,
  noShadow: false,
  noDynamic: false,
  reduce: false,
  limit: false,
};
export type Prefs = typeof defaults;
export type Field = keyof Prefs;
export const choices: Partial<Record<Field, readonly string[]>> = {
  preset: presets,
  font: ["Sistema", "Segoe UI", "Arial", "Verdana"],
  density: ["Confortável", "Normal", "Densa"],
  order: ["Recentes primeiro", "Grade primeiro"],
  heroSource: ["Último jogo", "Favoritos", "Seleção manual"],
  rail: ["Expandido", "Compacto"],
};
export const bounds: Partial<Record<Field, readonly [number, number]>> = {
  glass: [0, 100],
  blur: [0, 28],
  radius: [0, 32],
  shadow: [0, 75],
  textSize: [12, 20],
  cover: [92, 235],
  gap: [6, 30],
  height: [220, 650],
  heroId: [0, 4294967295],
  railWidth: [152, 300],
  speed: [60, 400],
  strength: [0, 9],
};
export function sanitize(raw: unknown): Prefs {
  const result = { ...defaults };
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return result;
  const src = raw as Record<string, unknown>,
    target = result as Record<string, unknown>;
  for (const k of Object.keys(defaults) as Field[]) {
    const v = src[k];
    if (typeof v !== typeof defaults[k]) continue;
    if (typeof v === "boolean") target[k] = v;
    if (typeof v === "number" && Number.isFinite(v) && bounds[k]) {
      const [min, max] = bounds[k]!;
      target[k] = Math.round(Math.min(max, Math.max(min, v)));
    }
    if (
      typeof v === "string" &&
      (choices[k]?.includes(v) || ((k === "accent" || k === "background") && /^#[a-f0-9]{6}$/i.test(v)))
    )
      target[k] = v;
  }
  return result;
}
export function readPrefs(): Prefs {
  try {
    return sanitize(JSON.parse(localStorage.getItem(key) ?? "{}"));
  } catch {
    return { ...defaults };
  }
}
export function encode(p: Prefs) {
  return JSON.stringify({ project: "Steam Next", version: 1, settings: p }, null, 2);
}
export function decode(s: string): Prefs {
  const input = JSON.parse(s);
  if (
    input?.project !== "Steam Next" ||
    input.version !== 1 ||
    !input.settings ||
    typeof input.settings !== "object" ||
    Array.isArray(input.settings)
  )
    throw Error("Escolha um arquivo de configurações Steam Next v1.");
  return sanitize(input.settings);
}
let value = readPrefs();
const listeners = new Set<() => void>();
export const getPrefs = () => value;
export const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
};
function publish(p: Prefs) {
  value = p;
  listeners.forEach((fn) => fn());
}
export function save(p: Partial<Prefs>, replace = false) {
  const next = sanitize(replace ? p : { ...value, ...p });
  try {
    localStorage.setItem(key, JSON.stringify(next));
  } catch {
    console.warn("[Steam Next] Armazenamento local indisponível. Preferências válidas nesta sessão.");
  }
  publish(next);
}
export function onStorage(e: StorageEvent) {
  if (e.key === key || e.key === null) publish(readPrefs());
}
