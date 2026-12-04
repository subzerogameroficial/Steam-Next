import { log } from "../compatibility/contracts";
import { mountBoard } from "./board";
import { markGameLinks } from "./navigation";

export function gamePresentation() {
  let page: HTMLElement | null = null;
  let intro: HTMLElement | null = null;
  let art: HTMLImageElement | null = null;
  let title: HTMLHeadingElement | null = null;
  let board: HTMLElement | null = null;
  let layout: ReturnType<typeof mountBoard> = null;
  let clearLinks: (() => void) | undefined;
  let frame = 0;
  const blocked = new WeakSet<HTMLElement>();
  const observer = new MutationObserver((records) => {
    if (records.some(({ target, type }) => {
      const element = target instanceof Element ? target : target.parentElement;
      if (!element || element.closest(".sn-game-intro,.sn-game-shortcuts")) return false;
      if (type === "attributes") return element.matches(".TitleLogo");
      return !element.closest(".ColumnContainer") ||
        element.matches(".ColumnContainer,.RightColumn,.RightColumn > .SeekTarget");
    })) schedule();
  });

  function remove() {
    observer.disconnect();
    cancelAnimationFrame(frame);
    frame = 0;
    clearLinks?.();
    clearLinks = undefined;
    layout?.dispose();
    layout = null;
    board = null;
    intro?.parentElement?.removeAttribute("data-sn-game-intro");
    intro?.remove();
    intro = title = art = null;
    page?.removeAttribute("data-sn-game-page");
    page = null;
    delete document.documentElement.dataset.snGameOpen;
  }

  function schedule() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!page?.isConnected) return;
      try {
        update(page);
      } catch (error) {
        log("Página do jogo", error);
        blocked.add(page);
        remove();
      }
    });
  }

  function update(root: HTMLElement) {
    const hero = root.querySelector<HTMLElement>(".TopCapsule");
    const name = root.querySelector(".PlayBarGameName")?.textContent?.trim();
    if (hero && name) {
      if (intro?.parentElement !== hero) {
        intro?.parentElement?.removeAttribute("data-sn-game-intro");
        intro?.remove();
        intro = document.createElement("div");
        intro.className = "sn-game-intro";
        title = document.createElement("h1");
        art = document.createElement("img");
        art.alt = "";
        art.hidden = true;
        const logo = art;
        const heading = intro;
        const syncLogo = () => {
          const ready = Boolean(logo.naturalWidth);
          logo.hidden = !ready;
          heading.toggleAttribute("data-sn-game-logo", ready);
        };
        logo.addEventListener("load", syncLogo);
        logo.addEventListener("error", syncLogo);
        intro.append(art, title);
        hero.append(intro);
        hero.dataset.snGameIntro = "yes";
      }
      if (title && title.textContent !== name) title.textContent = name;
      const nativeLogo = hero.querySelector<HTMLImageElement>(".TitleLogo");
      const source = nativeLogo?.getAttribute("src")?.trim();
      if (art && art.getAttribute("src") !== (source || null)) {
        art.hidden = true;
        intro?.removeAttribute("data-sn-game-logo");
        if (source) art.src = source;
        else art.removeAttribute("src");
      }
    }

    const next = root.querySelector<HTMLElement>(".ColumnContainer:has(> .LeftColumn):has(> .RightColumn)");
    if (board !== next || (next && !layout?.isCurrent())) {
      layout?.dispose();
      board = next;
      layout = board && mountBoard(board);
    } else {
      layout?.update();
    }
    clearLinks?.();
    clearLinks = markGameLinks(root.querySelector(".LinksSection"));
  }

  function sync(enabled: boolean) {
    const next = enabled
      ? document.querySelector<HTMLElement>(".Library .MainPanel .AppDetailsMain:has(.ScrollContainer):has(.PlayBar)")
      : null;
    if (page === next) return;
    remove();
    if (!next || blocked.has(next)) return;
    page = next;
    next.dataset.snGamePage = "yes";
    document.documentElement.dataset.snGameOpen = "yes";
    observer.observe(next, {
      childList: true,
      characterData: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["src"],
    });
    schedule();
  }

  return { sync, remove };
}
