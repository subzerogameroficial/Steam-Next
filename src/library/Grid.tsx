import { React } from "../compatibility/contracts";
import type { Game } from "../compatibility/library";
import { GameCard, type MenuRequest } from "./Cards";
export function gridWindow(
  count: number,
  width: number,
  top: number,
  height: number,
  cover: number,
  gap: number,
  metadata: number,
  overscan = 2,
) {
  const columns = Math.max(1, Math.floor((width + gap) / (cover + gap)));
  const stride = Math.ceil(((width - (columns - 1) * gap) / columns) * 1.5) + metadata + gap;
  const rows = Math.ceil(count / columns);
  const start = Math.max(0, Math.min(rows - 1, Math.floor(top / stride) - overscan));
  const end = Math.min(rows, Math.max(start + 1, Math.ceil((top + height) / stride) + overscan));
  return { columns, stride, start, end, total: Math.max(0, rows * stride - gap) };
}
export function Grid({
  games,
  scroll,
  cover,
  gap,
  stats,
  limit,
  fontSize,
  onMenu,
}: {
  games: Game[];
  scroll: React.RefObject<HTMLDivElement | null>;
  cover: number;
  gap: number;
  stats: boolean;
  limit: boolean;
  fontSize: number;
  onMenu: (r: MenuRequest) => void;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const metadata = Math.ceil(fontSize * 4.6),
    overscan = limit ? 1 : 2;
  const [m, setMetrics] = React.useState(() =>
    gridWindow(games.length, 800, 0, 540, cover, gap, metadata, overscan),
  );
  // O ref da área rolável pertence ao pai. Ele já está ligado no efeito passivo.
  React.useEffect(() => {
    const el = ref.current,
      port = scroll.current;
    if (!el || !port) return;
    let raf = 0;
    const read = () => {
      raf = 0;
      const a = el.getBoundingClientRect(),
        b = port.getBoundingClientRect();
      const n = gridWindow(
        games.length,
        el.clientWidth,
        b.top - a.top,
        port.clientHeight,
        cover,
        gap,
        metadata,
        overscan,
      );
      setMetrics((v) =>
        v.columns === n.columns &&
        v.stride === n.stride &&
        v.start === n.start &&
        v.end === n.end &&
        v.total === n.total
          ? v
          : n,
      );
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    const ro = new ResizeObserver(schedule);
    ro.observe(el);
    ro.observe(port);
    if (el.parentElement?.parentElement) ro.observe(el.parentElement.parentElement);
    port.addEventListener("scroll", schedule, { passive: true });
    read();
    return () => {
      ro.disconnect();
      port.removeEventListener("scroll", schedule);
      cancelAnimationFrame(raf);
    };
  }, [scroll, games.length, cover, gap, metadata, overscan]);
  function onKey(e: React.KeyboardEvent) {
    const target = e.target as HTMLElement;
    if (!target.classList.contains("sn-cover-button")) return;
    const idx = Number(target.closest<HTMLElement>("[data-index]")?.dataset.index);
    const shifts: Record<string, number> = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowDown: m.columns,
      ArrowUp: -m.columns,
    };
    if (!(e.key in shifts)) return;
    e.preventDefault();
    const next = Math.max(0, Math.min(games.length - 1, idx + shifts[e.key]));
    const row = Math.floor(next / m.columns);
    if (row < m.start || row >= m.end)
      scroll.current?.scrollBy(0, (row - Math.floor(idx / m.columns)) * m.stride);
    const focus = () =>
      ref.current?.querySelector<HTMLButtonElement>('[data-index="' + next + '"] .sn-cover-button')?.focus();
    requestAnimationFrame(() => requestAnimationFrame(focus));
  }
  return (
    <div
      className="sn-grid-window"
      ref={ref}
      role="list"
      aria-label="Jogos"
      style={{ height: m.total }}
      onKeyDown={onKey}
    >
      <div
        className="sn-grid"
        style={{
          transform: "translateY(" + m.start * m.stride + "px)",
          gridTemplateColumns: "repeat(" + m.columns + ",minmax(0,1fr))",
          gridAutoRows: m.stride - gap,
          gap,
        }}
      >
        {games.slice(m.start * m.columns, m.end * m.columns).map((g, i) => (
          <div
            key={g.id}
            data-index={i + m.start * m.columns}
            role="listitem"
            aria-posinset={i + m.start * m.columns + 1}
            aria-setsize={games.length}
          >
            <GameCard g={g} stats={stats} onMenu={onMenu} />
          </div>
        ))}
      </div>
    </div>
  );
}
