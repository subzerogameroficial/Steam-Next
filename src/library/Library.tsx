import { React, shared, log } from "../compatibility/contracts";
import {
  actionFor,
  navigate,
  openGame,
  selectGames,
  uninstallAction,
  type Library as Model,
  type Game,
} from "../compatibility/library";
import { getPrefs, subscribe, save } from "../settings/preferences";
import { Settings } from "../settings/Settings";
import { effective } from "../theme/tokens";
import { extract } from "../theme/colors";
import { Sidebar } from "../navigation/Sidebar";
import { Hero } from "./Hero";
import { Insights } from "./Insights";
import { Recent, type MenuRequest } from "./Cards";
import { Grid } from "./Grid";
import { MenuSelect, type MenuSelectGroup } from "../menu/MenuSelect";
import { menuFocus, positionMenu } from "../menu/position";
import { Icon } from "../ui/icons";
import { Boundary } from "../ui/Boundary";
const filters = [
  ["all", "Todos os jogos"],
  ["recent", "Recentemente jogados"],
  ["installed", "Instalados"],
  ["favorites", "Favoritos"],
  ["unplayed", "Não jogados"],
  ["complete", "Conquistas completas"],
  ["multi", "Multiplayer"],
  ["single", "Single-player"],
] as const;
export function Library({
  model,
  ready,
  native,
  refresh,
  initialSearch,
  initialView,
}: {
  model: Model;
  ready: () => void;
  native: () => void;
  refresh: () => void;
  initialSearch: boolean;
  initialView: string;
}) {
  const p = React.useSyncExternalStore(subscribe, getPrefs),
    e = effective(p);
  const [view, setView] = React.useState(initialSearch ? "all" : initialView),
    [query, setQuery] = React.useState(""),
    [sort, setSort] = React.useState("default");
  const [settings, setSettings] = React.useState(false),
    [menu, setMenu] = React.useState<MenuRequest | null>(null),
    [heroIndex, setHeroIndex] = React.useState(0);
  const [notice, setNotice] = React.useState("");
  const port = React.useRef<HTMLDivElement>(null),
    search = React.useRef<HTMLInputElement>(null),
    menuEl = React.useRef<HTMLDivElement>(null),
    art = React.useRef<HTMLImageElement | null>(null);
  React.useLayoutEffect(() => {
    ready();
    if (initialSearch) search.current?.focus();
  }, []);
  function go(id: string) {
    setView(id);
    setQuery("");
    setSort("default");
    setMenu(null);
    port.current?.scrollTo({ top: 0 });
  }
  function focus() {
    go("all");
    requestAnimationFrame(() => search.current?.focus());
  }
  React.useEffect(() => {
    window.addEventListener("steam-next-search", focus);
    return () => window.removeEventListener("steam-next-search", focus);
  }, []);
  React.useLayoutEffect(() => {
    if (!menu) return;
    const element = menuEl.current;
    if (element) positionMenu(element, menu);
    menuEl.current?.querySelector("button")?.focus();
    const off = (ev: Event) => {
      if (!menuEl.current?.contains(ev.target as Node)) setMenu(null);
    };
    const esc = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        setMenu(null);
        menu.trigger.focus();
      }
    };
    const close = () => setMenu(null);
    document.addEventListener("pointerdown", off, true);
    document.addEventListener("keydown", esc);
    window.addEventListener("resize", close);
    port.current?.addEventListener("scroll", close);
    return () => {
      document.removeEventListener("pointerdown", off, true);
      document.removeEventListener("keydown", esc);
      window.removeEventListener("resize", close);
      port.current?.removeEventListener("scroll", close);
    };
  }, [menu]);
  const recent = React.useMemo(() => selectGames(model, "recent", "", "last"), [model]);
  const favorites = React.useMemo(() => selectGames(model, "favorites", "", "last"), [model]);
  const manual = React.useMemo(() => model.games.find((g) => g.id === p.heroId), [model, p.heroId]),
    heroPool =
      p.heroSource === "Seleção manual" && manual
        ? [manual]
        : p.heroSource === "Favoritos" && favorites.length
          ? favorites
          : recent.length
            ? recent
            : model.games;
  const highlights = heroPool.slice(0, 6),
    idx = heroIndex % Math.max(1, highlights.length),
    game = highlights[idx];
  const heroLabel =
    p.heroSource === "Seleção manual" && manual
      ? "Sua seleção"
      : p.heroSource === "Favoritos" && favorites.length
        ? "Dos seus favoritos"
        : recent.length
          ? idx === 0
            ? "Último jogo"
            : "Jogado recentemente"
          : "Da sua biblioteca";
  const syncColor = (img: HTMLImageElement | null) => {
    const el = document.documentElement;
    const color = e.dynamic && img ? extract(img) : undefined;
    if (color) {
      el.style.setProperty("--sn-art", color);
    } else {
      el.style.removeProperty("--sn-art");
    }
  };
  React.useLayoutEffect(() => {
    art.current = null;
    syncColor(null);
    return () => syncColor(null);
  }, [game?.id, view, p.banner]);
  React.useEffect(() => {
    syncColor(art.current);
  }, [e.dynamic, p.accent]);
  const isHome = view === "home" && !query.trim(),
    isCollections = view === "collections" && !query.trim();
  const actual = view === "home" || view === "collections" ? "all" : view;
  const games = React.useMemo(() => selectGames(model, actual, query, sort), [model, actual, query, sort]);
  const title =
    filters.find(([id]) => id === actual)?.[1] ??
    model.collections.find((c) => "collection:" + c.id === view)?.name ??
    model.genres.find((c) => "tag:" + c.id === view)?.name ??
    "Todos os jogos";
  const setFilter = (s: string) => {
    setView(s);
    setSort("default");
    port.current?.scrollTo({ top: 0 });
  };
  const filterGroups = React.useMemo(() => {
    const groups: MenuSelectGroup[] = [{ label: "Biblioteca", options: filters }];
    if (model.collections.length)
      groups.push({ label: "Suas coleções", options: model.collections.map((c) => ["collection:" + c.id, c.name]) });
    if (model.genres.length)
      groups.push({ label: "Gêneros e marcadores", options: model.genres.map((c) => ["tag:" + c.id, c.name]) });
    return groups;
  }, [model]);
  const grid = (
    <section className="sn-section" key="grid">
      <div className="sn-section-head">
        <h2>
          {query ? "Resultados" : title} <small>{games.length}</small>
        </h2>
        <div className="sn-controls">
          <MenuSelect label="Filtrar jogos" glyph="filter" groups={filterGroups} value={actual} onChange={setFilter} />
          <MenuSelect label="Ordenar jogos" value={sort} onChange={setSort} groups={[{ options: [
            ["default", actual === "recent" ? "Mais recentes" : "Nome (A–Z)"],
            ["last", "Última sessão"],
            ["hours", "Mais jogados"],
          ] }]} />
        </div>
      </div>
      {actual === "complete" && (
        <p className="sn-note">Conquistas disponíveis no cache desta sessão da Steam.</p>
      )}
      {games.length ? (
        <Boundary area="Grade" fallback={<button onClick={native}>Abrir a lista tradicional</button>}>
          <Grid
            games={games}
            scroll={port}
            cover={e.cover}
            gap={e.gap}
            stats={p.stats}
            limit={p.limit || p.performance}
            fontSize={p.textSize}
            onMenu={setMenu}
          />
        </Boundary>
      ) : (
        <div className="sn-empty">
          <Icon name={query ? "search" : "grid"} size={26} />
          <h3>{query ? "Nenhum jogo encontrado" : "Nenhum jogo nesta seleção"}</h3>
          {(actual !== "all" || query) && <button onClick={() => go("all")}>Mostrar todos os jogos</button>}
        </div>
      )}
    </section>
  );
  const strip =
    isHome && p.recent ? (
      <Boundary key="recent" area="Recentes">
        <Recent games={recent.slice(0, p.limit ? 6 : 12)} stats={p.stats} onMenu={setMenu} />
      </Boundary>
    ) : null;
  const trigger = (fn: () => void) => {
    try {
      fn();
    } catch (err) {
      log("Ação", err);
      setNotice("A Steam não conseguiu concluir a ação. Abra a página do jogo para tentar novamente.");
    }
    setMenu(null);
  };
  const quick = menu && actionFor(menu.game);
  const uninstall = menu && uninstallAction(menu.game);
  function collectionCard(id: string, name: string, count: number, items: Game[]) {
    return (
      <button key={id} className="sn-collection-card" onClick={() => go(id)}>
        <span className="sn-collection-art">
          {items.slice(0, 3).map((g) =>
            g.cover ? (
              <img
                key={g.id}
                src={g.cover}
                loading="lazy"
                alt=""
                onError={(e) => {
                  e.currentTarget.hidden = true;
                }}
              />
            ) : null,
          )}
        </span>
        <span>
          <strong>{name}</strong>
          <small>
            {count} {count === 1 ? "jogo" : "jogos"}
          </small>
        </span>
        <Icon name="right" size={16} />
      </button>
    );
  }
  return (
    <div className="sn-app">
      <Sidebar
        p={p}
        view={view}
        go={go}
        settings={() => setSettings(true)}
        native={native}
        search={focus}
      />
      <div className="sn-content" ref={port}>
        <div className="sn-inner">
          <header className="sn-heading">
            <div>
              <h2>
                {isHome
                  ? "Sua biblioteca"
                  : isCollections
                    ? "Coleções"
                    : query
                      ? "Pesquisar na biblioteca"
                      : title}
              </h2>
              <span className="sn-heading-sub">
                {model.games.length} jogos · {model.games.filter((g) => g.installed).length} instalados
              </span>
            </div>
            <label className="sn-search">
              <Icon name="search" size={17} />
              <input
                ref={search}
                aria-label="Pesquisar na biblioteca"
                placeholder="Pesquisar jogos"
                type="search"
                value={query}
                onChange={(ev) => {
                  setQuery(ev.target.value);
                  if (ev.target.value) setView("all");
                  port.current?.scrollTo({ top: 0 });
                }}
              />
              <kbd>Ctrl K</kbd>
            </label>
          </header>
          {notice && (
            <div className="sn-notice" role="status">
              {notice}
              <button onClick={() => setNotice("")} aria-label="Fechar aviso">
                <Icon name="close" />
              </button>
            </div>
          )}
          {isHome && game && p.banner && (
            <Boundary area="Banner" key={game.id}>
              <Hero
                game={game}
                p={p}
                label={heroLabel}
                onArt={(img) => {
                  art.current = img;
                  syncColor(img);
                }}
                index={idx}
                total={highlights.length}
                onStep={(n) => setHeroIndex((idx + n + highlights.length) % highlights.length)}
              />
            </Boundary>
          )}
          {isHome && game && p.stats && !e.compact && (
            <Boundary area="Estatísticas">
              <Insights game={game} games={model.games} showRecent={() => go("recent")} />
            </Boundary>
          )}
          {isCollections ? (
            <div className="sn-collections">
              <h3>Coleções inteligentes</h3>
              <div>
                {filters.map(([id, n]) => {
                  const a = selectGames(model, id, "", "default");
                  return collectionCard(id, n, a.length, a);
                })}
              </div>
              {model.collections.length > 0 && (
                <>
                  <h3>Suas coleções</h3>
                  <div>
                    {model.collections.map((c) => {
                      const a = model.games.filter((g) => c.ids.has(g.id));
                      return collectionCard("collection:" + c.id, c.name, a.length, a);
                    })}
                  </div>
                </>
              )}
              {model.genres.length > 0 && (
                <>
                  <h3>Gêneros e marcadores</h3>
                  <div>
                    {model.genres.map((c) => {
                      const a = model.games.filter((g) => g.tags.includes(c.id));
                      return collectionCard("tag:" + c.id, c.name, a.length, a);
                    })}
                  </div>
                </>
              )}
            </div>
          ) : p.order === "Grade primeiro" ? (
            [grid, strip]
          ) : (
            [strip, grid]
          )}
        </div>
      </div>
      {settings && (
        <Boundary area="Configurações" onFailure={() => setSettings(false)}>
          <Settings p={p} games={model.games} close={() => setSettings(false)} />
        </Boundary>
      )}
      {menu && (
        <div
          ref={menuEl}
          className="sn-context sn-menu-surface"
          role="menu"
          aria-label={"Ações de " + menu.game.name}
          onKeyDown={(ev) => {
            menuFocus(ev, [...ev.currentTarget.querySelectorAll("button")]);
            if (ev.key === "Tab") setMenu(null);
          }}
        >
          {quick && (
            <button className="sn-menu-item" role="menuitem" onClick={() => trigger(() => navigate(quick.url))}>
              <Icon name={menu.game.installed ? "play" : "down"} size={16} />
              {quick.label}
            </button>
          )}
          <button className="sn-menu-item" role="menuitem" onClick={() => trigger(() => openGame(menu.game.id))}>
            <Icon name="info" size={16} />
            Página do jogo
          </button>
          {shared().collectionStore?.SetAppsAsFavorite && menu.game.favorite !== undefined && (
            <button className="sn-menu-item"
              role="menuitem"
              onClick={() =>
                trigger(() => {
                  shared().collectionStore!.SetAppsAsFavorite!([menu.game.id], !menu.game.favorite);
                  refresh();
                })
              }
            >
              <Icon name="star" size={16} />
              {menu.game.favorite ? "Remover dos favoritos" : "Adicionar aos favoritos"}
            </button>
          )}
          <button className="sn-menu-item"
            role="menuitem"
            onClick={() =>
              trigger(() => {
                save({ heroSource: "Seleção manual", heroId: menu.game.id });
                setHeroIndex(0);
                go("home");
              })
            }
          >
            <Icon name="pin" size={16} />
            Destacar no início
          </button>
          {uninstall && (
            <button className="sn-menu-item sn-menu-danger" role="menuitem" onClick={() => trigger(uninstall)}>
              <Icon name="trash" size={15} />
              Desinstalar
            </button>
          )}
        </div>
      )}
    </div>
  );
}
