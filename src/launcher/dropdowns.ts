import { button, span } from "./dom";
import type { IconName } from "../ui/icons";
import { iconMask } from "../menu/icons";
import { menuFocus } from "../menu/position";
import { placeRootMenus } from "./rootMenuPlacement";

export function mainMenu(bar: HTMLElement, menus: HTMLElement, logo: SVGSVGElement | null | undefined, onLibrary: () => void, onToggle: () => void) {
  const brand = button("Menu principal da Steam", "menu", toggle);
  if (logo) {
    const mark = logo.cloneNode(true) as SVGSVGElement;
    mark.setAttribute("class", "sn-ch-steam");
    brand.replaceChildren(mark);
  }
  brand.append(span("Steam Next"));
  brand.removeAttribute("title");
  brand.setAttribute("aria-haspopup", "menu");
  brand.classList.add("sn-ch-brand");
  brand.setAttribute("aria-expanded", "false");
  bar.append(brand);
  const icons: IconName[] = ["settings", "grid", "friends", "play", "info"];
  const glyphs = icons.map((name, i) => {
    const property = "--sn-ch-root-glyph-" + (i + 1);
    menus.style.setProperty(property, iconMask(name));
    return property;
  });
  const tabs = new Map<HTMLElement, string | null>();
  function nativeButtons() {
    const items = [...menus.querySelectorAll<HTMLElement>(":scope > .RootMenuButton")];
    for (const node of items) {
      if (!tabs.has(node)) tabs.set(node, node.getAttribute("tabindex"));
      if (node.tabIndex !== 0) node.tabIndex = 0;
    }
    for (const node of tabs.keys()) if (!menus.contains(node)) tabs.delete(node);
    return items;
  }
  const extras = document.createElement("div");
  extras.className = "sn-ch-menu-extras";
  function extra(label: string, name: IconName, action: () => void) {
    const item = button(label, name, () => {
      close();
      action();
    });
    item.classList.add("sn-menu-item");
    item.append(span(label));
    extras.append(item);
    return item;
  }
  const arrows = [...bar.querySelectorAll<SVGSVGElement>(".SuperNav > .Arrow")];
  const history =
    arrows.length === 2
      ? arrows.map((arrow, i) => {
          const activate = () => {
            if (arrow.isConnected && !arrow.matches(".Disabled"))
              arrow.dispatchEvent(new MouseEvent("click", { bubbles: true }));
          };
          const label = i === 0 ? "Voltar" : "Avançar";
          const item = extra(label, i === 0 ? "left" : "right", activate);
          const original = ["role", "aria-label", "tabindex"].map(key => [key, arrow.getAttribute(key)] as const);
          arrow.setAttribute("role", "button");
          arrow.setAttribute("aria-label", label);
          arrow.setAttribute("tabindex", "0");
          function keyboard(e: KeyboardEvent) {
            if (e.key !== "Enter" && e.key !== " ") return;
            e.preventDefault();
            activate();
          }
          arrow.addEventListener("keydown", keyboard);
          return {
            arrow, item,
            dispose() {
              arrow.removeEventListener("keydown", keyboard);
              for (const [key, value] of original) {
                if (value === null) arrow.removeAttribute(key);
                else arrow.setAttribute(key, value);
              }
            },
          };
        })
      : [];
  if (history.length) bar.setAttribute("data-sn-history-menu", "");
  const librarySearch = extra("Pesquisar na biblioteca", "search", onLibrary);
  const shortcut = document.createElement("kbd");
  shortcut.textContent = "Ctrl+K";
  librarySearch.setAttribute("aria-keyshortcuts", "Control+k");
  librarySearch.append(shortcut);
  for (const [sel, title, name] of [
    [".AnnouncementsButton", "Novidades da Steam", "info"],
    [".GamepadUIToggle", "Modo Big Picture", "grid"],
  ] as const) {
    const original = bar.querySelector<HTMLElement>(sel);
    if (original) extra(title, name, () => original.click());
  }
  menus.append(extras);
  let timer = 0;
  let popup: Window | undefined;
  let hidePopup: (() => void) | undefined;
  const removePlacement = placeRootMenus(menus, active => {
    document.removeEventListener("pointermove", movedInMain, true);
    popup?.removeEventListener("pointerover", cancel, true);
    popup?.removeEventListener("pointermove", cancel, true);
    popup?.removeEventListener("pointerout", returned, true);
    popup = active?.m_popupContextMenu?.m_popup?.window;
    hidePopup = active ? () => active.Hide?.() : undefined;
    popup?.addEventListener("pointerover", cancel, true);
    popup?.addEventListener("pointermove", cancel, true);
    popup?.addEventListener("pointerout", returned, true);
    if (active) {
      cancel();
      document.addEventListener("pointermove", movedInMain, true);
    }
  });
  function cancel() {
    if (!timer) return;
    window.clearTimeout(timer);
    timer = 0;
  }
  function enter(e: PointerEvent) {
    if (e.pointerType === "touch") return;
    cancel();
    if (e.currentTarget === brand && !bar.hasAttribute("data-sn-menu"))
      timer = window.setTimeout(() => {
        if (brand.matches(":hover") && !bar.querySelector(".sn-ch-search-panel:popover-open"))
          open(false);
      }, 120);
  }
  function leave(e: PointerEvent) {
    if (e.pointerType === "touch") return;
    cancel();
    if (!e.relatedTarget && hidePopup) return;
    scheduleClose();
  }
  function scheduleClose() {
    if (timer || !bar.hasAttribute("data-sn-menu")) return;
    timer = window.setTimeout(() => {
      timer = 0;
      if (brand.matches(":hover") || menus.matches(":hover")) return;
      close();
    }, 190);
  }
  // A retained popup can keep matching :hover after the pointer returns to the main window.
  function movedInMain(e: PointerEvent) {
    if (timer || e.pointerType === "touch" || !(e.target instanceof Node)) return;
    if (!brand.contains(e.target) && !menus.contains(e.target)) scheduleClose();
  }
  function returned(e: PointerEvent) {
    if (e.relatedTarget || e.pointerType === "touch") return;
    // Crossing from a popup can land briefly on the gap between the two windows.
    if (e.target instanceof Node && (brand.contains(e.target) || menus.contains(e.target))) cancel();
    else scheduleClose();
  }
  function open(focus: boolean) {
    if (bar.hasAttribute("data-sn-menu")) return;
    for (const { arrow, item } of history) item.disabled = arrow.matches(".Disabled");
    bar.setAttribute("data-sn-menu", "");
    brand.setAttribute("aria-expanded", "true");
    onToggle();
    const first = nativeButtons()[0];
    if (focus) first?.focus();
    document.addEventListener("pointerover", returned, true);
  }
  function toggle() {
    cancel();
    if (bar.hasAttribute("data-sn-menu")) close();
    else open(true);
  }
  function close() {
    cancel();
    document.removeEventListener("pointerover", returned, true);
    if (!bar.hasAttribute("data-sn-menu")) return;
    bar.removeAttribute("data-sn-menu");
    brand.setAttribute("aria-expanded", "false");
    hidePopup?.();
    onToggle();
  }
  function outside(e: Event) {
    if (!bar.hasAttribute("data-sn-menu")) return;
    const t = e.target;
    if (
      t instanceof Element &&
      !menus.contains(t) &&
      !brand.contains(t) &&
      !t.closest(".contextMenu,.MenuPopup")
    )
      close();
  }
  function key(e: KeyboardEvent) {
    if (!bar.hasAttribute("data-sn-menu")) return;
    if (e.key === "Escape") {
      close();
      brand.focus();
      return;
    }
    const native = nativeButtons(),
      focus = [...native, ...extras.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")],
      i = focus.indexOf(document.activeElement as HTMLElement);
    if (i < 0) return;
    menuFocus(e, focus);
    if ((e.key === "Enter" || e.key === " " || e.key === "ArrowRight") && native.includes(focus[i])) {
      e.preventDefault();
      focus[i].click();
    }
  }
  for (const node of [brand, menus]) {
    node.addEventListener("pointerenter", enter);
    node.addEventListener("pointerleave", leave);
  }
  document.addEventListener("pointerdown", outside, true);
  document.addEventListener("click", outside, true);
  document.addEventListener("keydown", key);
  return () => {
    close();
    for (const node of [brand, menus]) {
      node.removeEventListener("pointerenter", enter);
      node.removeEventListener("pointerleave", leave);
    }
    removePlacement?.();
    bar.removeAttribute("data-sn-history-menu");
    history.forEach(entry => entry.dispose());
    brand.remove();
    extras.remove();
    glyphs.forEach((property) => menus.style.removeProperty(property));
    tabs.forEach((value, node) => {
      if (value === null) node.removeAttribute("tabindex");
      else node.setAttribute("tabindex", value);
    });
    document.removeEventListener("pointerdown", outside, true);
    document.removeEventListener("click", outside, true);
    document.removeEventListener("keydown", key);
  };
}
