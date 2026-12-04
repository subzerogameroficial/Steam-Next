import { shared, log } from "./compatibility/contracts";
const env = shared();
if (
  document.documentElement.classList.contains("MillenniumWindow_MainSteamWindow") &&
  env.SP_REACT?.createElement &&
  env.SP_REACTDOM?.createRoot
) {
  import("./runtime").then((m) => m.mount()).catch((e) => log("Inicialização", e));
} else if (document.documentElement.matches(".MillenniumWindow_ContextMenu, .MillenniumWindow_Settings, .MillenniumWindow_GameProperties") &&
    document.body?.classList.contains("DesktopUI")) {
  import("./launcher/popup").then((m) => m.launcherPopup()).catch((e) => log("Menus da Steam", e));
}
