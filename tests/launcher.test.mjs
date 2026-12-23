import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
const { outputFiles } = await build({
  stdin: {
    contents:
      'export * from "./src/launcher/settings"; export * from "./src/launcher/downloads"; export * from "./src/launcher/social"; export {reactive} from "./src/launcher/compatibility";',
    resolveDir: process.cwd(),
  },
  platform: "node",
  bundle: true,
  format: "esm",
  write: false,
});
const api = await import(
  "data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64")
);
test("O rodapé reconhece autorun nas duas versões do cliente sem aceitar assinaturas parciais", () => {
  const legacy = (opts) => opts.getDisposer_("Autorun", opts.requiresObservable);
  const current = (opts) => opts.getDisposer_(`Autorun`, opts.requiresObservable);
  const partial = (opts) => opts.getDisposer_("Autorun");
  try {
    for (const fn of [legacy, current, partial]) {
      globalThis.window = { MILLENNIUM_API: { findModuleExport: test => [null, partial, fn].find(test) } };
      assert.equal(api.reactive(), fn === partial ? undefined : fn);
    }
  } finally {
    delete globalThis.window;
  }
});
test("Preferências das barras são independentes e limitadas", () => {
  const p = api.validateLauncher({
    header: false,
    headerHeight: 999,
    opacity: -7,
    footer: "não",
    background: "#000000",
  });
  assert.equal(p.header, false);
  assert.equal(p.footer, true);
  assert.equal(p.headerHeight, 72);
  assert.equal(p.opacity, 68);
  assert.ok(!("background" in p));
});
const item = { appid: 10, active: true, queue_index: 0, completed: false },
  next = { appid: 11, queue_index: 1, completed: false };
test("Transferência distingue bytes de rede, progresso global e itens seguintes", () => {
  const st = api.transferState(
    {
      update_appid: 10,
      update_state: "Patching",
      paused: false,
      overall_percent_complete: 68,
      progress: { 2: { bytes_in_progress: 5210000000, bytes_total: 7640000000 }, 3: { bytes_total: 555 } },
      update_network_bytes_per_second: 45300000,
      overall_estimated_time_remaining_sec: 54,
    },
    [item, next],
  );
  assert.equal(st.count, 1);
  assert.equal(st.volume, "5,21 GB / 7,64 GB");
  assert.equal(st.rate, "45,3 MB/s");
  assert.equal(st.eta, "Restante 00:54");
  assert.equal(st.pct, 68);
  assert.equal(st.removable, false);
});
test("Pausa mantém a identidade do item e não reaproveita telemetria antiga", () => {
  const st = api.transferState(
    { update_appid: 0, paused: true, overall_percent_complete: 89, update_network_bytes_per_second: 42 },
    [{ ...item, active: false }, next],
  );
  assert.equal(st.id, 10);
  assert.equal(st.removable, true);
  assert.equal(st.pct, undefined);
  assert.equal(st.rate, "");
  assert.equal(st.count, 1);
});
test("Fila vazia e metadados parciais não criam valores", () => {
  assert.deepEqual(api.transferState(undefined, []), { id: 0, count: 0 });
  const st = api.transferState(
    {
      update_appid: 10,
      paused: false,
      overall_percent_complete: 120,
      overall_estimated_time_remaining_sec: -1,
    },
    [],
  );
  assert.equal(st.pct, undefined);
  assert.equal(st.eta, "");
  assert.equal(st.volume, "");
  assert.equal(st.head, false);
});
test("Contagem social preserva a diferença entre zero mensagens e dados ausentes", () => {
  assert.equal(api.unreadCount([]), 0);
  assert.equal(api.unreadCount([{ unread_message_count: 2 }, { unread_message_count: 3 }]), 5);
  assert.equal(api.unreadCount([{}]), undefined);
});
