import { context, reactive } from "./compatibility";
import { button, span, text } from "./dom";
import { launcherPrefs, subscribeLauncher } from "./settings";
import { log } from "../compatibility/contracts";

export function unreadCount(rooms: ReadonlyArray<{ unread_message_count?: number }>): number | undefined {
  let total = 0;
  for (const chat of rooms) {
    const n = chat.unread_message_count;
    if (typeof n !== "number" || !Number.isSafeInteger(n) || n < 0) return;
    total += n;
  }
  return total;
}
export function socialCenter(original: HTMLElement) {
  const host = document.createElement("div");
  host.className = "sn-ch-social";
  const social = context().g_FriendsUIApp;
  if (!social?.m_DesktopApp?.ShowChatUnreadMessages || !social.GetDefaultBrowserContext) return;
  const friends = button("Abrir lista de amigos", "friends", () => original.click());
  const chat = button("Abrir conversas", "chat", () => {
    const app = context().g_FriendsUIApp;
    if (app?.GetDefaultBrowserContext && app.m_DesktopApp?.ShowChatUnreadMessages)
      app.m_DesktopApp.ShowChatUnreadMessages(app.GetDefaultBrowserContext());
    else original.click();
  });
  function attach(el: HTMLButtonElement, title: string) {
    const labels = span("", "sn-ch-social-label"),
      primary = span(title),
      count = span("", "sn-ch-count");
    labels.append(primary, count);
    el.append(labels);
    return count;
  }
  const online = attach(friends, "Amigos"),
    unread = attach(chat, "Chat");
  host.append(friends, chat);
  original.after(host);
  function paint() {
    try {
      const p = launcherPrefs(),
        store = social!.FriendStore,
        cs = social!.ChatStore;
      const n = p.online && store?.friends_list_ready ? store.GetOnlineFriendCount?.() : undefined;
      text(online, typeof n === "number" && Number.isSafeInteger(n) && n >= 0 ? n + " online" : "");
      friends.title = online.textContent ? "Amigos · " + online.textContent : "Abrir lista de amigos";
      let m: number | undefined;
      if (p.unread && cs?.chat_group_list_ready && store?.friends_list_ready) {
        const dm = cs.FriendChatStore?.GetAllChats?.(),
          groups = cs.currentChatRoomGroups;
        if (
          Array.isArray(dm) &&
          Array.isArray(groups) &&
          groups.every((g) => Array.isArray(g.chatRoomList))
        )
          m = unreadCount(dm.concat(groups.flatMap((g) => g.chatRoomList!)));
      }
      text(unread, m ? m + (m === 1 ? " nova" : " novas") : "");
      chat.title = unread.textContent ? "Chat · " + unread.textContent : "Abrir conversas";
      friends.setAttribute("aria-label", friends.title);
      chat.setAttribute("aria-label", chat.title);
      friends.toggleAttribute("data-sn-online", typeof n === "number" && n > 0);
      chat.toggleAttribute("data-sn-unread", !!m);
    } catch (e) {
      text(online, "");
      text(unread, "");
      log("Indicadores sociais", e);
    }
  }
  let stop: (() => void) | undefined;
  function bind() {
    stop?.();
    const run = reactive();
    if (run) stop = run(paint);
    else {
      // A client update may temporarily prevent subscriptions. Refresh on demand.
      paint();
      window.addEventListener("focus", paint);
      host.addEventListener("pointerenter", paint);
      stop = () => {
        window.removeEventListener("focus", paint);
        host.removeEventListener("pointerenter", paint);
      };
    }
  }
  bind();
  const off = subscribeLauncher(bind);
  return () => {
    off();
    stop?.();
    host.remove();
  };
}
