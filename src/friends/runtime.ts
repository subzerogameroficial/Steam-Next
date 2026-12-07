import { directory } from "./directory";
import { conversation } from "./conversation";

const roots = ".friendlist, .chatWindow";
const chatParts =
  ".chatHeader,.chatEntry,.chatTextarea,.chatHistory,.ScrollToBottomButton,.chatRoomGroupControls,.MemberListColumn,.chatRoomTextChannelsGroup,.chatRoomVoiceChannelsGroup";
const structure = [
  roots,
  ".FriendsListContent",
  chatParts,
  ".contextMenuContents",
].join(",");
function attachments() {
  for (const item of document.querySelectorAll<HTMLElement>(
    ".contextMenuContents .contextMenuItem:not([data-sns-action])",
  )) {
    const key = Object.keys(item).find((x) => x.startsWith("__reactFiber$"));
    if (!key) continue;
    type Entry = { key?: string; return?: Entry };
    let f: Entry | undefined = (item as unknown as Record<string, Entry>)[key];
    for (let i = 0; f && i < 12; i++, f = f.return) {
      if (f.key && ["upload", "lastscreenshot", "tradeoffer"].includes(f.key)) {
        item.dataset.snsAction = f.key;
        break;
      }
    }
  }
}
export function socialWindows() {
  const mounted = new Map<
    HTMLElement,
    { parts: Element[]; dispose: () => void }
  >();
  let frame = 0;
  function refresh() {
    frame = 0;
    for (const [el, m] of mounted)
      if (!el.isConnected) {
        m.dispose();
        mounted.delete(el);
      }
    for (const el of document.querySelectorAll<HTMLElement>(roots)) {
      const list = el.matches(".friendlist");
      const parts = [
        ...el.querySelectorAll(list ? ".FriendsListContent" : chatParts),
      ];
      const previous = mounted.get(el);
      if (
        previous &&
        previous.parts.length === parts.length &&
        previous.parts.every((p, i) => p === parts[i])
      )
        continue;
      previous?.dispose();
      mounted.delete(el);
      if (!parts.length) continue;
      try {
        const dispose = list ? directory(el) : conversation(el);
        if (dispose) mounted.set(el, { parts, dispose });
      } catch {
        console.warn(
          "[Steam Next Social] Integração indisponível nesta janela.",
        );
      }
    }
    attachments();
  }
  const observer = new MutationObserver((records) => {
    if (frame) return;
    for (const r of records)
      for (const node of [...r.addedNodes, ...r.removedNodes]) {
        if (
          node instanceof Element &&
          (node.matches(structure) || node.querySelector(structure))
        ) {
          frame = requestAnimationFrame(refresh);
          return;
        }
      }
  });
  observer.observe(document.body, { childList: true, subtree: true });
  refresh();
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    for (const m of mounted.values()) m.dispose();
    document
      .querySelectorAll("[data-sns-action]")
      .forEach((x) => x.removeAttribute("data-sns-action"));
  };
}
