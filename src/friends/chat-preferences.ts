import { preserveChatPosition } from "./history";
import { ink } from "../theme/colors";
import { effective } from "../theme/tokens";
import { defaults, type Prefs } from "../settings/preferences";

export const legacyModeKey = "steam-next.social.v3";
export const chatPrefKey = "steam-next.chat.v4";
export type Mode = "modern" | "bubble";
export type ChatScope = "global" | "private" | "group";

export const chatDefaults = {
  mode: "modern" as Mode, density: "comfortable", textSize: 14, weight: 400,
  lineHeight: 1.5, nameSize: 14, timeSize: 11, timeContrast: 70, avatarSize: 0,
  avatarShape: "circle", presence: true, ownAvatar: false, privateNames: true,
  ownName: false, rowGap: 0, groupGap: 0, grouped: true, timestamps: "always",
  highlightOwn: false, incoming: "#1b202a", outgoing: "#163047", radius: 14,
  bubbleX: 12, bubbleY: 8, bubbleWidth: 72, timePosition: "inline",
  hover: true, avatarAlign: "top", avatarGap: 12, compactHeader: false,
  background: "#0d0f14", opacity: 100, motion: true, scrollbar: "thin",
  separators: true,
};
export type ChatPrefs = typeof chatDefaults;
export type ChatField = keyof ChatPrefs;
export type ChatProfiles = {
  global: Partial<ChatPrefs>;
  private?: Partial<ChatPrefs>;
  group?: Partial<ChatPrefs>;
};
export const chatBounds: Partial<Record<ChatField, readonly [number, number, number]>> = {
  textSize: [12, 20, 1], weight: [350, 600, 50], lineHeight: [1.35, 1.8, .05],
  nameSize: [12, 18, 1], timeSize: [10, 15, 1], timeContrast: [45, 100, 5],
  avatarSize: [24, 48, 2], rowGap: [3, 16, 1], groupGap: [8, 32, 1],
  radius: [8, 22, 1], bubbleX: [8, 20, 1], bubbleY: [4, 14, 1],
  bubbleWidth: [55, 90, 1], avatarGap: [6, 20, 1], opacity: [76, 100, 2],
};
export const chatChoices: Partial<Record<ChatField, Readonly<Record<string, string>>>> = {
  mode: { modern: "Modern Chat", bubble: "Bubble Chat" },
  density: { compact: "Compacto", comfortable: "Confortável", spacious: "Espaçoso" },
  avatarShape: { circle: "Circular", rounded: "Arredondado" },
  timestamps: { always: "Sempre", hover: "Ao apontar ou focar", hidden: "Ocultos" },
  timePosition: { inline: "Ao lado quando couber", bottom: "Abaixo do conteúdo" },
  avatarAlign: { top: "No topo do grupo", center: "No centro do grupo" },
  scrollbar: { thin: "Fina", auto: "Padrão do sistema" },
};
const colors = new Set<ChatField>(["background", "incoming", "outgoing"]);

const viewDefaults: Record<string, Partial<ChatPrefs>> = {
  "Cinematic Mode": { density: "spacious" },
  "Compact Mode": { density: "compact", compactHeader: true },
  "OLED Black": { incoming: "#141414", outgoing: "#102234" },
};
const inheritedFields = ["background", "density", "compactHeader", "incoming", "outgoing"] as const;

export const chatPresets = {
  "Modern Default": {},
  "Modern Compact": { density: "compact", avatarSize: 28, compactHeader: true },
  "Bubble Premium": { mode: "bubble", privateNames: true },
  "Bubble Minimal": { mode: "bubble", density: "compact", privateNames: false, bubbleY: 6 },
  "OLED Chat": { background: "#000000", incoming: "#11141a", outgoing: "#102234", hover: false, motion: false },
} satisfies Record<string, Partial<ChatPrefs>>;

export function sanitizeChat(raw: unknown): Partial<ChatPrefs> {
  const safe: Partial<ChatPrefs> = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return safe;
  const source = raw as Record<string, unknown>;
  const target = safe as Record<string, unknown>;
  for (const key of Object.keys(chatDefaults) as ChatField[]) {
    const value = source[key];
    const bounds = chatBounds[key];
    if (typeof value === "boolean" && typeof chatDefaults[key] === "boolean") target[key] = value;
    if (typeof value === "number" && Number.isFinite(value) && bounds) {
      const [min, max, step] = bounds;
      const auto = value === 0 && chatDefaults[key] === 0;
      const bounded = Math.max(min, Math.min(max, value));
      target[key] = auto ? 0 : Number((min + Math.round((bounded - min) / step) * step).toFixed(2));
    }
    if (typeof value === "string" && (Object.hasOwn(chatChoices[key] ?? {}, value) ||
        (colors.has(key) && /^#[a-f0-9]{6}$/i.test(value)))) target[key] = value;
  }
  return safe;
}

export function decodeChat(raw: unknown, legacy?: string | null): ChatProfiles {
  const source = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
  const global = sanitizeChat(source.global);
  if (source.version !== 2) {
    // Older saves included every default. Keep customized values and let the theme supply the defaults.
    for (const field of inheritedFields)
      if (global[field] === chatDefaults[field]) delete global[field];
    global.mode ??= legacy === "bubble" ? "bubble" : "modern";
  }
  const data: ChatProfiles = { global };
  for (const scope of ["private", "group"] as const) {
    const override = sanitizeChat(source[scope]);
    if (source.version !== 2 && Object.keys(override).length === Object.keys(chatDefaults).length)
      for (const field of inheritedFields)
        if (override[field] === chatDefaults[field]) delete override[field];
    if (Object.keys(override).length) data[scope] = override;
  }
  return data;
}

function readChat(): ChatProfiles {
  let legacy: string | null = null;
  try {
    legacy = localStorage.getItem(legacyModeKey);
    return decodeChat(JSON.parse(localStorage.getItem(chatPrefKey) ?? "null"), legacy);
  } catch {
    return decodeChat(null, legacy);
  }
}

let profiles = readChat();
let appearance = defaults;

export function resolveChatProfile(data: ChatProfiles, theme: Prefs, scope: ChatScope): ChatPrefs {
  return {
    ...chatDefaults,
    background: effective(theme).bg,
    ...viewDefaults[theme.preset],
    ...data.global,
    ...(scope === "global" ? undefined : data[scope]),
  };
}

export function chatProfile(scope: ChatScope = "global"): ChatPrefs {
  return resolveChatProfile(profiles, appearance, scope);
}

export function hasOverride(scope: ChatScope) {
  return scope !== "global" && Boolean(profiles[scope]);
}

export function updateChat(scope: ChatScope, patch: Partial<ChatPrefs> | null, replace = false) {
  if (scope === "global") profiles.global = { ...(replace ? undefined : profiles.global), ...sanitizeChat(patch) };
  else if (!patch) delete profiles[scope];
  else profiles[scope] = { ...(replace ? null : profiles[scope]), ...sanitizeChat(patch) };
  try { localStorage.setItem(chatPrefKey, JSON.stringify({ version: 2, ...profiles })); } catch { /* Session preferences still apply. */ }
  applyChatProfiles();
}

export function refreshChatProfiles() {
  profiles = readChat();
  applyChatProfiles();
}

const flags = {
  "sns-mode": "mode", "sns-density": "density", "sns-shape": "avatarShape",
  "sns-presence": "presence", "sns-own-avatar": "ownAvatar", "sns-private-names": "privateNames",
  "sns-own-name": "ownName", "sns-grouped": "grouped", "sns-times": "timestamps",
  "sns-own-highlight": "highlightOwn", "sns-time-position": "timePosition", "sns-hover": "hover",
  "sns-avatar-align": "avatarAlign", "sns-compact-head": "compactHeader", "sns-motion": "motion",
  "sns-scrollbar": "scrollbar", "sns-separators": "separators",
} as const;
const dimensions = {
  "text-size": "textSize", "name-size": "nameSize", "time-size": "timeSize",
  "avatar-size": "avatarSize", "row-gap": "rowGap", "group-gap": "groupGap",
  "bubble-radius": "radius", "bubble-x": "bubbleX", "bubble-y": "bubbleY", "avatar-gap": "avatarGap",
} as const;
const paint = {
  weight: "weight", leading: "lineHeight", bg: "background", incoming: "incoming", outgoing: "outgoing",
  "time-contrast": "timeContrast", opacity: "opacity", "bubble-width": "bubbleWidth",
} as const;

export function styleChat(element: HTMLElement, scope?: ChatScope) {
  const p = scope && chatProfile(scope);
  for (const [flag, field] of Object.entries(flags)) {
    if (p) element.setAttribute("data-" + flag, String(p[field]));
    else element.removeAttribute("data-" + flag);
  }
  for (const [token, field] of Object.entries(dimensions)) {
    const value = p && p[field];
    if (p) element.style.setProperty("--sns-" + token, value ? value + "px" : "initial");
    else element.style.removeProperty("--sns-" + token);
  }
  for (const [token, field] of Object.entries(paint)) {
    const value = p && p[field];
    if (value !== undefined) element.style.setProperty("--sns-" + token, String(value) +
      (["time-contrast", "opacity", "bubble-width"].includes(token) ? "%" : ""));
    else element.style.removeProperty("--sns-" + token);
  }
  for (const color of ["background", "incoming", "outgoing"] as const) {
    const token = "--sns-" + color + "-text";
    if (p) element.style.setProperty(token, ink(p[color]) === "#000000" ? "#10141d" : "#f1f4f8");
    else element.style.removeProperty(token);
  }
}

export function applyChatProfiles(theme = appearance) {
  appearance = theme;
  const html = document.documentElement;
  if (html.dataset.sns !== "social") return;
  preserveChatPosition(() => {
    styleChat(html, "global");
    for (const root of document.querySelectorAll<HTMLElement>(".chatWindow[data-sns-chat]"))
      styleChat(root, root.dataset.snsChat === "group" ? "group" : "private");
  });
}
