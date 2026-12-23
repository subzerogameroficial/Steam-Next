import { normalize, openGame, navigate } from "../compatibility/library";
import { shared } from "../compatibility/contracts";
import { icon, button, span } from "./dom";
import type { IconName } from "../ui/icons";
import { menuFocus, positionMenu } from "../menu/position";

const roles = ["cart", "grid", "friends", "user", "console"] as const;
export function navigation(nav: HTMLElement, account: HTMLElement) {
  const decorated = new Map<HTMLElement, { node: Element; label: string | null }>();
  function sync() {
    const items = [...nav.querySelectorAll<HTMLElement>(":scope > .SuperNavMenu > .MenuButton")];
    // Nesta árvore o quarto destino é o perfil da conta. Tamanhos desconhecidos preservam o texto nativo.
    if (items.length < 4 || items.length > 5 || !items[3].querySelector("span")) return false;
    for (const [i, el] of items.entries()) {
      let row = decorated.get(el);
      if (!row || !el.contains(row.node)) {
        const node = icon(roles[i]);
        row = { node, label: row ? row.label : el.getAttribute("aria-label") };
        el.prepend(node);
        decorated.set(el, row);
      }
      if (el.dataset.snDest !== roles[i]) el.dataset.snDest = roles[i];
      const label = el.textContent?.trim();
      if (label && !row.label && el.getAttribute("aria-label") !== label) el.setAttribute("aria-label", label);
      if (i === 3) {
        const image = account.querySelector<HTMLImageElement>(".avatarHolder img");
        if (image?.src && (!(row.node instanceof HTMLImageElement) || row.node.src !== image.src)) {
          const img = document.createElement("img");
          img.src = image.src;
          img.alt = "";
          img.className = "sn-ch-avatar";
          row.node.replaceWith(img);
          row.node = img;
        }
      }
    }
    for (const el of decorated.keys()) if (!nav.contains(el)) decorated.delete(el);
    return true;
  }
  return {
    sync,
    dispose() {
      for (const [el, row] of decorated) {
        row.node.remove();
        delete el.dataset.snDest;
        if (row.label === null) el.removeAttribute("aria-label");
      }
      decorated.clear();
    },
  };
}

export function searchBox(onLibrary: () => void, onToggle: () => void) {
  const box = document.createElement("div");
  box.className = "sn-ch-search";
  const trigger = button("Pesquisar na Steam", "search", () => show());
  trigger.setAttribute("aria-haspopup", "dialog");
  trigger.setAttribute("aria-expanded", "false");
  const label = span("Pesquisar na Steam…");
  trigger.append(label);
  box.append(trigger);
  const panel = document.createElement("div");
  panel.className = "sn-ch-search-panel sn-menu-surface";
  panel.popover = "auto";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Pesquisa da Steam");
  panel.addEventListener("toggle", () => {
    trigger.setAttribute("aria-expanded", String(panel.matches(":popover-open")));
    onToggle();
  });
  const input = document.createElement("input");
  input.type = "search";
  input.placeholder = "Pesquisar na Steam…";
  input.setAttribute("aria-label", "Pesquisar na Steam");
  input.maxLength = 160;
  const field = document.createElement("label");
  field.append(icon("search"), input);
  const list = document.createElement("div");
  list.className = "sn-ch-results";
  panel.append(field, list);
  box.append(panel);
  function entry(label: string, name: IconName, act: () => void, meta?: string) {
    const row = button(label, name, () => {
      panel.hidePopover();
      act();
    });
    row.classList.add("sn-menu-item");
    row.append(span(label));
    if (meta) row.append(span(meta, "sn-ch-meta"));
    list.append(row);
  }
  function results() {
    list.replaceChildren();
    const q = normalize(input.value);
    if (q) {
      let count = 0;
      for (const app of shared().collectionStore?.allGamesCollection?.visibleApps ?? []) {
        if (
          (app.app_type === 1 || app.app_type === 8) &&
          app.appid > 0 &&
          normalize(app.display_name || "").includes(q)
        ) {
          entry(app.display_name, "grid", () => openGame(app.appid), "Biblioteca");
          if (++count === 6) break;
        }
      }
      const web = (
        shared().SteamClient as {
          WebChat?: { OpenURLInClient?(url: string, index: number, modal: boolean): void };
        }
      )?.WebChat;
      if (typeof web?.OpenURLInClient === "function") {
        const term = input.value.trim();
        entry(
          "Pesquisar na Loja",
          "cart",
          () =>
            web.OpenURLInClient!(
              "https://store.steampowered.com/search/?term=" + encodeURIComponent(term),
              0,
              false,
            ),
          term,
        );
      }
    } else {
      entry("Pesquisar na biblioteca", "grid", onLibrary);
      entry("Downloads", "down", () => navigate("steam://open/downloads"));
      entry("Amigos", "friends", () => navigate("steam://open/friends"));
    }
  }
  function show() {
    if (panel.matches(":popover-open")) {
      panel.hidePopover();
      return;
    }
    input.value = "";
    results();
    panel.style.maxHeight = "";
    panel.showPopover();
    positionMenu(panel, trigger.getBoundingClientRect());
    onToggle();
    input.focus();
  }
  input.oninput = results;
  panel.onkeydown = (e) => {
    const rows = Array.from(list.querySelectorAll("button"));
    if (e.key === "Escape") {
      e.preventDefault();
      panel.hidePopover();
      trigger.focus();
    } else if ((e.key === "Enter" || e.key === " ") && e.target instanceof HTMLButtonElement) {
      e.preventDefault();
      e.target.click();
    } else if (e.key === "Enter" && e.target === input) {
      e.preventDefault();
      rows[0]?.click();
    } else if (e.target !== input || e.key === "ArrowDown" || e.key === "ArrowUp") menuFocus(e, rows);
  };
  return box;
}
