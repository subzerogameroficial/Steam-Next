import { navigate } from "../compatibility/library";
import { button } from "./dom";
import { mainMenu } from "./dropdowns";
import { navigation, searchBox } from "./navigation";
import { hasWindowControls } from "./windowControls";
import { webOverlay } from "./webOverlay";

export function mountHeader(bar: HTMLElement, onLibrary: () => void) {
  const menus = bar.querySelector<HTMLElement>(":scope > .TitleBar > .RootMenuBar"),
    nav = bar.querySelector<HTMLElement>(":scope > .SuperNavBar > .SuperNav");
  const account = bar.querySelector<HTMLElement>(".TitleBarControls .AccountMenu"),
    logo = menus?.querySelector<SVGSVGElement>(".SteamButton svg.Logo");
  if (
    !menus ||
    !nav ||
    !account ||
    !logo ||
    menus.querySelectorAll(".RootMenuButton").length < 5 ||
    !hasWindowControls(bar)
  )
    return;
  const links = navigation(nav, account);
  if (!links.sync()) {
    links.dispose();
    return;
  }
  const web = webOverlay();
  const syncLayers = () =>
    web.sync(bar.hasAttribute("data-sn-menu") || !!bar.querySelector(".sn-ch-search-panel:popover-open"));
  const removeMenu = mainMenu(bar, menus, logo, onLibrary, syncLayers),
    search = searchBox(onLibrary, syncLayers);
  const friends = button("Abrir lista de amigos", "friends", () => navigate("steam://open/friends"));
  friends.classList.add("sn-ch-head-friends");
  const controls = account.closest(".TitleBarControls")!,
    anchor = account.closest(".tool-tip-source");
  controls.insertBefore(friends, anchor?.parentElement === controls ? anchor : null);
  bar.append(search);
  bar.dataset.snHeader = "yes";
  return {
    valid: () => {
      syncLayers();
      return nav.isConnected && menus.isConnected && account.isConnected &&
        friends.isConnected && search.isConnected && links.sync();
    },
    remove() {
      delete bar.dataset.snHeader;
      removeMenu();
      links.dispose();
      search.remove();
      friends.remove();
      web.restore();
    },
  };
}
