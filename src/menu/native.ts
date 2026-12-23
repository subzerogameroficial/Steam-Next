import type { IconName } from "../ui/icons";
import { iconForLabel, iconForTrayLabel, iconMask } from "./icons";

const nativeItems = '.contextMenuItem[role^="menuitem"], .MenuItem.Item';
const context = ".contextMenuContents";
const addGame: IconName[] = ["plus", "key", "cart"];

export function nativeMenus() {
  const root = document.documentElement;
  const marked = new Set<HTMLElement>();
  let pending = 0;
  function update() {
    pending = 0;
    for (const item of marked) if (!item.isConnected) marked.delete(item);
    for (const menu of document.querySelectorAll(context)) {
      const rows = Array.from(menu.querySelectorAll<HTMLElement>(nativeItems));
      for (const [index, row] of rows.entries()) {
        if (
          row.closest(context) !== menu ||
          row.hasAttribute("data-sn-native-item")
        )
          continue;
        const recentGame = row.querySelector(":scope > .JumpListGameName");
        // The native selected device already has a check mark.
        if (row.querySelector(":scope > .StreamingTargetLabel")) continue;
        const trayItem = row.querySelector(":scope > .JumpListItemText");
        if (
          (recentGame && row.querySelector(":scope > .GameIcon")) ||
          (trayItem && row.querySelector(":scope > .Icon")) ||
          [...row.querySelectorAll("svg, img")].some(
            (glyph) => !glyph.closest(".Arrow"),
          )
        )
          continue;
        const label = row.textContent?.trim() ?? "";
        if (!label) continue;
        let icon: IconName | undefined;
        if (recentGame) icon = "recent";
        else if (trayItem) icon = iconForTrayLabel(label);
        else if (menu.matches(".AddGameMenu")) icon = addGame[index];
        else icon = iconForLabel(label);
        row.setAttribute("data-sn-native-item", icon ?? "spacer");
        if (icon) row.style.setProperty("--sn-menu-glyph", iconMask(icon));
        marked.add(row);
      }
    }
  }
  const observer = new MutationObserver((records) => {
    if (pending) return;
    for (const record of records) {
      const target = record.target;
      if (target instanceof Element && target.closest("[data-sn-root]")) continue;
      if (
        (target instanceof Element && target.closest(context)) ||
        [...record.addedNodes, ...record.removedNodes].some(
          (node) =>
            node instanceof Element &&
            (node.matches(context) || node.querySelector(context)),
        )
      ) {
        pending = requestAnimationFrame(update);
        return;
      }
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
  root.setAttribute("data-sn-menu-ready", "");
  update();
  return () => {
    root.removeAttribute("data-sn-menu-ready");
    observer.disconnect();
    cancelAnimationFrame(pending);
    for (const item of marked) {
      item.removeAttribute("data-sn-native-item");
      item.style.removeProperty("--sn-menu-glyph");
    }
  };
}
