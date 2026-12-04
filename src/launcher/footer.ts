import { downloadCenter } from "./downloads";
import { socialCenter } from "./social";
import { icon, span } from "./dom";
import { log } from "../compatibility/contracts";

export function mountFooter(bar: HTMLElement) {
  const add = bar.querySelector<HTMLElement>(":scope > .AddGameButton");
  const download = bar.querySelector<HTMLElement>(":scope > .DownloadStatus > .DownloadStatusContent");
  const friends = bar.querySelector<HTMLElement>(":scope > .FriendsButton");
  if (!add || !download || !friends) return;
  let removeDownloads: (() => void) | undefined, removeSocial: (() => void) | undefined;
  try {
    removeDownloads = downloadCenter(download);
  } catch (e) {
    log("Rodapé de downloads", e);
  }
  try {
    removeSocial = socialCenter(friends);
  } catch (e) {
    log("Rodapé social", e);
  }
  const plus = icon("plus"),
    label = span("Adicionar jogo", "sn-ch-add-label"),
    arrow = icon("right");
  arrow.classList.add("sn-ch-caret");
  add.append(plus, label, arrow);
  const oldTitle = add.getAttribute("title");
  add.title = "Adicionar jogo";
  bar.dataset.snFooter = "yes";
  return {
    valid: () => add.isConnected && download.isConnected && friends.isConnected && plus.isConnected,
    remove() {
      delete bar.dataset.snFooter;
      removeDownloads?.();
      removeSocial?.();
      plus.remove();
      label.remove();
      arrow.remove();
      if (oldTitle === null) add.removeAttribute("title");
      else add.title = oldTitle;
    },
  };
}
