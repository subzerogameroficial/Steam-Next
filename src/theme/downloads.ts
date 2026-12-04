export function downloadsLayout() {
  let page: HTMLElement | null = null;
  let title: HTMLHeadingElement | null = null;

  function remove() {
    if (page) delete page.dataset.snDownloads;
    title?.remove();
    page = null;
    title = null;
  }

  function sync() {
    const next = document.querySelector<HTMLElement>(".DownloadsPage");
    const panel = next?.querySelector(":scope > .TopSection");
    if (page === next && title?.parentElement === next) return;
    remove();
    if (!next || !panel || !next.querySelector(":scope > .ItemListWrapper")) return;
    page = next;
    title = document.createElement("h1");
    title.className = "sn-downloads-title";
    title.textContent = "Downloads";
    page.insertBefore(title, panel);
    page.dataset.snDownloads = "yes";
  }

  return { sync, remove };
}
