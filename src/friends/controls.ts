import { availability, type Friend } from "./native";
import { menuFocus, positionMenu } from "../menu/position";
import { chatProfile, updateChat, type ChatScope } from "./chat-preferences";
import { chatStudio } from "./chat-studio";
const paths = {
  search: "M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
  style: "M4 7h9m4 0h3M4 17h3m4 0h9 M13 4v6 M7 14v6",
  chat: "M21 14a4 4 0 0 1-4 4H9l-6 4V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3z",
  more: "M4 12h1m6 0h1m6 0h1",
  people:
    "M3 20c0-4 3-6 7-6s7 2 7 6M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8m7-7c4 1 4 6 0 7m2 4c2 1 3 3 3 5",
  room: "M10 3L7 21m10-18-3 18M4 9h17M3 15h17",
  down: "m7 10 5 5 5-5",
  profile: "M4 21c0-4 3-7 8-7s8 3 8 7m-8-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
  close: "m6 6 12 12M18 6 6 18",
  voice: "M7 9v6m5-12v18m5-12v6",
  bell: "M5 16h14c-2-2-2-4-2-7a5 5 0 0 0-10 0c0 3 0 5-2 7zm5 3a2 2 0 0 0 4 0",
  settings:
    "m10 3-1 2-2 1-2 0-2 4 2 2v2l-1 2 3 3 2-1 2 1 1 2 4-1 1-2 2-1 2-1-1-4 1-2-2-3-2 1-2-1-1-2z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
};
export function icon(key: keyof typeof paths) {
  const ns = "http://www.w3.org/2000/svg",
    svg = document.createElementNS(ns, "svg"),
    p = document.createElementNS(ns, "path");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("sns-icon");
  p.setAttribute("d", paths[key]);
  svg.append(p);
  return svg;
}
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls: string,
  text?: string,
) {
  const e = document.createElement(tag);
  e.className = cls;
  if (text) e.textContent = text;
  return e;
}
export function button(
  label: string,
  key: keyof typeof paths,
  fn: () => void,
  visible = false,
) {
  const b = el("button", "sns-btn");
  b.type = "button";
  b.title = label;
  b.setAttribute("aria-label", label);
  b.append(icon(key));
  if (visible) b.append(el("span", "", label));
  b.onclick = fn;
  return b;
}
export function avatar(person: Friend) {
  const av = el("span", "sns-avatar");
  av.dataset.presence = availability(person);
  const url = person.persona.avatar_url_medium;
  if (url) {
    const img = el("img", "");
    img.src = url;
    img.alt = "";
    img.loading = "lazy";
    av.append(img);
  }
  return av;
}
export function preferences(scope: ChatScope = "global") {
  const wrap = el("div", "sns-preferences");
  const panel = el("div", "sns-mode-panel sn-menu-surface");
  panel.popover = "auto";
  panel.setAttribute("aria-label", "Aparência do chat");
  const quick = el("div", "sns-mode-quick");
  quick.append(
    el("strong", "", "Aparência do chat"),
    el("p", "sns-mode-hint", "Escolha o visual das mensagens nas conversas."),
  );
  let studio: HTMLElement | undefined;
  function position() {
    if (!panel.matches(":popover-open")) return;
    panel.style.maxHeight = "";
    positionMenu(panel, trigger.getBoundingClientRect());
  }
  const trigger = button("Aparência do chat", "style", () => {
    if (panel.matches(":popover-open")) {
      panel.hidePopover();
      return;
    }
    studio?.remove();
    studio = undefined;
    quick.hidden = false;
    panel.removeAttribute("data-sns-studio-open");
    for (const item of quick.querySelectorAll<HTMLElement>("[data-mode]"))
      item.setAttribute(
        "aria-pressed",
        String(item.dataset.mode === chatProfile(scope).mode),
      );
    panel.showPopover();
    position();
    panel.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
  });
  trigger.setAttribute("aria-haspopup", "dialog");
  panel.setAttribute("role", "dialog");
  for (const [key, title] of [
    ["modern", "Modern Chat"],
    ["bubble", "Bubble Chat"],
  ] as const) {
    const item = el("button", "sns-choice sn-menu-item");
    item.type = "button";
    item.dataset.mode = key;
    const preview = el("span", "sns-mode-preview");
    preview.setAttribute("aria-hidden", "true");
    preview.append(el("span", ""), el("span", ""));
    item.append(preview, el("span", "", title));
    item.onclick = () => {
      updateChat(scope, { mode: key });
      panel.hidePopover();
      trigger.focus();
    };
    quick.append(item);
  }
  const settings = el("button", "sns-choice sn-menu-item sns-open-studio", "Chat Studio 4.0");
  settings.type = "button";
  settings.prepend(icon("style"));
  settings.onclick = () => {
    studio = chatStudio(scope, position);
    quick.hidden = true;
    panel.dataset.snsStudioOpen = "yes";
    panel.append(studio);
    position();
    studio.querySelector("select")?.focus();
  };
  quick.append(settings);
  panel.append(quick);
  panel.addEventListener("toggle", () => {
    const open = panel.matches(":popover-open");
    trigger.setAttribute("aria-expanded", String(open));
  });
  panel.addEventListener("keydown", (event) => {
    if (!studio) menuFocus(event, [...quick.querySelectorAll("button")]);
  });
  wrap.append(trigger, panel);
  return wrap;
}
