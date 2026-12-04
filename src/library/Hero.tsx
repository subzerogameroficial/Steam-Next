import { React } from "../compatibility/contracts";
import {
  actionFor,
  headerArt,
  heroArt,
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
import { type Prefs } from "../settings/preferences";
export function Hero({
  game,
  p,
  label,
  onArt,
  onStep,
  index,
  total,
}: {
  game: Game;
  p: Prefs;
  label: string;
  onArt: (img: HTMLImageElement) => void;
  onStep: (n: number) => void;
  index: number;
  total: number;
}) {
  const details = useDetails(game.id, true);
  const art = heroArt(game.id, details),
    ach = progress(details?.achievements?.nAchieved, details?.achievements?.nTotal) ?? game.progress;
  const primary = actionFor(game),
    date = lastPlayed(game.last),
    time = hours(game.minutes),
    updated = updateLabel(game.status);
  return (
    <section className="sn-hero" aria-label={"Em destaque: " + game.name}>
      <Art
        key={game.id}
        kind="hero"
        name={game.name}
        src={art.hero}
        fallback={headerArt(game.id)}
        eager
        onImage={onArt}
      />
      <div className="sn-hero-shade" />
      <div className="sn-hero-top">
        <span className="sn-hero-source">
          <i />
          {label}
        </span>
        {total > 1 && (
          <div className="sn-pager">
            <span>
              {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
            </span>
            <button title="Destaque anterior" aria-label="Destaque anterior" onClick={() => onStep(-1)}>
              <Icon name="left" size={14} />
            </button>
            <button title="Próximo destaque" aria-label="Próximo destaque" onClick={() => onStep(1)}>
              <Icon name="right" size={14} />
            </button>
          </div>
        )}
      </div>
      <div className="sn-hero-bottom">
        <div className="sn-hero-copy">
          <Art key={"logo" + game.id} kind="logo" src={art.logo} name={game.name} eager />
          <h1>{game.name}</h1>
          <div className="sn-hero-meta">
            {date && (
              <span title="Última sessão">
                <Icon name="recent" size={15} />
                {date}
              </span>
            )}
            {p.stats && time && <span>{time} de jogo</span>}
            {p.stats && ach && (
              <span title="Conquistas desbloqueadas">
                <Icon name="trophy" size={15} />
                {ach.done}/{ach.total}
              </span>
            )}
            {updated && <span>{updated}</span>}
            {!updated && details?.rtLastUpdated && details.rtLastUpdated > 0 ? (
              <span className="sn-updated">
                Atualizado em {lastPlayed(details.rtLastUpdated)?.toLocaleLowerCase("pt-BR")}
              </span>
            ) : null}
          </div>
        </div>
        <div className="sn-hero-actions">
          <button className={primary ? "sn-glass-button" : "sn-primary"} onClick={() => openGame(game.id)}>
            <Icon name="info" size={17} />
            Detalhes
          </button>
          {primary && (
            <button className="sn-primary" onClick={() => navigate(primary.url)}>
              <Icon name={primary.label === "Jogar" ? "play" : "down"} size={17} />
              {primary.label}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
