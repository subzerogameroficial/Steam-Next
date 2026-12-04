import { reactive } from "../launcher/compatibility";
import { avatar, button, el, icon, preferences } from "./controls";
import {
  availability,
  fold,
  service,
  type Friend,
  type Group,
  type Room,
  openProfile,
  prop,
  friendsSettings,
  notificationCenter,
} from "./native";

const filters = [
  "Todos",
  "Online",
  "Jogando",
  "Favoritos",
  "Ausentes",
  "Offline",
] as const;
type Filter = (typeof filters)[number];
export function matchFilter(mode: Filter, friend: Friend, favorite: boolean) {
  switch (mode) {
    case "Online":
      return friend.persona.is_online;
    case "Jogando":
      return friend.persona.is_ingame;
    case "Favoritos":
      return favorite;
    case "Ausentes":
      return friend.persona.is_awayOrSnooze;
    case "Offline":
      return !friend.persona.is_online;
    default:
      return true;
  }
}
export function directory(root: HTMLElement) {
  const header = root.querySelector<HTMLElement>(".friendListHeaderContainer"),
    content = root.querySelector<HTMLElement>(".FriendsListContent");
  const api = service();
  if (
    !header ||
    !content ||
    !api?.FriendStore ||
    typeof api.GetDefaultBrowserContext !== "function"
  )
    return;
  const tools = el("section", "sns-directory"),
    top = el("div", "sns-directory-top"),
    field = el("label", "sns-search"),
    input = el("input", "");
  input.type = "search";
  input.placeholder = "Buscar amigos, jogos e grupos";
  input.setAttribute("aria-label", input.placeholder);
  field.append(icon("search"), input);
  top.append(field);
  const notifications = notificationCenter();
  if (notifications)
    top.append(
      button("Notificações da Steam", "bell", () => notificationCenter()?.()),
    );
  top.append(
    button("Configurações de amigos", "settings", friendsSettings),
    preferences(),
  );
  const chips = el("div", "sns-filters");
  chips.setAttribute("aria-label", "Filtrar amigos");
  const results = el("section", "sns-results"),
    caption = el("div", "sns-caption"),
    list = el("div", "sns-matches");
  caption.setAttribute("role", "status");
  results.append(caption, list);
  results.hidden = true;
  tools.append(top, chips);
  content.before(tools, results);
  let selected: Filter = "Todos",
    limit = 48,
    lastSignature = "",
    closed = false;
  const items = new Map<Filter, HTMLButtonElement>();
  for (const filter of filters) {
    const btn = el("button", "sns-chip", filter);
    btn.type = "button";
    btn.onclick = () => {
      selected = filter;
      limit = 48;
      results.scrollTop = 0;
      bind();
    };
    items.set(filter, btn);
    chips.append(btn);
  }
  function friendRow(f: Friend) {
    const row = el("div", "sns-result"),
      open = el("button", "sns-result-open"),
      words = el("span", "sns-result-text");
    open.type = "button";
    open.onclick = () => f.OpenChatDialog(api!.GetDefaultBrowserContext());
    const sub = [
      f.current_game_name || f.localized_online_status,
      f.current_game_rich_presence,
    ]
      .filter(Boolean)
      .join(" · ");
    words.append(el("strong", "", f.display_name), el("small", "", sub));
    open.append(avatar(f), words);
    open.title = "Conversar com " + f.display_name;
    const profile = button("Ver perfil de " + f.display_name, "profile", () =>
      openProfile(f),
    );
    row.append(open, profile);
    return row;
  }
  function groupRow(g: Group, r?: Room, voice = false) {
    const b = el("button", "sns-result-open");
    b.type = "button";
    const name = r?.name || g.name;
    b.append(
      icon(voice ? "voice" : r ? "room" : "people"),
      el("span", "", name),
      el("small", "", voice ? "Voz · " + g.name : r ? g.name : "Grupo"),
    );
    if (voice) b.title = "Abrir o grupo deste canal de voz";
    b.onclick = () => {
      const view = api!.UIStore.ShowAndOrActivateChatRoomGroup(
        api!.GetDefaultBrowserContext(),
        g,
        true,
      );
      if (r && !voice) view?.SelectChat(r.GetRoomID());
    };
    return b;
  }
  function draw() {
    const store = api!.FriendStore;
    if (!store.friends_list_ready) {
      clearResults();
      return;
    }
    const all = store.all_friends.filter((f) => f.is_friend),
      favorites = store.FavoritesStore;
    const query = fold(input.value);
    const matches: Friend[] = [],
      counts = new Map<Filter, number>(filters.map((v) => [v, 0]));
    for (const f of all) {
      const fav = !!favorites?.BIsFavorited({ friend: f });
      for (const mode of filters)
        if (matchFilter(mode, f, fav)) counts.set(mode, counts.get(mode)! + 1);
      if (
        (query || selected !== "Todos") &&
        matchFilter(selected, f, fav) &&
        (!query ||
          fold(
            [
              f.display_name,
              f.nickname,
              f.persona.m_strPlayerName,
              f.current_game_name,
            ]
              .filter(Boolean)
              .join(" "),
          ).includes(query))
      )
        matches.push(f);
    }
    for (const [k, b] of items) {
      b.setAttribute("aria-pressed", String(k === selected));
      b.title = k + " · " + counts.get(k);
      b.dataset.count = String(counts.get(k));
    }
    if (!query && selected === "Todos") {
      clearResults();
      return;
    }
    const groups: { group: Group; room?: Room; voice?: boolean }[] = [];
    if (
      query &&
      selected === "Todos" &&
      typeof api!.UIStore?.ShowAndOrActivateChatRoomGroup === "function"
    )
      for (const g of api!.ChatStore?.currentChatRoomGroups || []) {
        if (g.name && fold(g.name).includes(query)) groups.push({ group: g });
        for (const r of g.textRoomList || [])
          if (r.name && fold(r.name).includes(query))
            groups.push({ group: g, room: r });
        for (const r of g.voiceRoomList || [])
          if (r.name && fold(r.name).includes(query))
            groups.push({ group: g, room: r, voice: true });
      }
    matches.sort(
      (a, b) =>
        Number(b.persona.is_online) - Number(a.persona.is_online) ||
        a.display_name.localeCompare(b.display_name, "pt-BR"),
    );
    results.hidden = false;
    root.dataset.snsResults = "yes";
    const total = matches.length + groups.length;
    const status =
      total === 0
        ? "Nenhum resultado"
        : total + " resultado" + (total === 1 ? "" : "s");
    if (caption.textContent !== status) caption.textContent = status;
    const shownGroups = groups.slice(0, limit),
      shown = matches.slice(0, Math.max(0, limit - shownGroups.length));
    const signature = JSON.stringify([
      total,
      shownGroups.map((x) => [x.group.name, x.room?.name]),
      shown.map((f) => [
        f.accountid,
        f.display_name,
        f.current_game_name,
        f.current_game_rich_presence,
        f.localized_online_status,
        availability(f),
        f.persona.avatar_url_medium,
      ]),
    ]);
    if (signature === lastSignature) return;
    lastSignature = signature;
    const frag = document.createDocumentFragment();
    for (const { group, room, voice } of shownGroups)
      frag.append(groupRow(group, room, voice));
    for (const f of shown) frag.append(friendRow(f));
    if (total > limit) {
      const more = el("button", "sns-more", "Mostrar mais");
      more.type = "button";
      more.onclick = () => {
        limit += 48;
        bind();
      };
      frag.append(more);
    }
    list.replaceChildren(frag);
  }
  function clearResults() {
    delete root.dataset.snsResults;
    results.hidden = true;
    lastSignature = "";
    if (list.childElementCount) list.replaceChildren();
  }
  let stop: (() => void) | undefined;
  function bind() {
    if (closed) return;
    stop?.();
    try {
      const run = reactive();
      if (run)
        stop = run(() => {
          try {
            draw();
          } catch {
            clearResults();
          }
        });
      else draw();
    } catch {
      clearResults();
    }
  }
  input.oninput = () => {
    limit = 48;
    results.scrollTop = 0;
    bind();
  };
  input.onkeydown = (e) => {
    if (e.key === "Escape") {
      input.value = "";
      selected = "Todos";
      bind();
      e.stopPropagation();
    }
  };
  // One action strip per window; the original friend row keeps its own native handlers.
  const strip = el("div", "sns-quick");
  let target: HTMLElement | undefined;
  const chat = button("Iniciar conversa", "chat", () => {
    const f = propFriend();
    if (f) f.OpenChatDialog(api.GetDefaultBrowserContext());
  });
  const more = button("Opções do amigo", "more", () => {
    if (target) {
      const box = more.getBoundingClientRect();
      target.dispatchEvent(
        new MouseEvent("contextmenu", {
          bubbles: true,
          cancelable: true,
          clientX: box.x,
          clientY: box.bottom,
        }),
      );
    }
  });
  const profile = button("Ver perfil", "profile", () => {
    const f = propFriend();
    if (f) openProfile(f);
  });
  strip.append(chat, profile, more);
  strip.onclick = (e) => e.stopPropagation();
  strip.ondblclick = (e) => e.stopPropagation();
  function propFriend() {
    return prop(target || null, "friend");
  }
  function over(e: Event) {
    const r = (e.target as Element)?.closest<HTMLElement>(
      ".friendsContainer .friend",
    );
    if (!r || !root.contains(r) || r === target) return;
    target = r;
    const f = propFriend();
    chat.hidden = profile.hidden = !f;
    r.append(strip);
  }
  root.addEventListener("pointerover", over);
  root.addEventListener("focusin", over);
  bind();
  return () => {
    closed = true;
    stop?.();
    root.removeEventListener("pointerover", over);
    root.removeEventListener("focusin", over);
    strip.remove();
    tools.remove();
    results.remove();
    delete root.dataset.snsResults;
  };
}
