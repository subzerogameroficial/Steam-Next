const shortcuts = [
  [".ActivityFeedContainer:not(.Rollup)", "Atividade"],
  [".FriendsSection, .FriendsOverflow", "Amigos"],
  [".RightAchievementSection, .AppDetailsSection:has(.ProgressRow)", "Conquistas"],
  [".ScreenshotsSection", "Capturas"],
  [".DLCSection", "DLC"],
] as const;

export function mountBoard(board: HTMLElement) {
  const left = board.querySelector<HTMLElement>(":scope > .LeftColumn");
  const right = board.querySelector<HTMLElement>(":scope > .RightColumn");
  const scroll = board.closest<HTMLElement>(".ScrollContainer");
  if (!left || !right || !scroll) return null;

  const links = document.createElement("nav");
  links.className = "sn-game-shortcuts";
  links.setAttribute("aria-label", "Seções da página do jogo");
  board.before(links);
  board.dataset.snGameBoard = "yes";

  let current: HTMLElement[] = [];
  const observer = new ResizeObserver(() => {
    const sidebarHeight = right.offsetHeight;
    const fits = sidebarHeight > 0 && sidebarHeight + 82 <= scroll.clientHeight;
    const community = left.lastElementChild;
    const canExpand =
      community instanceof HTMLElement &&
      community.matches(".SeekTarget:has(> .CommunityContentContainer)") &&
      community.getBoundingClientRect().top - board.getBoundingClientRect().top >= sidebarHeight + 16;
    board.toggleAttribute("data-sn-game-side-pinned", fits);
    board.toggleAttribute("data-sn-game-community-wide", canExpand);
  });
  observer.observe(left);
  observer.observe(right);
  observer.observe(scroll);

  function update() {
    const available = shortcuts.flatMap(([selector, label]) => {
      const section = board.querySelector(selector)?.closest<HTMLElement>(".AppDetailsSection");
      return section ? [{ label, section }] : [];
    });
    links.hidden = !available.length;
    if (
      current.length === available.length &&
      available.every(({ section }, index) => section === current[index])
    )
      return;

    current = available.map(({ section }) => section);
    links.replaceChildren();
    for (const { label, section } of available) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.addEventListener("click", () => {
        if (section.isConnected) section.scrollIntoView({ block: "start" });
      });
      links.append(button);
    }
  }

  function dispose() {
    observer.disconnect();
    delete board.dataset.snGameBoard;
    delete board.dataset.snGameSidePinned;
    delete board.dataset.snGameCommunityWide;
    links.remove();
  }

  update();
  return {
    update,
    dispose,
    isCurrent: () => left.parentElement === board && right.parentElement === board,
  };
}
