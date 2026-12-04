import { React } from "../compatibility/contracts";
import { navigate } from "../compatibility/library";
import { save, type Prefs } from "../settings/preferences";
import { Icon, type IconName } from "../ui/icons";

export const sections = [
  ["home", "Início", "home"],
  ["all", "Biblioteca", "grid"],
  ["recent", "Recentes", "recent"],
  ["favorites", "Favoritos", "star"],
  ["installed", "Instalados", "drive"],
  ["collections", "Coleções", "stack"],
] as const;
export function Sidebar({
  p,
  view,
  go,
  settings,
  native,
  search,
}: {
  p: Prefs;
  view: string;
  go: (v: string) => void;
  settings: () => void;
  native: () => void;
  search: () => void;
}) {
  const ref = React.useRef<HTMLElement>(null),
    drag = React.useRef<{ x: number; width: number } | null>(null);
  const button = (name: string, icon: IconName, fn: () => void, selected = false) => (
    <button
      key={name}
      className={"sn-rail-btn" + (selected ? " current" : "")}
      title={name}
      aria-label={name}
      aria-current={selected ? "page" : undefined}
      onClick={fn}
    >
      <Icon name={icon} />
      <span>{name}</span>
    </button>
  );
  return (
    <aside
      ref={ref}
      aria-label="Menu da biblioteca"
      className="sn-rail"
      data-compact={p.rail === "Compacto"}
      data-auto={p.autoHide}
      data-icons={p.icons}
    >
      <button
        className="sn-rail-toggle"
        title="Alternar largura do menu"
        aria-label="Alternar largura do menu"
        aria-expanded={p.rail !== "Compacto"}
        onClick={() => save({ rail: p.rail === "Compacto" ? "Expandido" : "Compacto" })}
      >
        <Icon name="chevrons" size={14} />
      </button>
      <div className="sn-rail-nav">
        {button("Pesquisar", "search", search)}
        <div className="sn-rule" />
        {sections
          .filter(([v]) => v !== "collections" || p.collections)
          .map(([id, name, i]) => button(name, i, () => go(id), view === id))}
        <div className="sn-rule" />
        {button("Downloads", "down", () => navigate("steam://open/downloads"))}
        {button("Amigos", "friends", () => navigate("steam://open/friends"))}
      </div>
      <div className="sn-rail-foot">
        {button("Lista tradicional", "list", native)}
        {button("Configurações", "settings", settings)}
      </div>
      {p.rail === "Expandido" && !p.autoHide && (
        <div
          className="sn-resize"
          role="separator"
          aria-label="Largura do menu"
          aria-orientation="vertical"
          tabIndex={0}
          aria-valuenow={p.railWidth}
          aria-valuemin={152}
          aria-valuemax={300}
          onPointerDown={(e) => {
            drag.current = { x: e.clientX, width: p.railWidth };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const s = drag.current;
            if (s)
              ref.current?.style.setProperty(
                "--sn-rail",
                Math.min(300, Math.max(152, s.width + e.clientX - s.x)) + "px",
              );
          }}
          onPointerUp={(e) => {
            const s = drag.current;
            if (s) save({ railWidth: s.width + e.clientX - s.x });
            drag.current = null;
            ref.current?.style.removeProperty("--sn-rail");
          }}
          onPointerCancel={() => {
            drag.current = null;
            ref.current?.style.removeProperty("--sn-rail");
          }}
          onKeyDown={(e) => {
            if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
              e.preventDefault();
              save({ railWidth: p.railWidth + (e.key === "ArrowLeft" ? -8 : 8) });
            }
          }}
        />
      )}
    </aside>
  );
}
