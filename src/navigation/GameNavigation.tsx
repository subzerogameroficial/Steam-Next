import { React, shared, log } from "../compatibility/contracts";
import { readLibrary, type Game } from "../compatibility/library";
import { getPrefs, subscribe } from "../settings/preferences";
import { Settings } from "../settings/Settings";
import { Boundary } from "../ui/Boundary";
import { Sidebar } from "./Sidebar";
type Actions = { go: (view: string) => void; search: () => void; native: () => void };
function GameNavigation({ actions, ready }: { actions: Actions; ready: () => void }) {
  const p = React.useSyncExternalStore(subscribe, getPrefs);
  const [settings, setSettings] = React.useState<Game[] | null>(null);
  React.useLayoutEffect(ready, []);
  return (
    <div className="sn-app sn-detail-app">
      <Sidebar
        p={p}
        view="all"
        go={actions.go}
        search={actions.search}
        native={actions.native}
        settings={() => setSettings(readLibrary()?.games ?? [])}
      />
      {settings && <Settings p={p} games={settings} close={() => setSettings(null)} />}
    </div>
  );
}
export function gameNavigation(actions: Actions) {
  let host: HTMLDivElement | null = null,
    parent: HTMLElement | null = null,
    failed: HTMLElement | null = null;
  let root: ReturnType<NonNullable<ReturnType<typeof shared>["SP_REACTDOM"]>["createRoot"]> | null = null;
  function remove() {
    parent?.removeAttribute("data-sn-detail-ready");
    root?.unmount();
    host?.remove();
    host = null;
    parent = null;
    root = null;
  }
  function sync(enabled: boolean) {
    const panel = enabled
      ? document
          .querySelector<HTMLElement>(".Library .MainPanel .PlayBar")
          ?.closest<HTMLElement>(".MainPanel")
      : null;
    const next = panel?.parentElement;
    if (!next) failed = null;
    if (host && (!host.isConnected || parent !== next)) remove();
    if (
      !next ||
      host ||
      failed === next ||
      !next.querySelector(":scope > .LeftListSizableContainer") ||
      !next.querySelector(":scope > .LibraryWindowDivider")
    )
      return;
    try {
      parent = next;
      host = document.createElement("div");
      host.className = "sn-detail-nav";
      next.prepend(host);
      root = shared().SP_REACTDOM!.createRoot(host);
      const fallback = () => {
        failed = next;
        delete next.dataset.snDetailReady;
        queueMicrotask(remove);
      };
      root.render(
        <Boundary area="Navegação do jogo" onFailure={fallback}>
          <GameNavigation
            actions={actions}
            ready={() => {
              next.dataset.snDetailReady = "yes";
            }}
          />
        </Boundary>,
      );
    } catch (e) {
      log("Navegação do jogo", e);
      failed = next;
      remove();
    }
  }
  return { sync, remove };
}
