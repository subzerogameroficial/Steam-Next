import { React } from "../compatibility/contracts";
import {
  actionFor,
  headerArt,
  hours,
  lastPlayed,
  navigate,
  openGame,
  progress,
  updateLabel,
  type Game,
} from "../compatibility/library";
import { useDetails } from "./details";
import { Art } from "../ui/art";
import { Icon } from "../ui/icons";
export interface MenuRequest {
  game: Game;
  x: number;
  y: number;
  trigger: HTMLElement;
}
export function GameCard({
  g,
  recent = false,
  stats,
  onMenu,
}: {
  g: Game;
  recent?: boolean;
  stats: boolean;
  onMenu: (r: MenuRequest) => void;
}) {
  const [inspect, setInspect] = React.useState(false);
  const details = useDetails(g.id, stats && inspect);
  const ach = progress(details?.achievements?.nAchieved, details?.achievements?.nTotal) ?? g.progress;
  const date = lastPlayed(g.last),
    played = hours(g.minutes),
    update = updateLabel(g.status),
    primary = actionFor(g);
  const install =
    update ?? (g.installed === undefined ? undefined : g.installed ? "Instalado" : "Na biblioteca");
  function menu(el: HTMLElement, x: number, y: number) {
    onMenu({ game: g, x, y, trigger: el });
  }
  return (
    <article
      className={"sn-card" + (recent ? " sn-recent-card" : "")}
      onFocus={() => setInspect(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setInspect(false);
      }}
      onMouseEnter={() => setInspect(true)}
      onMouseLeave={() => setInspect(false)}
      onContextMenu={(e) => {
        e.preventDefault();
        const btn = e.currentTarget.querySelector<HTMLButtonElement>(".sn-cover-button")!;
        menu(btn, e.clientX, e.clientY);
      }}
    >
      <div className="sn-card-image">
        <button
          className="sn-cover-button"
          title={"Ver " + g.name}
          aria-label={"Ver detalhes de " + g.name}
          onClick={() => openGame(g.id)}
        >
          <Art
            src={recent ? headerArt(g.id) : g.cover}
            fallback={recent ? g.cover : undefined}
            name={g.name}
            kind={recent ? "header" : "cover"}
          />
        </button>
        {g.favorite && (
          <span className="sn-star" title="Favorito">
            <Icon name="star" size={13} />
          </span>
        )}
        <button
          className="sn-card-menu"
          aria-label={"Ações de " + g.name}
          title="Ações"
          aria-haspopup="menu"
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            menu(e.currentTarget, r.right, r.bottom);
          }}
        >
          <Icon name="more" size={16} />
        </button>
        {recent && primary && (
          <button
            className="sn-card-quick"
            title={primary.label + " · " + g.name}
            aria-label={primary.label + " " + g.name}
            onClick={() => navigate(primary.url)}
          >
            <Icon name={primary.label === "Jogar" ? "play" : "down"} size={12} />
          </button>
        )}
      </div>
      <button className="sn-card-name" title={g.name} onClick={() => openGame(g.id)}>
        {g.name}
      </button>
      <div className="sn-card-meta">
        {install && (
          <span title={install}>
            <i className={update ? "update" : g.installed ? "installed" : "cloud"} />
            {install}
          </span>
        )}
        {stats && played && <span>{played}</span>}
      </div>
      {recent && date && <small className="sn-card-date">{date}</small>}
      {stats && ach && (
        <div className="sn-card-progress" title={ach.done + " de " + ach.total + " conquistas"}>
          <progress value={ach.done} max={ach.total} />
          <span>{Math.round((100 * ach.done) / ach.total)}%</span>
        </div>
      )}
    </article>
  );
}
export function Recent({
  games,
  stats,
  onMenu,
}: {
  games: Game[];
  stats: boolean;
  onMenu: (r: MenuRequest) => void;
}) {
  const track = React.useRef<HTMLDivElement>(null);
  const [edges, setEdges] = React.useState([true, false]);
  const measure = () => {
    const e = track.current;
    if (e) setEdges([e.scrollLeft <= 2, e.scrollLeft + e.clientWidth >= e.scrollWidth - 3]);
  };
  React.useLayoutEffect(() => {
    const e = track.current;
    if (!e) return;
    const ro = new ResizeObserver(measure);
    ro.observe(e);
    measure();
    return () => ro.disconnect();
  }, [games.length]);
  const scroll = (n: number) => {
    const e = track.current;
    if (e)
      e.scrollBy({
        left: n * Math.max(160, e.clientWidth * 0.8),
        behavior:
          getComputedStyle(e).getPropertyValue("--sn-duration").trim() === "0ms" ||
          matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
      });
  };
  if (!games.length) return null;
  return (
    <section className="sn-section">
      <div className="sn-section-head">
        <h2>Continuar jogando</h2>
        <div className="sn-arrows">
          <button
            title="Jogos anteriores"
            aria-label="Jogos anteriores"
            disabled={edges[0]}
            onClick={() => scroll(-1)}
          >
            <Icon name="left" size={15} />
          </button>
          <button
            title="Próximos jogos"
            aria-label="Próximos jogos"
            disabled={edges[1]}
            onClick={() => scroll(1)}
          >
            <Icon name="right" size={15} />
          </button>
        </div>
      </div>
      <div className="sn-strip" ref={track} onScroll={measure}>
        {games.map((g) => (
          <GameCard key={g.id} g={g} recent stats={stats} onMenu={onMenu} />
        ))}
      </div>
    </section>
  );
}
