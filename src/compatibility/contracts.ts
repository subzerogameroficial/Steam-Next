import type * as ReactType from "react";

export interface Overview {
  appid: number;
  app_type: number;
  display_name: string;
  minutes_playtime_forever?: number;
  minutes_playtime_last_two_weeks?: number;
  rt_last_time_played?: number;
  library_capsule_filename?: string;
  local_per_client_data?: { installed?: boolean; display_status?: number; clientid?: string };
  GetStoreTags?(): Set<number>;
  BHasStoreCategory?(id: number): boolean;
}
export interface Achievement {
  done: number;
  total: number;
}
export interface Details {
  achievements?: {
    nAchieved?: number;
    nTotal?: number;
    vecHighlight?: { bAchieved: boolean; strName: string; rtUnlocked: number }[];
  };
  rtLastUpdated?: number;
  libraryAssets?: { strHeroImage?: string; strLogoImage?: string };
}
interface Collection {
  id: string;
  displayName: string;
  visibleApps: Overview[];
  apps?: { has(id: number): boolean };
}
export interface SteamContext {
  SP_REACT?: typeof ReactType;
  SP_REACTDOM?: { createRoot(el: Element): { render(node: ReactType.ReactNode): void; unmount(): void } };
  SteamClient?: { URL?: { ExecuteSteamURL(url: string): void } };
  MILLENNIUM_API?: { findModuleExport?(predicate: (value: unknown) => boolean): unknown };
  collectionStore?: {
    allGamesCollection?: Collection;
    userCollections?: Collection[];
    BIsFavorite?(id: number): boolean;
    SetAppsAsFavorite?(ids: number[], value: boolean): void;
  };
  appStore?: {
    GetAppOverviewByAppID(id: number): Overview | undefined;
    GetCachedVerticalCapsuleURL?(app: Overview): string[];
    m_mapStoreTagLocalization?: Record<number, string>;
  };
  appDetailsStore?: {
    m_mapAppData?: { get(id: number): { details?: Details } | undefined };
    GetAppDetails(id: number): Details | null;
    RegisterForAppData?(id: number, fn: (d: Details | null) => void): { unregister(): void };
    GetHeroImages?(a: Overview): { rgHeroImages: string[] };
    GetLogoImages?(a: Overview): { rgLogoImages: string[] };
    GetHeaderImages?(a: Overview): string[];
  };
  appAchievementProgressCache?: {
    m_achievementProgress?: {
      mapCache?: { get(id: number): { unlocked: number; total: number } | undefined };
    };
  };
}
export function shared(): SteamContext {
  try {
    return (window.opener || window) as SteamContext;
  } catch {
    return {};
  }
}
export function log(module: string, error: unknown) {
  console.warn("[Steam Next]", module, error instanceof Error ? error.message : String(error));
}
export const React = shared().SP_REACT as typeof ReactType;
