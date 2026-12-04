import { type Prefs } from "../settings/preferences";
import { ink } from "./colors";
export function effective(p: Prefs) {
  const compact = p.preset === "Compact Mode",
    cinema = p.preset === "Cinematic Mode",
    oled = p.preset === "OLED Black";
  return {
    cover: Math.round(
      p.cover *
        (compact ? 0.76 : cinema ? 1.18 : 1) *
        (p.density === "Densa" ? 0.83 : p.density === "Confortável" ? 1.12 : 1),
    ),
    gap: Math.max(5, Math.round(p.gap * (compact ? 0.66 : 1))),
    height: Math.round(p.height * (cinema ? 1.35 : compact ? 0.68 : 1)),
    bg: oled ? "#000000" : p.background,
    motion: p.animations && !p.reduce && !p.performance,
    dynamic: p.dynamic && !p.noDynamic && !p.performance && !p.limit,
    compact,
  };
}
export function applyTokens(root: HTMLElement, p: Prefs) {
  const e = effective(p),
    oled = p.preset === "OLED Black";
  const lightSurface = ink(e.bg) === "#000000";
  const standard = p.background.toLowerCase() === "#0d0f14";
  const tokens: Record<string, string> = {
    bg: e.bg,
    surface: oled
      ? "#000000"
      : standard
        ? "#151820"
        : "color-mix(in srgb, " + p.background + " 91%, " + (lightSurface ? "#10141d" : "#697890") + ")",
    raised: oled
      ? "#101010"
      : standard
        ? "#1c202a"
        : "color-mix(in srgb, " + p.background + " 81%, " + (lightSurface ? "#10141d" : "#697890") + ")",
    text: lightSurface ? "#10141d" : "#f5f7fa",
    muted: lightSurface ? "#303947" : "#a4abb8",
    secondary: lightSurface ? "#3f4957" : "#929aa8",
    accent: p.accent,
    ink: ink(p.accent),
    glass: p.glass + "%",
    blur: (p.performance || p.noBlur || oled ? 0 : p.blur) + "px",
    radius: p.radius + "px",
    shadow: (p.performance || p.noShadow || oled ? 0 : p.shadow / 100).toString(),
    font:
      p.font === "Sistema" ? '"Segoe UI Variable", "Segoe UI", sans-serif' : '"' + p.font + '", sans-serif',
    size: p.textSize + "px",
    cover: e.cover + "px",
    gap: e.gap + "px",
    height: e.height + "px",
    rail: p.railWidth + "px",
    duration: (e.motion ? p.speed : 0) + "ms",
    lift: (p.hover && e.motion ? p.strength : 0) + "px",
  };
  for (const [name, v] of Object.entries(tokens)) root.style.setProperty("--sn-" + name, v);
  root.dataset.snPreset = p.preset;
  root.dataset.snCompactTop = String(p.compactHeader || e.compact);
  root.dataset.snMotion = String(e.motion);
  root.dataset.snPageMotion = String(e.motion && p.transitions);
}
export function clearTokens(el: HTMLElement) {
  for (const k of [...el.style]) if (k.startsWith("--sn-")) el.style.removeProperty(k);
  for (const k of ["snPreset", "snCompactTop", "snMotion", "snPageMotion", "snActive"]) delete el.dataset[k];
}
