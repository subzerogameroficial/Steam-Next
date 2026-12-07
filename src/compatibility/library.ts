import { log, shared, type Achievement, type Overview, type Details } from "./contracts";

export interface Game {
  id: number;
  name: string;
  search: string;
  minutes?: number;
  fortnight?: number;
  last?: number;
  installed?: boolean;
  status?: number;
  favorite?: boolean;
  tags: number[];
  single?: boolean;
  multi?: boolean;
  progress?: Achievement;
  cover?: string;
  header?: string;
}
export interface Library {
  games: Game[];
  collections: { id: string; name: string; ids: Set<number> }[];
  genres: { id: number; name: string }[];
}
export const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR")
    .trim();
const nonnegative = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0;
export function progress(done: unknown, total: unknown): Achievement | undefined {
  if (nonnegative(done) && nonnegative(total) && total > 0 && done <= total) return { done, total };
}
// Somente o serviço de imagens local da Steam. O cliente já conhece os nomes com hash.
export function localArt(id: number, candidates: (string | null | undefined)[], file?: string) {
  if (!Number.isSafeInteger(id) || id <= 0) return;
  const base = "https://steamloopback.host",
    prefix = "/assets/" + id + "/";
  const list = [...candidates];
  if (file && /^[\w./-]+$/.test(file) && !file.includes("..")) list.push(prefix + file);
  for (const item of list) {
    if (!item) continue;
    try {
      const url = new URL(item, base);
      if (url.origin === base && url.pathname.startsWith(prefix) && !url.username && !url.password)
        return url.href;
    } catch {
      /* Próximo recurso fornecido pela Steam. */
    }
  }
}
const byName = new Intl.Collator("pt-BR", { sensitivity: "base", numeric: true });
const genreIds = new Set([
  19, 21, 122, 9, 599, 699, 701, 1664, 1625, 1773, 1774, 1667, 4182, 3839, 4004, 1708, 1684, 4305, 492, 597,
]);
export function fromOverview(app: Overview): Game {
  const s = shared(),
    info = s.appDetailsStore,
    store = s.appStore,
    id = app.appid;
  const p = app.local_per_client_data,
    a = info?.m_mapAppData?.get(id)?.details?.achievements;
  const cached = s.appAchievementProgressCache?.m_achievementProgress?.mapCache?.get(id);
  return {
    id,
    name: app.display_name,
    search: normalize(app.display_name),
    minutes: nonnegative(app.minutes_playtime_forever) ? app.minutes_playtime_forever : undefined,
    fortnight: nonnegative(app.minutes_playtime_last_two_weeks)
      ? app.minutes_playtime_last_two_weeks
      : undefined,
    last: nonnegative(app.rt_last_time_played) ? app.rt_last_time_played : undefined,
    installed: p ? Boolean(p.installed) : undefined,
    status: p?.display_status,
    favorite: s.collectionStore?.BIsFavorite ? Boolean(s.collectionStore.BIsFavorite(id)) : undefined,
    tags: Array.from(app.GetStoreTags?.() ?? []),
    single: app.BHasStoreCategory?.(2),
    multi: app.BHasStoreCategory?.(1),
    progress: progress(a?.nAchieved, a?.nTotal) ?? progress(cached?.unlocked, cached?.total),
    cover: localArt(
      id,
      store?.GetCachedVerticalCapsuleURL?.(app) ?? [],
      app.library_capsule_filename || "library_600x900.jpg",
    ),
  };
}
export function readLibrary(): Library | null {
  const { collectionStore: c, appStore } = shared();
  const source = c?.allGamesCollection?.visibleApps;
  if (!Array.isArray(source) || typeof appStore?.GetAppOverviewByAppID !== "function") return null;
  const games: Game[] = [];
  for (const a of source)
    if (
      (a.app_type === 1 || a.app_type === 8) &&
      Number.isSafeInteger(a.appid) &&
      a.appid > 0 &&
      a.display_name
    ) {
      try {
        games.push(fromOverview(a));
      } catch (e) {
        log("Título " + a.appid, e);
      }
    }
  if (source.length && !games.length && source.some((a) => a.app_type === 1)) return null;
  games.sort((a, b) => byName.compare(a.name, b.name));
  const collections = (c?.userCollections ?? [])
    .filter((x) => x.id !== "favorite" && x.id !== "hidden" && Array.isArray(x.visibleApps))
    .map((x) => ({ id: x.id, name: x.displayName, ids: new Set(x.visibleApps.map((a) => a.appid)) }));
  const labels = appStore.m_mapStoreTagLocalization ?? {};
  const present = new Set(games.flatMap((g) => g.tags));
  const genres = [...genreIds]
    .filter((id) => present.has(id) && typeof labels[id] === "string")
    .map((id) => ({ id, name: labels[id] }))
    .sort((a, b) => byName.compare(a.name, b.name));
  return { games, collections, genres };
}
export function headerArt(id: number) {
  const s = shared(),
    a = s.appStore?.GetAppOverviewByAppID(id);
  return a ? localArt(id, s.appDetailsStore?.GetHeaderImages?.(a) ?? [], "header.jpg") : undefined;
}
export function heroArt(id: number, details?: Details | null) {
  const s = shared(),
    a = s.appStore?.GetAppOverviewByAppID(id),
    ds = s.appDetailsStore;
  if (!a) return {};
  return {
    hero: localArt(
      id,
      ds?.GetHeroImages?.(a).rgHeroImages ?? [],
      details?.libraryAssets?.strHeroImage || "library_hero.jpg",
    ),
    logo: localArt(
      id,
      ds?.GetLogoImages?.(a).rgLogoImages ?? [],
      details?.libraryAssets?.strLogoImage || "logo.png",
    ),
  };
}
export function actionFor(game: Game) {
  if (game.status === 11 && game.installed === true)
    return { label: "Jogar", url: "steam://run/" + game.id } as const;
  if (game.status === 9 && game.installed !== true)
    return { label: "Instalar", url: "steam://install/" + game.id } as const;
  if (game.status !== undefined && [3, 6, 7, 18, 19, 20, 22, 23, 24].includes(game.status))
    return { label: "Ver downloads", url: "steam://open/downloads" } as const;
}
export function updateLabel(status?: number) {
  return status !== undefined
    ? (
        {
          6: "Atualizando",
          18: "Atualização pausada",
          19: "Atualização na fila",
          20: "Atualização disponível",
          39: "Falha na atualização",
        } as Record<number, string>
      )[status]
    : undefined;
}
export function navigate(url: string) {
  const api = shared().SteamClient?.URL;
  if (
    !/^(?:steam:\/\/(?:run|install)\/[1-9]\d*|steam:\/\/nav\/games\/details\/[1-9]\d*|steam:\/\/open\/(?:downloads|friends|library)|steam:\/\/settings\/interface)$/.test(
      url,
    )
  )
    throw Error("Destino inválido");
  if (api?.ExecuteSteamURL) api.ExecuteSteamURL(url);
  else window.location.href = url;
}
export const openGame = (id: number) => navigate("steam://nav/games/details/" + id);

type UninstallDialog = (
  appIds: number[],
  owner: Window,
  confirmPassword: boolean,
  clientId: string,
) => void;
const uninstallDialogs = new WeakMap<
  NonNullable<ReturnType<typeof shared>["MILLENNIUM_API"]>,
  UninstallDialog | null
>();

function nativeUninstallDialog(sdk: ReturnType<typeof shared>["MILLENNIUM_API"]) {
  if (!sdk?.findModuleExport) return;
  if (!uninstallDialogs.has(sdk)) {
    // O menu nativo chama esse diálogo antes de executar o assistente de remoção.
    const found = sdk.findModuleExport((value) => {
      if (typeof value !== "function" || value.length !== 4) return false;
      const source = Function.prototype.toString.call(value);
      return source.includes("ShowUninstallDialog()") && source.includes("#UninstallDialog_Title");
    });
    uninstallDialogs.set(sdk, typeof found === "function" ? (found as UninstallDialog) : null);
  }
  return uninstallDialogs.get(sdk);
}

export function uninstallAction(game: Game) {
  if (game.installed !== true || !Number.isSafeInteger(game.id) || game.id <= 0) return;
  const { MILLENNIUM_API, appStore } = shared();
  const local = appStore?.GetAppOverviewByAppID(game.id)?.local_per_client_data;
  if (!local?.installed || typeof local.clientid !== "string" || !local.clientid) return;
  const dialog = nativeUninstallDialog(MILLENNIUM_API);
  if (!dialog) return;
  const id = game.id,
    clientId = local.clientid;

  return () => {
    const current = appStore?.GetAppOverviewByAppID(id)?.local_per_client_data;
    if (!current?.installed || current.clientid !== clientId) throw Error("Instalação local indisponível");
    dialog([id], window, false, clientId);
  };
}

const num = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
const fmt = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", year: "numeric" });
export const hours = (minutes?: number) =>
  minutes === undefined
    ? undefined
    : minutes > 0 && minutes < 60
      ? num.format(minutes) + " min"
      : num.format(minutes / 60) + " h";
export function lastPlayed(t?: number) {
  if (!t) return;
  const date = new Date(t * 1000),
    now = new Date();
  if (date.toDateString() === now.toDateString()) return "Hoje";
  now.setDate(now.getDate() - 1);
  return date.toDateString() === now.toDateString() ? "Ontem" : fmt.format(date);
}
export type Filter =
  | "all"
  | "recent"
  | "installed"
  | "favorites"
  | "unplayed"
  | "complete"
  | "multi"
  | "single"
  | string;
export function selectGames(library: Library, filter: Filter, query: string, sorting: string) {
  const q = normalize(query),
    collection = filter.startsWith("collection:")
      ? library.collections.find((c) => c.id === filter.slice(11))
      : undefined;
  const list = library.games.filter(
    (g) =>
      g.search.includes(q) &&
      (filter === "all" ||
        (filter === "recent" && !!g.last) ||
        (filter === "installed" && g.installed) ||
        (filter === "favorites" && g.favorite) ||
        (filter === "unplayed" && g.minutes === 0) ||
        (filter === "complete" && g.progress && g.progress.done === g.progress.total) ||
        (filter === "multi" && g.multi) ||
        (filter === "single" && g.single) ||
        (filter.startsWith("tag:") && g.tags.includes(Number(filter.slice(4)))) ||
        collection?.ids.has(g.id)),
  );
  if (sorting === "last" || (filter === "recent" && sorting === "default"))
    return list.sort((a, b) => (b.last ?? 0) - (a.last ?? 0));
  if (sorting === "hours") return list.sort((a, b) => (b.minutes ?? -1) - (a.minutes ?? -1));
  return list;
}
