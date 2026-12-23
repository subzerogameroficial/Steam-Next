import { React, shared, log } from "./compatibility/contracts";
import { navigate, readLibrary, type Library as Model } from "./compatibility/library";
import { Library } from "./library/Library";
import { Boundary } from "./ui/Boundary";
import { applyTokens, clearTokens, effective } from "./theme/tokens";
import { extract } from "./theme/colors";
import { getPrefs, onStorage, save, subscribe } from "./settings/preferences";
import { gameNavigation } from "./navigation/GameNavigation";
import { downloadsLayout } from "./theme/downloads";
import { gamePresentation } from "./game/presentation";
import { launcher } from "./launcher/manager";
import { button } from "./launcher/dom";
import { nativeMenus } from "./menu/native";

const homeSelector = ".Library .MainPanel .LibraryHome";
const collectionSelector =
  ".Library .MainPanel .AppDetailsMain .ScrollContainer:has(> .Header > .MoreInfoIcon):has(> .Panel .CSSGrid_Measure)";

export function mount() {
  const globalWindow = window as Window & { __steamNextDispose?: () => void };
  globalWindow.__steamNextDispose?.();
  const html = document.documentElement;
  let stage: HTMLDivElement | null = null,
    container: HTMLElement | null = null,
    nativeSurface: HTMLElement | null = null;
  let root: ReturnType<NonNullable<ReturnType<typeof shared>["SP_REACTDOM"]>["createRoot"]> | null = null;
  let classic = false,
    wantsSearch = false,
    blocked: Element | null = null;
  let model: Model | null = null,
    frame = 0,
    refreshTimer = 0,
    image: HTMLImageElement | null = null;
  let active = true;
  let nextView = "home";
  const restoreLibrary = button("Voltar à biblioteca moderna", "grid", () => {
    classic = false;
    blocked = null;
    if (!currentSurface().target) navigate("steam://open/library");
    check();
  });
  restoreLibrary.classList.add("sn-classic-return");
  restoreLibrary.append("Voltar à biblioteca moderna");
  function syncRestore() {
    const header = classic
      ? document.querySelector(".Library .LeftListSizableContainer > .Container > .GameListHomeAndSearch")
      : null;
    if (header) {
      if (restoreLibrary.nextElementSibling !== header) header.before(restoreLibrary);
    } else restoreLibrary.remove();
  }
  const downloads = downloadsLayout();
  const game = gamePresentation();
  const detailNav = gameNavigation({
    native,
    search: searchGames,
    go: (view) => {
      classic = false;
      nextView = view;
      navigate("steam://open/library");
      schedule();
    },
  });
  const ds = () => getPrefs();
  const chrome = launcher(searchGames);
  let removeNativeMenus: (() => void) | undefined;
  function currentSurface() {
    const home = document.querySelector<HTMLElement>(homeSelector);
    if (home) return { target: home, view: nextView };
    const collections = ds().collections ? document.querySelector<HTMLElement>(collectionSelector) : null;
    return { target: collections, view: "collections" };
  }

  function teardown() {
    container?.removeAttribute("data-sn-ready");
    container?.removeAttribute("data-sn-container");
    const old = root;
    root = null;
    try {
      old?.unmount();
    } catch (e) {
      log("Desmontagem", e);
    }
    stage?.remove();
    stage = null;
    container = null;
    nativeSurface = null;
    model = null;
  }
  function ready() {
    if (container && stage && stage.querySelector(".sn-app") && ds().enabled)
      container.dataset.snReady = "yes";
  }
  function native() {
    classic = true;
    teardown();
    check();
  }
  function fail() {
    blocked = nativeSurface;
    if (container) delete container.dataset.snReady;
    queueMicrotask(() => {
      teardown();
      check();
    });
  }
  function render(view = nextView) {
    if (root && model)
      root.render(
        <Boundary area="Biblioteca" onFailure={fail}>
          <Library
            model={model}
            ready={ready}
            native={native}
            refresh={refresh}
            initialSearch={wantsSearch}
            initialView={view}
          />
        </Boundary>,
      );
  }
  function refresh() {
    if (!stage || !active) return;
    try {
      const data = readLibrary();
      if (!data) {
        fail();
        return;
      }
      model = data;
      render();
    } catch (e) {
      log("Catálogo", e);
      fail();
    }
  }
  function searchGames() {
    classic = false;
    blocked = null;
    wantsSearch = true;
    if (!stage || !stage.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) {
      navigate("steam://open/library");
      schedule();
    }
    if (stage && stage.checkVisibility({ checkVisibilityCSS: true })) {
      window.dispatchEvent(new Event("steam-next-search"));
      wantsSearch = false;
    }
  }
  const paintGame = () => {
    if (!image || !effective(ds()).dynamic) return;
    const color = extract(image);
    if (color) html.style.setProperty("--sn-art", color);
  };
  function detailColor() {
    const next = document.querySelector<HTMLImageElement>(
      ".Library .AppDetailsMain .HeaderBackgroundImage img.ImgSrc:not(.ImgBlur)",
    );
    if (next === image) return;
    image?.removeEventListener("load", paintGame);
    if (image) html.style.removeProperty("--sn-art");
    image = next;
    if (next) {
      next.addEventListener("load", paintGame);
      if (next.complete) paintGame();
    }
  }
  function check() {
    frame = 0;
    if (!active) return;
    try {
      if (!ds().enabled) {
        restoreLibrary.remove();
        teardown();
        detailNav.sync(false);
        game.remove();
        downloads.remove();
        chrome.sync(false);
        detailColorOff();
        clearTokens(html);
        return;
      }
      // Uma falha de carregamento do CSS deixa todos os elementos nativos acessíveis.
      if (getComputedStyle(html).getPropertyValue("--sn-sheet").trim() !== "1") {
        restoreLibrary.remove();
        chrome.sync(false);
        if (stage) teardown();
        detailNav.sync(false);
        game.remove();
        downloads.remove();
        return;
      }
      html.dataset.snActive = "yes";
      syncRestore();
      if (wantsSearch && stage?.checkVisibility({ checkVisibilityCSS: true })) {
        wantsSearch = false;
        window.dispatchEvent(new Event("steam-next-search"));
      }
      const { target, view } = currentSurface();
      const panel = target?.closest<HTMLElement>(".MainPanel"),
        parent = panel?.parentElement;
      if (stage && (!stage.isConnected || target !== nativeSurface || parent !== container || classic))
        teardown();
      if (!target) blocked = null;
      if (
        target &&
        parent &&
        target !== blocked &&
        !stage &&
        !classic &&
        parent.querySelector(":scope > .LeftListSizableContainer") &&
        parent.querySelector(":scope > .LibraryWindowDivider")
      ) {
        const data = readLibrary();
        if (data) {
          model = data;
          container = parent;
          nativeSurface = target;
          container.dataset.snContainer = "yes";
          stage = document.createElement("div");
          stage.setAttribute("data-sn-root", "");
          container.append(stage);
          root = shared().SP_REACTDOM!.createRoot(stage);
          render(view);
          wantsSearch = false;
          nextView = "home";
        }
      }
      detailNav.sync(!target && !classic);
      game.sync(!target && !classic);
      downloads.sync();
      chrome.sync(true);
      detailColor();
    } catch (e) {
      log("Compatibilidade", e);
      blocked = nativeSurface ?? currentSurface().target;
      teardown();
      game.remove();
      chrome.sync(true);
    }
  }
  function detailColorOff() {
    image?.removeEventListener("load", paintGame);
    image = null;
    html.style.removeProperty("--sn-art");
  }
  function schedule() {
    if (!frame && active) frame = requestAnimationFrame(check);
  }
  const routeSelector =
    ".Library,.LibraryHome,.MainPanel,.TopBar,.SuperNavBar,.BottomBar,.TitleBarControls,.DownloadsPage,.HeaderBackgroundImage,.ContentFrame,.AppDetailsMain,.PlayBar,.ScrollContainer,.CSSGrid_Measure,.TopCapsule,.ColumnContainer";
  function queueRefresh() {
    if (!refreshTimer)
      refreshTimer = window.setTimeout(() => {
        refreshTimer = 0;
        if (!document.hidden) refresh();
      }, 650);
  }
  const observer = new MutationObserver((records) => {
    if (!ds().enabled || document.hidden) return;
    // The React library owns this subtree. Steam navigation and menu portals live outside it.
    if (stage?.isConnected && nativeSurface?.isConnected && records.every(r => stage!.contains(r.target))) return;
    if (
      records.some((r) =>
        [...r.addedNodes, ...r.removedNodes].some(
          (n) =>
            n instanceof Element &&
            n.matches(
              ".TopBar,.SuperNavBar,.TitleBar,.WindowControls,.RootMenuBar,.RootMenuButton,.SteamButton,.TitleBarControls,.SuperNav,.SuperNavMenu,.AccountMenu,.BottomBar,.DownloadStatus,.FriendsButton,.sn-ch-brand,.sn-ch-search,.sn-ch-head-friends",
            ),
        ),
      )
    )
      schedule();
    if (stage) {
      if (!stage.isConnected || !nativeSurface?.isConnected) {
        schedule();
        return;
      }
      // A página nativa continua montada atrás da biblioteca. Não percorra as
      // subárvores das notícias ou de cards próprios enquanto a rota está íntegra.
      for (const r of records) {
        if (r.target === nativeSurface && nativeSurface.matches(".ScrollContainer")) {
          schedule();
          break;
        }
        if (
          r.target instanceof Element &&
          r.target.closest(".LeftListSizableContainer,.DownloadStatusContent")
        ) {
          queueRefresh();
          break;
        }
      }
      return;
    }
    let dirty = false;
    for (const r of records) {
      if (
        !(r.target instanceof Element) ||
        r.target.closest("[data-sn-root],.sn-detail-nav,.sn-top-search")
      )
        continue;
      for (const n of [...r.addedNodes, ...r.removedNodes])
        if (n instanceof Element && (n.matches(routeSelector) || n.querySelector(routeSelector))) {
          dirty = true;
          break;
        }
    }
    if (dirty) schedule();
  });
  function prefsChanged() {
    if (ds().enabled) {
      applyTokens(html, ds());
      removeNativeMenus ??= nativeMenus();
      if (!effective(ds()).dynamic) detailColorOff();
    } else {
      removeNativeMenus?.();
      removeNativeMenus = undefined;
    }
    chrome.prefs();
    check();
  }
  function key(e: KeyboardEvent) {
    if (e.ctrlKey && e.altKey && e.code === "KeyN") {
      e.preventDefault();
      classic = false;
      blocked = null;
      save({ enabled: !ds().enabled });
      return;
    }
    if (
      !ds().enabled ||
      !e.ctrlKey ||
      e.altKey ||
      e.shiftKey ||
      e.code !== "KeyK" ||
      document.querySelector("dialog[open],.FullModalOverlay .DialogContent")
    )
      return;
    e.preventDefault();
    searchGames();
  }
  function foreground() {
    schedule();
    if (!document.hidden) refresh();
  }
  const styleReady = (e: Event) => {
    if (e.target instanceof HTMLLinkElement) schedule();
  };
  function dispose() {
    active = false;
    observer.disconnect();
    unsub();
    cancelAnimationFrame(frame);
    clearTimeout(refreshTimer);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("focus", foreground);
    document.removeEventListener("visibilitychange", foreground);
    document.removeEventListener("keydown", key);
    document.removeEventListener("load", styleReady, true);
    window.removeEventListener("pagehide", dispose);
    teardown();
    detailNav.remove();
    game.remove();
    downloads.remove();
    chrome.remove();
    removeNativeMenus?.();
    restoreLibrary.remove();
    detailColorOff();
    clearTokens(html);
    delete globalWindow.__steamNextDispose;
  }
  globalWindow.__steamNextDispose = dispose;
  const unsub = subscribe(prefsChanged);
  window.addEventListener("storage", onStorage);
  window.addEventListener("focus", foreground);
  document.addEventListener("visibilitychange", foreground);
  document.addEventListener("keydown", key);
  document.addEventListener("load", styleReady, true);
  window.addEventListener("pagehide", dispose, { once: true });
  observer.observe(document.body, { childList: true, subtree: true });
  prefsChanged();
}
