import { paths, type IconName } from "../ui/icons";
export function icon(name: IconName) {
  const ns = "http://www.w3.org/2000/svg",
    svg = document.createElementNS(ns, "svg"),
    path = document.createElementNS(ns, "path");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", "sn-ch-icon");
  svg.setAttribute("aria-hidden", "true");
  path.setAttribute("d", paths[name]);
  svg.append(path);
  return svg;
}
export function button(label: string, name: IconName, fn: () => void) {
  const el = document.createElement("button");
  el.type = "button";
  el.title = label;
  el.setAttribute("aria-label", label);
  el.className = "sn-ch-button";
  el.append(icon(name));
  el.onclick = fn;
  return el;
}
export function span(text: string, cl = "") {
  const e = document.createElement("span");
  e.className = cl;
  e.textContent = text;
  return e;
}
export function text(el: HTMLElement, value: string) {
  if (el.textContent !== value) el.textContent = value;
}
