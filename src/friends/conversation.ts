import { avatar, button, el, icon, preferences } from "./controls";
import { availability, openProfile, prop, service } from "./native";
import { reactive } from "../launcher/compatibility";

function identify(block: Element) {
  const id = prop(block, "messages")?.[0]?.unAccountID,
    own = service()?.FriendStore?.self?.accountid;
  if (typeof id === "number" && typeof own === "number")
    block.toggleAttribute("data-sns-own", id === own);
}
function observeMessages(root: HTMLElement) {
  const history = root.querySelector(".chatHistory");
  if (!history) return;
  history.querySelectorAll(".ChatMessageBlock").forEach(identify);
  const observer = new MutationObserver((records) => {
    for (const change of records)
      for (const n of change.addedNodes) {
        if (!(n instanceof Element)) continue;
        if (n.matches(".ChatMessageBlock")) identify(n);
        else n.querySelectorAll(".ChatMessageBlock").forEach(identify);
      }
  });
  observer.observe(history, { subtree: true, childList: true });
  return () => {
    observer.disconnect();
    history
      .querySelectorAll("[data-sns-own]")
      .forEach((el) => el.removeAttribute("data-sns-own"));
  };
}
export function conversation(root: HTMLElement) {
  const header = root.querySelector<HTMLElement>(".chatHeader"),
    composer = root.querySelector<HTMLElement>(".chatEntry");
  if (!header || !composer) return;
  const view = prop(composer, "chatView");
  if (!view || typeof view.IsChatRoom !== "function") return;
  const group = view.IsChatRoom(),
    controls = el("div", "sns-chat-tools");
  const remove: (() => void)[] = [];
  const markMessages = observeMessages(root);
  if (markMessages) remove.push(markMessages);
  root.dataset.snsChat = group ? "group" : "private";
  if (group) {
    const actions = header.querySelector(".chatRoomGroupControls");
    if (actions) actions.append(controls);
    else header.append(controls);
    const media = matchMedia("(max-width: 680px)");
    let choice: string | undefined;
    const panes = [
      ["channels", "Canais", "room", ".chatRoomGroupNavColumn"],
      ["members", "Membros", "people", ".MemberListColumn"],
    ] as const;
    function apply() {
      const pane = choice ?? (media.matches ? "none" : "both");
      root.dataset.snsPane = pane;
      for (const b of controls.querySelectorAll<HTMLButtonElement>(
        "[data-pane]",
      ))
        b.setAttribute(
          "aria-expanded",
          String(pane === "both" || pane === b.dataset.pane),
        );
    }
    for (const [name, label, glyph, selector] of panes) {
      if (!root.querySelector(selector)) continue;
      const b = button(label, glyph, () => {
        const previous = root.dataset.snsPane;
        choice =
          previous === name
            ? media.matches
              ? "none"
              : "both"
            : !media.matches && previous === "both"
              ? name === "members"
                ? "channels"
                : "members"
              : name;
        apply();
      });
      b.dataset.pane = name;
      controls.append(b);
    }
    const resize = () => {
      choice = undefined;
      apply();
    };
    media.addEventListener("change", resize);
    remove.push(() => media.removeEventListener("change", resize));
    apply();
    for (const [selector, label, glyph] of [
      [".chatRoomTextChannelsGroup", "Canais de texto", "room"],
      [".chatRoomVoiceChannelsGroup", "Canais de voz", "voice"],
    ] as const) {
      const section = root.querySelector<HTMLElement>(selector);
      if (!section) continue;
      const title = el("button", "sns-channel-heading");
      title.type = "button";
      title.setAttribute("aria-expanded", "true");
      title.append(icon(glyph), el("span", "", label), icon("down"));
      title.onclick = () => {
        const closed = section.toggleAttribute("data-sns-collapsed");
        title.setAttribute("aria-expanded", String(!closed));
      };
      section.prepend(title);
      remove.push(() => {
        title.remove();
        section.removeAttribute("data-sns-collapsed");
      });
    }
  } else {
    const friend = view.chat.chat_partner;
    if (!friend)
      return () => {
        remove.forEach((fn) => fn());
        delete root.dataset.snsChat;
      };
    const bar = el("div", "sns-private-head"),
      person = el("div", "sns-person"),
      texts = el("div", "sns-person-copy");
    const name = el("strong", ""),
      presence = el("small", "");
    texts.append(name, presence);
    person.append(avatar(friend), texts);
    bar.append(person, controls);
    header.prepend(bar);
    remove.push(() => bar.remove());
    for (const [selector, label, glyph] of [
      [".VoiceToggle", "Voz", "voice"],
      [".inviteAnotherFriendButton", "Adicionar participantes", "people"],
    ] as const) {
      const target = root.querySelector<HTMLElement>(selector);
      if (target)
        controls.append(
          button(label, glyph, () => {
            if (target.isConnected) target.click();
          }),
        );
    }
    controls.append(button("Ver perfil", "profile", () => openProfile(friend)));
    const opts = button("Opções da conversa", "more", () => {
      const active = root
        .closest(".multiChatDialog")
        ?.querySelector<HTMLElement>(".ChatTab.Active");
      const r = opts.getBoundingClientRect();
      active?.dispatchEvent(
        new MouseEvent("contextmenu", {
          bubbles: true,
          cancelable: true,
          clientX: r.x,
          clientY: r.bottom,
        }),
      );
    });
    if (root.closest(".multiChatDialog")?.querySelector(".ChatTab"))
      controls.append(opts);
    const placeholder = el("div", "sns-empty"),
      intro = el("strong", ""),
      desc = el("span", "");
    placeholder.append(avatar(friend), intro, desc);
    const container = root.querySelector(".ChatHistoryContainer");
    container?.append(placeholder);
    function update() {
      name.textContent = friend!.display_name;
      presence.textContent =
        [friend!.current_game_name, friend!.current_game_rich_presence]
          .filter(Boolean)
          .join(" · ") ||
        friend!.localized_online_status ||
        "";
      const log = view!.chat as {
        chat_messages?: unknown[];
        m_bReceivedChatLogs?: boolean;
      };
      placeholder.hidden = !(
        log.m_bReceivedChatLogs === true &&
        Array.isArray(log.chat_messages) &&
        log.chat_messages.length === 0
      );
      intro.textContent = friend!.display_name;
      desc.textContent = [presence.textContent, "Início da conversa"]
        .filter(Boolean)
        .join(" · ");
      for (const img of [person, placeholder]) {
        const av = img.querySelector<HTMLElement>(".sns-avatar");
        if (av) av.dataset.presence = availability(friend!);
      }
    }
    const run = reactive();
    if (run) remove.push(run(update));
    else update();
    remove.push(() => placeholder.remove());
  }
  controls.append(preferences());
  return () => {
    remove.forEach((fn) => fn());
    controls.remove();
    delete root.dataset.snsChat;
    delete root.dataset.snsPane;
  };
}
