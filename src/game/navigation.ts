import { iconMask } from "../menu/icons";
import type { IconName } from "../ui/icons";

const shortcuts: [RegExp, IconName][] = [
  [/^(página na loja|página da loja|loja|store(?: page)?)$/i, "cart"],
  [/^(dlcs?|downloadable content)$/i, "stack"],
  [/^(central comunitária|comunidade|community(?: hub)?)$/i, "friends"],
  [/^(loja de pontos|points shop)$/i, "star"],
  [/^(discussões|discussions)$/i, "chat"],
  [/^(guias|guides)$/i, "list"],
  [/^(apoio|suporte|support)$/i, "info"],
];

export function markGameLinks(section: Element | null) {
  const decorated: HTMLElement[] = [];
  for (const link of section?.querySelectorAll<HTMLElement>(".LinkInner > .Anchor[role=link]") ?? []) {
    const text = link.querySelector(".Link .Text")?.textContent ?? link.textContent;
    const icon = shortcuts.find(([pattern]) => pattern.test(text?.trim() ?? ""))?.[1];
    if (!icon) continue;
    link.dataset.snGameLink = icon;
    link.style.setProperty("--sn-game-icon", iconMask(icon));
    decorated.push(link);
  }
  return () => {
    for (const link of decorated) {
      delete link.dataset.snGameLink;
      link.style.removeProperty("--sn-game-icon");
    }
  };
}
