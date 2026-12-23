import { React, shared, type SteamContext } from "../compatibility/contracts";
import type { ComponentType, ReactNode } from "react";
export interface Transfer {
  appid: number;
  active: boolean;
  completed: boolean;
  paused: boolean;
  queue_index: number;
}
export interface Snapshot {
  remote_client_id: string;
  update_appid: number;
  update_state: string;
  paused: boolean;
  update_network_bytes_per_second?: number;
  overall_percent_complete?: number;
  overall_estimated_time_remaining_sec?: number;
  progress?: Record<number, { bytes_in_progress?: number; bytes_total?: number }>;
}
type Chat = { unread_message_count?: number };
interface ChatGroup {
  chatRoomList?: Chat[];
}
interface FriendsApp {
  FriendStore?: { friends_list_ready?: boolean; GetOnlineFriendCount?(): number };
  ChatStore?: {
    chat_group_list_ready?: boolean;
    FriendChatStore?: { GetAllChats?(): Chat[] };
    currentChatRoomGroups?: ChatGroup[];
  };
  GetDefaultBrowserContext?(): unknown;
  m_DesktopApp?: { ShowChatUnreadMessages?(context: unknown): void };
}
export interface LauncherContext extends SteamContext {
  downloadsStore?: {
    BIsViewingLocalClient: boolean;
    CurrentViewingRemoteClientID: string;
    CurrentViewingDownloadOverview?: Snapshot;
    QueuedTransfers?: Transfer[];
  };
  g_FriendsUIApp?: FriendsApp;
  SteamClient?: NonNullable<SteamContext["SteamClient"]> & {
    Downloads?: {
      EnableAllDownloads?(on: boolean, client: string): void;
      RemoveFromDownloadList?(id: number, client: string): void;
    };
  };
  MILLENNIUM_API?: NonNullable<SteamContext["MILLENNIUM_API"]> & {
    ConfirmModal?: ComponentType<{
      strTitle: string;
      strDescription: string;
      strOKButtonText: string;
      strCancelButtonText: string;
      onOK: () => void;
    }>;
    showModal?(
      body: ReactNode,
      owner: Window,
      props: { strTitle: string; bNeverPopOut: boolean },
    ): { Close(): void };
  };
}
export const context = () => shared() as LauncherContext;
type Autorun = (fn: () => void) => () => void;
let sdk: LauncherContext["MILLENNIUM_API"], observe: Autorun | undefined;
export function reactive() {
  const next = context().MILLENNIUM_API;
  if (next !== sdk) {
    sdk = next;
    const run = sdk?.findModuleExport?.((v) => {
      if (typeof v !== "function") return false;
      const source = Function.prototype.toString.call(v);
      return (
        source.includes("getDisposer_") &&
        source.includes("requiresObservable") &&
        /(["'`])Autorun\1/.test(source)
      );
    });
    observe = typeof run === "function" ? (run as Autorun) : undefined;
  }
  return observe;
}
export function confirmRemoval(name: string, onOK: () => void) {
  const { showModal, ConfirmModal } = context().MILLENNIUM_API ?? {};
  if (typeof showModal !== "function" || !ConfirmModal) return;
  const strTitle = "Retirar da fila de downloads?";
  return showModal(
    React.createElement(ConfirmModal, {
      strTitle,
      strDescription: name,
      strOKButtonText: "Retirar da fila",
      strCancelButtonText: "Voltar",
      onOK,
    }),
    window,
    { strTitle, bNeverPopOut: true },
  );
}
