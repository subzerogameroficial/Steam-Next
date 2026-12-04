import { React } from "../compatibility/contracts";
import { hours, openGame, progress, type Game } from "../compatibility/library";
import { useDetails } from "./details";
import { Icon } from "../ui/icons";

// Contagem de títulos por data da última sessão conhecida. Cada jogo conta em um único dia.
export function lastSessionDays(games: Game[], today: Date, days = 28) {
  const dates = Array.from(
    { length: days },
    (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - days + 1 + i),
  );
  const index = new Map(dates.map((date, i) => [date.toDateString(), i])),
    counts = dates.map(() => 0);
  for (const game of games) {
    if (!game.last) continue;
    const i = index.get(new Date(game.last * 1000).toDateString());
    if (i !== undefined) counts[i]++;
  }
  return dates.map((date, i) => ({ date, count: counts[i] }));
}
const shortDate = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" });
export function Insights({ game, games, showRecent }: { game: Game; games: Game[]; showRecent: () => void }) {
  const details = useDetails(game.id, true),
    a = details?.achievements;
  const ach = progress(a?.nAchieved, a?.nTotal) ?? game.progress;
  const earned = a?.vecHighlight
    ?.filter((x) => x.bAchieved && x.strName && x.rtUnlocked > 0)
    .sort((x, y) => y.rtUnlocked - x.rtUnlocked)[0];
  const ranked = React.useMemo(
    () => games.filter((g) => g.fortnight && g.fortnight > 0).sort((a, b) => b.fortnight! - a.fortnight!),
    [games],
  );
  const days = React.useMemo(() => lastSessionDays(games, new Date()), [games]),
    total = days.reduce((n, d) => n + d.count, 0);
  return (
    <section className="sn-insights" aria-label="Estatísticas da biblioteca">
      {ach && (
        <article>
          <div className="sn-insight-head">
            <h3>Conquistas</h3>
            <button
              title={"Ver conquistas na página de " + game.name}
              aria-label={"Ver página de " + game.name}
              onClick={() => openGame(game.id)}
            >
              <Icon name="right" size={14} />
            </button>
          </div>
          <div className="sn-ach-line">
            <strong>
              {ach.done}
              <small> / {ach.total}</small>
            </strong>
            <span>{Math.round((100 * ach.done) / ach.total)}%</span>
          </div>
          <progress aria-label="Conquistas desbloqueadas" max={ach.total} value={ach.done} />
          <small className="sn-insight-detail">{earned ? earned.strName : game.name}</small>
        </article>
      )}
      {ranked.length > 0 && (
        <article>
          <div className="sn-insight-head">
            <h3>Tempo de jogo</h3>
            <span>14 dias</span>
          </div>
          <div className="sn-ranking">
            {ranked.slice(0, 3).map((g) => (
              <button key={g.id} title={g.name} onClick={() => openGame(g.id)}>
                <span>{g.name}</span>
                <b>{hours(g.fortnight)}</b>
              </button>
            ))}
          </div>
        </article>
      )}
      <article>
        <div className="sn-insight-head">
          <h3>Últimas sessões</h3>
          <button title="Ver jogos recentes" aria-label="Ver jogos recentes" onClick={showRecent}>
            <Icon name="right" size={14} />
          </button>
        </div>
        <div className="sn-days" aria-label="Jogos por data da última sessão">
          {days.map((day) => (
            <span
              key={day.date.getTime()}
              data-level={Math.min(day.count, 3)}
              title={shortDate.format(day.date) + " · " + day.count + (day.count === 1 ? " jogo" : " jogos")}
            />
          ))}
        </div>
        <small className="sn-insight-detail">
          {total} {total === 1 ? "jogo com última sessão" : "jogos com última sessão"} nos últimos 28 dias
        </small>
      </article>
    </section>
  );
}
