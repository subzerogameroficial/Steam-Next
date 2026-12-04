import { log } from "../compatibility/contracts";
import { getPrefs } from "../settings/preferences";
import { launcherPrefs, launcherStorage, subscribeLauncher } from "./settings";
import { mountHeader } from "./header";
import { mountFooter } from "./footer";

export function launcher(onLibrary: () => void) {
  const root = document.documentElement;
  let on = false;
  function slot(
    selector: string,
    mount: (bar: HTMLElement) => { valid: () => boolean; remove: () => void } | undefined,
  ) {
    let target: HTMLElement | null = null,
      current: ReturnType<typeof mount>,
      failed: HTMLElement | null = null;
    function reset() {
      current?.remove();
      current = undefined;
      target = null;
    }
    return {
      sync(enabled: boolean) {
        if (!enabled) {
          reset();
          failed = null;
          return;
        }
        const next = document.querySelector<HTMLElement>(selector);
        if (!next || next === failed) {
          reset();
          return;
        }
        try {
          if (next === target && current?.valid()) return;
          reset();
          target = next;
          current = mount(next);
        } catch (e) {
          reset();
          failed = next;
          log("Barras da Steam", e);
        }
      },
      reset,
    };
  }
  const header = slot(".OuterFrame > .TopBar", (bar) => mountHeader(bar, onLibrary)),
    footer = slot(".OuterFrame > .BottomBarContainer > .BottomBar", mountFooter);
  function sync(active: boolean) {
    on = active;
    const p = launcherPrefs();
    header.sync(active && p.header);
    footer.sync(active && p.footer);
  }
  function prefs() {
    const p = launcherPrefs(),
      library = getPrefs();
    root.style.setProperty("--sn-ch-top", (p.compactHeader ? 52 : p.headerHeight) + "px");
    root.style.setProperty("--sn-ch-bottom", (p.compactFooter ? 48 : p.footerHeight) + "px");
    root.style.setProperty("--sn-ch-opacity", p.opacity + "%");
    root.style.setProperty("--sn-ch-blur", (library.performance || library.noBlur ? 0 : p.blur) + "px");
    root.style.setProperty(
      "--sn-ch-time",
      p.motion && !library.performance && !library.reduce ? "180ms" : "0ms",
    );
    root.toggleAttribute("data-sn-ch-symbols", !p.labels);
    root.toggleAttribute("data-sn-ch-no-console", !p.console);
    sync(on);
  }
  const unsub = subscribeLauncher(prefs);
  window.addEventListener("storage", launcherStorage);
  prefs();
  return {
    sync,
    prefs,
    remove() {
      on = false;
      header.reset();
      footer.reset();
      unsub();
      window.removeEventListener("storage", launcherStorage);
      for (const k of [...root.style]) if (k.startsWith("--sn-ch-")) root.style.removeProperty(k);
      root.removeAttribute("data-sn-ch-symbols");
      root.removeAttribute("data-sn-ch-no-console");
    },
  };
}
