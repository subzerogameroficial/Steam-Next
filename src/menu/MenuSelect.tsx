import { React } from "../compatibility/contracts";
import { Icon, type IconName } from "../ui/icons";
import { menuFocus, positionMenu } from "./position";
const compareOption = new Intl.Collator("pt-BR", { sensitivity: "base" })
  .compare;

const optionIcons = new Map<string, IconName>([
  ["all", "grid"], ["recent", "recent"], ["installed", "drive"],
  ["favorites", "star"], ["unplayed", "play"], ["complete", "trophy"],
  ["multi", "friends"], ["single", "user"], ["default", "list"],
  ["last", "calendar"], ["hours", "recent"], ["Modern Library", "grid"],
  ["Cinematic Mode", "screen"], ["Compact Mode", "list"], ["OLED Black", "moon"],
]);

function optionIcon(key: string, glyph?: IconName): IconName {
  if (key.startsWith("collection:")) return "stack";
  if (key.startsWith("tag:")) return "filter";
  return optionIcons.get(key) ?? glyph ?? "settings";
}

export type MenuSelectGroup = {
  label?: string;
  options: readonly (readonly [string, string])[];
};

export function MenuSelect({
  id: triggerId,
  label,
  glyph,
  groups,
  value,
  onChange,
}: {
  label: string;
  glyph?: IconName;
  id?: string;
  groups: MenuSelectGroup[];
  value: string;
  onChange: (value: string) => void;
}) {
  const trigger = React.useRef<HTMLButtonElement>(null);
  const panel = React.useRef<HTMLDivElement>(null);
  const search = React.useRef({ time: 0, text: "" });
  const id = React.useId();
  const title =
    groups
      .flatMap((group) => group.options)
      .find(([key]) => key === value)?.[1] ?? label;

  function open() {
    const menu = panel.current,
      source = trigger.current;
    if (!menu || !source) return;
    if (menu.matches(":popover-open")) {
      menu.hidePopover();
      return;
    }
    menu.style.maxHeight = "";
    search.current.text = "";
    menu.showPopover();
    positionMenu(menu, source.getBoundingClientRect());
    (
      menu.querySelector<HTMLButtonElement>('[aria-selected="true"]') ??
      menu.querySelector<HTMLButtonElement>("button")
    )?.focus();
  }
  React.useEffect(() => {
    const menu = panel.current,
      source = trigger.current;
    if (!menu || !source) return;
    const sync = () =>
      source.setAttribute(
        "aria-expanded",
        String(menu.matches(":popover-open")),
      );
    const dismiss = (event: Event) => {
      if (menu.matches(":popover-open") && !event.composedPath().includes(menu))
        menu.hidePopover();
    };
    menu.addEventListener("toggle", sync);
    window.addEventListener("resize", dismiss);
    window.addEventListener("scroll", dismiss, true);
    return () => {
      menu.removeEventListener("toggle", sync);
      window.removeEventListener("resize", dismiss);
      window.removeEventListener("scroll", dismiss, true);
    };
  }, []);
  return (
    <>
      <button
        ref={trigger}
        id={triggerId}
        type="button"
        className="sn-select-trigger"
        aria-label={label + ": " + title}
        aria-haspopup="listbox"
        aria-controls={id}
        aria-expanded="false"
        onClick={open}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            if (!panel.current?.matches(":popover-open")) open();
          }
        }}
      >
        {glyph && <Icon name={glyph} size={14} />}
        <span>{title}</span>
        <span className="sn-select-caret">
          <Icon name="right" size={13} />
        </span>
      </button>
      <div
        ref={panel}
        id={id}
        popover="auto"
        role="listbox"
        aria-label={label}
        className="sn-select-panel sn-menu-surface"
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            event.currentTarget.hidePopover();
            trigger.current?.focus();
            return;
          }
          if (
            (event.key === "Enter" || event.key === " ") &&
            event.target instanceof HTMLButtonElement
          ) {
            event.preventDefault();
            event.target.click();
            return;
          }
          if (event.key === "Tab") {
            const menu = event.currentTarget;
            requestAnimationFrame(() => {
              if (
                menu.matches(":popover-open") &&
                !menu.contains(document.activeElement)
              )
                menu.hidePopover();
            });
            return;
          }
          const options = Array.from(
            event.currentTarget.querySelectorAll("button"),
          );
          if (
            event.key.length === 1 &&
            !event.ctrlKey &&
            !event.altKey &&
            !event.metaKey
          ) {
            const now = performance.now();
            const typed = search.current;
            typed.text = (now - typed.time < 650 ? typed.text : "") + event.key;
            typed.time = now;
            const next = options.find(
              (option) =>
                compareOption(
                  option.textContent?.trim().slice(0, typed.text.length) ?? "",
                  typed.text,
                ) === 0,
            );
            if (next) {
              event.preventDefault();
              next.focus();
            }
            return;
          }
          menuFocus(event, options);
        }}
      >
        {groups.map((group) => (
          <div
            role="group"
            aria-label={group.label ?? label}
            key={group.label ?? label}
          >
            {group.label && (
              <div className="sn-select-label" aria-hidden="true">
                {group.label}
              </div>
            )}
            {group.options.map(([key, text]) => (
              <button
                key={key}
                className="sn-menu-item"
                type="button"
                role="option"
                tabIndex={key === value ? 0 : -1}
                aria-selected={key === value}
                onClick={() => {
                  panel.current?.hidePopover();
                  onChange(key);
                  trigger.current?.focus();
                }}
              >
                <Icon name={optionIcon(key, glyph)} size={17} />
                <span>{text}</span>
                {key === value && <Icon name="check" size={15} />}
              </button>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
