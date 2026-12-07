import { applyTokens, clearTokens } from "../theme/tokens";
import { key, readPrefs } from "../settings/preferences";
import { applyChatProfiles, chatPrefKey, legacyModeKey, refreshChatProfiles, styleChat } from "./chat-preferences";
import { socialWindows } from "./runtime";
import { nativeMenus } from "../menu/native";
const html = document.documentElement;
const social = html.matches(
  ".friendsui-container, .MillenniumWindow_FriendsList, .MillenniumWindow_FriendChatWindow",
);
const popup = html.matches(".MillenniumWindow_ContextMenu");
const toast = /^notificationtoasts_\d+_desktop$/.test(document.title);
if (social || popup || toast) {
  let dispose: (() => void) | undefined;
  let removeMenus: (() => void) | undefined;
  function reset() {
    dispose?.();
    dispose = undefined;
    removeMenus?.();
    removeMenus = undefined;
    clearTokens(html);
    delete html.dataset.sns;
    styleChat(html);
  }
  function sync() {
    if (
      popup &&
      !document.body?.matches(".ContextMenuPopupBody.friendsui-container")
    )
      return;
    const p = readPrefs();
    if (!p.enabled) {
      reset();
      return;
    }
    applyTokens(html, p);
    html.dataset.snActive = "yes";
    html.dataset.sns = toast ? "toast" : "social";
    applyChatProfiles(p);
    if (!toast && document.body) {
      if (popup) {
        html.style.setProperty(
          "--sn-menu-available",
          Math.max(160, screen.availWidth - 32) + "px",
        );
        html.style.setProperty(
          "--sn-menu-height",
          Math.max(80, screen.availHeight - 48) + "px",
        );
      }
      removeMenus ??= nativeMenus();
    }
    if (social && !popup && !dispose && document.body)
      dispose = socialWindows();
  }
  const changed = (e: StorageEvent) => {
    if (e.key === null || e.key === chatPrefKey || e.key === legacyModeKey) refreshChatProfiles();
    if (e.key === null || e.key === key) sync();
  };
  sync();
  document.addEventListener("DOMContentLoaded", sync, { once: true });
  window.addEventListener("storage", changed);
  window.addEventListener(
    "pagehide",
    () => {
      document.removeEventListener("DOMContentLoaded", sync);
      window.removeEventListener("storage", changed);
      if (html.dataset.sns) reset();
    },
    { once: true },
  );
}
