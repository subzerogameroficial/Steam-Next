interface BrowserView {
  SetWindowStackingOrder(order: number): void;
}
interface Fiber {
  memoizedProps?: { browser?: BrowserView };
  return?: Fiber;
}

export function webOverlay() {
  let browser: BrowserView | undefined;
  let wrapper: Element | undefined;
  function restore() {
    if (!browser) return;
    try {
      browser.SetWindowStackingOrder(1);
    } catch {
      // A Steam pode ter fechado a janela do navegador ao trocar de rota.
    } finally {
      wrapper?.removeAttribute("data-sn-web-overlay");
      wrapper = browser = undefined;
    }
  }
  return {
    restore,
    sync(open: boolean) {
      const host = open
        ? document.querySelector(".ContentFrame > .BrowserWrapper > .Browser")
        : null;
      if (!host?.getClientRects().length) {
        restore();
        return;
      }
      const surface = host.closest(".ForceOpaqueBackground");
      const key = Object.keys(host).find((name) =>
        name.startsWith("__reactFiber$"),
      );
      if (!key || !surface) return;
      let node = (host as unknown as Record<string, Fiber>)[key];
      for (let i = 0; node && i < 8; i++, node = node.return!) {
        const view = node.memoizedProps?.browser;
        if (typeof view?.SetWindowStackingOrder !== "function") continue;
        if (view === browser && surface === wrapper) return;
        restore();
        try {
          // As duas ordens correspondem aos modos overlay e underlay do BrowserView da Steam.
          view.SetWindowStackingOrder(2);
          browser = view;
          wrapper = surface;
          wrapper.setAttribute("data-sn-web-overlay", "");
        } catch {
          restore();
        }
        return;
      }
    },
  };
}
