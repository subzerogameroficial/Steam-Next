import { applyTokens, clearTokens } from "../theme/tokens";
import { readPrefs, key } from "../settings/preferences";
import { launcherKey, launcherPrefs, launcherStorage } from "./settings";
import { nativeMenus } from "../menu/native";

export function launcherPopup() {
  const root = document.documentElement;
  const namedHeader = / (?:Root Menu|Supernav)$|^(?:Account|Notifications) Menu$/.test(document.title);
  let dispose: (() => void) | undefined;
  function paint() {
    const p = readPrefs(),
      launcher = launcherPrefs(),
      active = p.enabled && (!namedHeader || launcher.header);
    if (active) {
      applyTokens(root, p);
      root.style.setProperty("--sn-menu-available", Math.max(160, screen.availWidth - 32) + "px");
      root.style.setProperty("--sn-menu-height", Math.max(80, screen.availHeight - 48) + "px");
      root.dataset.snNativeMenu = launcher.footer ? "on" : "no-footer";
      root.toggleAttribute("data-sn-supernav", document.title.endsWith(" Supernav"));
      root.dataset.snMenuMotion = String(launcher.motion && !p.reduce && !p.performance);
      dispose ??= nativeMenus();
    } else reset();
  }
  function reset() {
    dispose?.();
    dispose = undefined;
    delete root.dataset.snNativeMenu;
    root.removeAttribute("data-sn-supernav");
    delete root.dataset.snMenuMotion;
    clearTokens(root);
  }
  function changed(e: StorageEvent) {
    if (e.key === key || e.key === launcherKey || e.key === null) {
      launcherStorage(e);
      paint();
    }
  }
  window.addEventListener("storage", changed);
  window.addEventListener(
    "pagehide",
    () => {
      window.removeEventListener("storage", changed);
      reset();
    },
    { once: true },
  );
  paint();
}
