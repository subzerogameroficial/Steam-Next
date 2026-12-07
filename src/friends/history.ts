import { prop, service } from "./native";

const blockSelector = ".ChatMessageBlock";
const messageSelector = ".ChatMessageBlock .msg:not(.serverMsg, .timeDivision, .ChatMsgSlashEmote)";
const clock = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" });
const stampTitle = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export function messageDate(seconds: unknown) {
  if (typeof seconds !== "number" || !Number.isInteger(seconds) || seconds <= 0 || seconds > 0xffffffff) return;
  return new Date(seconds * 1000);
}

export function enhanceHistory(root: HTMLElement) {
  const history = root.querySelector(".chatHistory");
  if (!history) return;
  const own = service()?.FriendStore?.self?.accountid;
  const recent = root.querySelector<HTMLElement>(".ScrollToBottomButton");
  const recentRole = recent?.getAttribute("role");
  const recentTab = recent?.getAttribute("tabindex");
  function scrollByKeyboard(event: KeyboardEvent) {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    recent?.click();
  }
  if (recent) {
    recent.setAttribute("role", "button");
    recent.tabIndex = 0;
    recent.addEventListener("keydown", scrollByKeyboard);
  }

  function setSender(block: Element) {
    const header = block.querySelector(".ChatSpeaker");
    const id = prop(block, "messages")?.[0]?.unAccountID;
    block.toggleAttribute("data-sns-own", header?.classList.contains("isCurrentUser") === true ||
      (typeof own === "number" && own === id));
  }

  function setTime(row: Element) {
    const added = row.querySelector<HTMLTimeElement>(":scope > .sns-msg-time");
    const date = row.querySelector(".FriendChatTimeStamp") ? undefined : messageDate(prop(row, "msg")?.rtTimestamp);
    if (!date) {
      added?.remove();
      return;
    }
    const iso = date.toISOString();
    if (added?.dateTime === iso) return;
    const time = added ?? document.createElement("time");
    time.className = "sns-msg-time";
    time.dateTime = iso;
    time.textContent = clock.format(date);
    time.title = stampTitle.format(date);
    if (!added) row.append(time);
  }

  function scan(node: Element) {
    if (node.matches(blockSelector)) setSender(node);
    else node.querySelectorAll(blockSelector).forEach(setSender);
    if (node.matches(messageSelector)) setTime(node);
    else node.querySelectorAll(messageSelector).forEach(setTime);
  }

  scan(history);
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      for (const added of record.addedNodes) {
        if (!(added instanceof Element) || added.matches(".sns-msg-time")) continue;
        scan(added);
      }
      const target = record.target;
      if (!(target instanceof Element)) continue;
      if ([...record.addedNodes, ...record.removedNodes].some(
        (node) => node instanceof Element && (node.matches(".FriendChatTimeStamp") || node.querySelector(".FriendChatTimeStamp")),
      )) {
        const row = target.closest(messageSelector);
        if (row) setTime(row);
      }
      if ([...record.addedNodes].some((node) => node instanceof Element && node.matches(".ChatSpeaker"))) {
        const block = target.closest(blockSelector);
        if (block) setSender(block);
      }
    }
  });
  observer.observe(history, { childList: true, subtree: true });
  return () => {
    observer.disconnect();
    if (recent) {
      recent.removeEventListener("keydown", scrollByKeyboard);
      if (recentRole === null) recent.removeAttribute("role");
      else if (recentRole !== undefined) recent.setAttribute("role", recentRole);
      if (recentTab === null) recent.removeAttribute("tabindex");
      else if (recentTab !== undefined) recent.setAttribute("tabindex", recentTab);
    }
    history.querySelectorAll(".sns-msg-time").forEach((time) => time.remove());
    history.querySelectorAll("[data-sns-own]").forEach((block) => block.removeAttribute("data-sns-own"));
  };
}

function firstVisible(items: HTMLCollection, top: number) {
  let lo = 0, hi = items.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (items[mid].getBoundingClientRect().bottom <= top) lo = mid + 1;
    else hi = mid;
  }
  const block = items[lo];
  if (!block?.getClientRects().length) return;
  return [...block.querySelectorAll(".msg")].find((row) => row.getBoundingClientRect().bottom > top) ?? block;
}

export function preserveChatPosition(apply: () => void) {
  const positions = [...document.querySelectorAll<HTMLElement>(".chatWindow[data-sns-chat] .chatHistoryScroll")]
    .filter((scroll) => scroll.clientHeight && scroll.scrollHeight > scroll.clientHeight)
    .map((scroll) => {
      const bottom = scroll.scrollHeight - scroll.clientHeight - scroll.scrollTop <= 24;
      const top = scroll.getBoundingClientRect().top;
      const history = scroll.querySelector(".chatHistory");
      const item = !bottom && history ? firstVisible(history.children, top) : undefined;
      return { scroll, bottom, item, offset: item ? item.getBoundingClientRect().top - top : 0 };
    });
  apply();
  for (const { scroll, bottom, item, offset } of positions) {
    if (bottom) scroll.scrollTop = scroll.scrollHeight;
    else if (item?.isConnected)
      scroll.scrollTop += item.getBoundingClientRect().top - scroll.getBoundingClientRect().top - offset;
  }
}
