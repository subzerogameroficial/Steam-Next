import { confirmRemoval, context, reactive, type Snapshot, type Transfer } from "./compatibility";
import { button, span, text } from "./dom";
import { headerArt } from "../compatibility/library";
import { log } from "../compatibility/contracts";
import { launcherPrefs, subscribeLauncher } from "./settings";

const states: Record<string, string> = {
  Starting: "Iniciando",
  Downloading: "Baixando",
  Updating: "Atualizando",
  Installing: "Instalando",
  Preallocating: "Reservando espaço",
  Preloading: "Pré-carregando",
  Patching: "Aplicando atualização",
  Unpacking: "Descompactando",
  Verifying: "Verificando",
  Validating: "Validando",
  Finalizing: "Finalizando",
  Stopping: "Parando",
  Transferring: "Transferindo",
  WaitingForPrevious: "Aguardando",
  Paused: "Pausado",
  Hosting: "Compartilhando",
};
const fmt = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
function number(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
}
export function bytes(value: number) {
  let index = 0;
  while (value >= 1000 && index < 4) {
    value /= 1000;
    index++;
  }
  return fmt.format(value) + " " + ["B", "KB", "MB", "GB", "TB"][index];
}
export function timeLeft(sec: number) {
  const n = Math.floor(sec),
    h = Math.floor(n / 3600),
    m = Math.floor(n / 60) % 60,
    s = n % 60;
  return (h ? h + ":" : "") + String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
}
export function transferState(o: Snapshot | undefined, queue: Transfer[]) {
  const first = queue.find((t) => !t.completed && t.queue_index === 0);
  const id = o?.update_appid || (o?.paused && first?.appid) || 0;
  const count = queue.filter((t) => !t.completed && t.appid !== id).length;
  if (!o || !Number.isSafeInteger(id) || id <= 0) return { id: 0, count };
  const current = o.update_appid === id,
    stage = current ? o.progress?.[2] : undefined;
  const pct = current ? number(o.overall_percent_complete) : undefined,
    total = number(stage?.bytes_total),
    done = number(stage?.bytes_in_progress);
  const rate = current && !o.paused ? number(o.update_network_bytes_per_second) : undefined;
  const eta = current && !o.paused ? number(o.overall_estimated_time_remaining_sec) : undefined;
  return {
    id,
    count,
    pct: pct !== undefined && pct <= 100 ? pct : undefined,
    volume: total && done !== undefined && done <= total ? bytes(done) + " / " + bytes(total) : "",
    rate: rate === undefined ? "" : bytes(rate) + "/s",
    eta: eta === undefined ? "" : "Restante " + timeLeft(eta),
    state: o.paused ? "Pausado" : states[o.update_state] || "",
    paused: o.paused,
    head: first?.appid === id,
    removable: first?.appid === id && o.paused && !first.active,
  };
}
export function downloadCenter(native: HTMLElement) {
  const run = reactive(),
    store = context().downloadsStore;
  if (!run || !store) return;
  const host = document.createElement("div");
  host.className = "sn-ch-download";
  const entry = button("Abrir downloads", "down", () => native.click());
  entry.classList.add("sn-ch-transfer");
  const pic = document.createElement("img");
  pic.alt = "";
  pic.className = "sn-ch-thumb";
  pic.hidden = true;
  pic.onerror = () => {
    pic.hidden = true;
  };
  const body = span("", "sn-ch-transfer-body"),
    title = span("Downloads", "sn-ch-transfer-title"),
    track = document.createElement("progress");
  track.max = 100;
  track.setAttribute("aria-label", "Progresso do download");
  body.append(title, track);
  const info = span("", "sn-ch-amounts"),
    amount = span(""),
    rate = span("");
  info.append(amount, rate);
  const queued = span("", "sn-ch-queued");
  entry.append(pic, body, info, queued);
  host.append(entry);
  let identity = 0,
    client = "",
    dialog: { Close(): void } | undefined;
  const current = () => transferState(store.CurrentViewingDownloadOverview, store.QueuedTransfers ?? []);
  const valid = (id: number, remote: string) =>
    host.isConnected &&
    store.BIsViewingLocalClient &&
    id > 0 &&
    store.CurrentViewingRemoteClientID === remote &&
    current().id === id;
  const pause = button("Pausar downloads", "pause", () => {
    const st = current();
    if (valid(identity, client) && st.head)
      context().SteamClient?.Downloads?.EnableAllDownloads?.(!!st.paused, client);
  });
  const cancel = button("Retirar da fila", "close", () => {
    const id = identity,
      remote = client;
    if (!valid(id, remote) || !current().removable) return;
    const name = context().appStore?.GetAppOverviewByAppID(id)?.display_name;
    if (!name) return;
    dialog = confirmRemoval(name, () => {
      if (!valid(id, remote) || !current().removable) return;
      const downloads = context().SteamClient?.Downloads;
      if (!downloads?.RemoveFromDownloadList || !downloads.EnableAllDownloads) return;
      downloads.RemoveFromDownloadList(id, remote);
      downloads.EnableAllDownloads(true, remote);
    });
  });
  host.append(pause, cancel);
  native.parentElement!.after(host);
  function update() {
    try {
      const s = store!,
        local = s.BIsViewingLocalClient,
        st = current(),
        p = launcherPrefs();
      // A transferência remota continua no painel nativo, com os controles do computador selecionado.
      host.hidden = !local;
      native.parentElement?.toggleAttribute("data-sn-replaced", local);
      if (!local) return;
      const name = st.id ? context().appStore?.GetAppOverviewByAppID(st.id)?.display_name : undefined;
      const full = !!(p.downloads && name && st.id);
      host.toggleAttribute("data-sn-transfer-active", full);
      text(title, full ? [name, st.state].filter(Boolean).join(" — ") : "Downloads");
      text(queued, st.count ? st.count + " na fila" : "");
      queued.hidden = !st.count;
      entry.title = [title.textContent, queued.textContent].filter(Boolean).join(" · ");
      if (st.id !== identity || s.CurrentViewingRemoteClientID !== client) {
        const src = st.id ? headerArt(st.id) : undefined;
        pic.hidden = !src;
        if (src) pic.src = src;
        else pic.removeAttribute("src");
        identity = st.id;
        client = s.CurrentViewingRemoteClientID;
      }
      track.hidden = !full || st.pct === undefined;
      if (st.pct !== undefined && track.value !== st.pct) track.value = st.pct;
      text(
        amount,
        [st.pct !== undefined ? Math.floor(st.pct) + "%" : "", st.volume].filter(Boolean).join(" · "),
      );
      text(rate, [st.rate, st.eta].filter(Boolean).join(" · "));
      entry.setAttribute(
        "aria-label",
        [entry.title, full ? amount.textContent : "", full ? rate.textContent : ""]
          .filter(Boolean)
          .join(" · "),
      );
      const controls = context().SteamClient?.Downloads;
      pause.hidden = !full || !st.head || !controls?.EnableAllDownloads;
      const action = st.paused ? "Continuar downloads" : "Pausar downloads";
      pause.title = action;
      pause.setAttribute("aria-label", action);
      pause.toggleAttribute("data-sn-resume", !!st.paused);
      const sdk = context().MILLENNIUM_API;
      cancel.hidden =
        !full ||
        !st.removable ||
        !controls?.RemoveFromDownloadList ||
        !controls.EnableAllDownloads ||
        !sdk?.showModal ||
        !sdk.ConfirmModal;
    } catch (e) {
      host.hidden = true;
      native.parentElement?.removeAttribute("data-sn-replaced");
      log("Central de downloads", e);
    }
  }
  let stop = run(update);
  const off = subscribeLauncher(() => {
    stop();
    stop = run(update);
  });
  return () => {
    off();
    stop();
    dialog?.Close();
    native.parentElement?.removeAttribute("data-sn-replaced");
    host.remove();
  };
}
