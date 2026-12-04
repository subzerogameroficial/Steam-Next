const inset = 8;
const gap = 6;

function fit(start: number, length: number, end: number) {
  return Math.max(inset, Math.min(start, end - length - inset));
}

export function positionMenu(
  panel: HTMLElement,
  anchor: DOMRect | { x: number; y: number },
) {
  const win = panel.ownerDocument.defaultView!;
  const width = win.innerWidth,
    height = win.innerHeight;
  if ("bottom" in anchor) {
    const below = height - anchor.bottom - inset - gap;
    const above = anchor.top - inset - gap;
    const flip = panel.offsetHeight > below && above > below;
    panel.style.maxHeight =
      Math.max(0, Math.min(360, flip ? above : below)) + "px";
    panel.style.left =
      fit(anchor.right - panel.offsetWidth, panel.offsetWidth, width) + "px";
    panel.style.top =
      fit(
        flip ? anchor.top - panel.offsetHeight - gap : anchor.bottom + gap,
        panel.offsetHeight,
        height,
      ) + "px";
  } else {
    panel.style.left = fit(anchor.x, panel.offsetWidth, width) + "px";
    panel.style.top = fit(anchor.y, panel.offsetHeight, height) + "px";
  }
}

export function menuFocus(
  event: KeyboardEvent | Pick<KeyboardEvent, "key" | "preventDefault">,
  items: HTMLElement[],
) {
  if (!items.length) return;
  const current = items.indexOf(
    items[0].ownerDocument.activeElement as HTMLElement,
  );
  const last = items.length - 1;
  const index =
    event.key === "Home"
      ? 0
      : event.key === "End"
        ? last
        : event.key === "ArrowDown"
          ? (current + 1) % items.length
          : event.key === "ArrowUp"
            ? current <= 0
              ? last
              : current - 1
            : undefined;
  if (index === undefined) return;
  event.preventDefault();
  items[index].focus();
}
