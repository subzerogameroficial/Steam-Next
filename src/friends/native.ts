import { shared } from "../compatibility/contracts";

export interface Friend {
  accountid: number;
  is_friend: boolean;
  display_name: string;
  nickname?: string;
  current_game_name?: string;
  current_game_rich_presence?: string;
  localized_online_status?: string;
  persona: {
    m_strPlayerName: string;
    m_ePersonaState: number;
    avatar_url_medium?: string;
    is_online: boolean;
    is_ingame: boolean;
    is_awayOrSnooze: boolean;
  };
  GetCommunityProfileURL(): string;
  OpenChatDialog(context: unknown): void;
}
export interface Room {
  name: string;
  GetRoomID(): string;
}
export interface Group {
  name: string;
  avatar_url_small?: string;
  textRoomList: Room[];
  voiceRoomList: Room[];
  memberCountOnline?: number;
  memberCountTotal?: number;
}
interface FriendsUI {
  FriendStore: {
    all_friends: Friend[];
    self: Friend;
    friends_list_ready: boolean;
    FavoritesStore?: { BIsFavorited(item: { friend: Friend }): boolean };
  };
  ChatStore: { currentChatRoomGroups: Group[] };
  GetDefaultBrowserContext(): unknown;
  OpenURLInBrowser(url: string, context: unknown): void;
  UIStore: {
    ShowAndOrActivateChatRoomGroup(
      context: unknown,
      group: Group,
      focus: boolean,
    ): { SelectChat(id: string): void };
  };
}
export const service = () =>
  (shared() as { g_FriendsUIApp?: FriendsUI }).g_FriendsUIApp;

export const friendsSettings = () =>
  shared().SteamClient?.URL?.ExecuteSteamURL("steam://open/settings/friends");
export function notificationCenter() {
  type MainWindow = Window & {
    SteamClient?: { Window?: { BringToFront?(): void } };
  };
  const manager = (
    shared() as {
      g_PopupManager?: {
        GetExistingPopup(
          id: string,
        ): { m_popup?: { window?: MainWindow } } | undefined;
      };
    }
  ).g_PopupManager;
  const main = manager?.GetExistingPopup("SP Desktop_uid0")?.m_popup?.window;
  const control = main?.document.querySelector<HTMLElement>(
    ".TitleBarControls .NotificationsButton",
  );
  if (main && control)
    return () => {
      main.SteamClient?.Window?.BringToFront?.();
      control.click();
    };
}

interface ChatView {
  IsChatRoom(): boolean;
  chat: {
    chat_partner?: Friend;
    accountid_partner?: number;
    self?: Friend;
    chat_messages?: unknown[];
  };
}
interface Props {
  chatView?: ChatView;
  friend?: Friend;
  messages?: { unAccountID?: number }[];
  msg?: { rtTimestamp?: number };
}
interface Fiber {
  return?: Fiber;
  memoizedProps?: Props;
}
export function prop<K extends keyof Props>(
  el: Element | null,
  key: K,
): Props[K] {
  if (!el) return;
  const name = Object.keys(el).find((k) => k.startsWith("__reactFiber$"));
  if (!name) return;
  let f = (el as unknown as Record<string, Fiber>)[name];
  for (let i = 0; f && i < 48; i++) {
    const value = f.memoizedProps?.[key];
    if (value != null) return value;
    if (!f.return) break;
    f = f.return;
  }
}
export function openProfile(person: Friend) {
  const api = service();
  if (api && typeof api.OpenURLInBrowser === "function")
    api.OpenURLInBrowser(
      person.GetCommunityProfileURL(),
      api.GetDefaultBrowserContext(),
    );
}
export function availability(f: Friend) {
  if (!f.persona.is_online) return "offline";
  if (f.persona.is_awayOrSnooze) return "away";
  if (f.persona.m_ePersonaState === 2) return "busy";
  return f.persona.is_ingame ? "playing" : "online";
}
export const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .trim();
