import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
const compiled = await build({
  stdin: {
    contents: `
  export * from "./src/compatibility/library";
  export * from "./src/settings/preferences";
  export * from "./src/library/Grid";
  export * from "./src/library/Insights";
  export * from "./src/theme/colors";
  export * from "./src/theme/tokens";
`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  format: "esm",
  platform: "node",
  write: false,
  logLevel: "silent",
});
const api = await import(
  "data:text/javascript;base64," + Buffer.from(compiled.outputFiles[0].contents).toString("base64")
);
const g = (id, name, extra = {}) => ({ id, name, search: api.normalize(name), tags: [], ...extra });
const fixture = {
  games: [
    g(1, "Ação", { minutes: 30, last: 9, installed: true, tags: [19], multi: true }),
    g(2, "Jogo 2", { minutes: 0 }),
    g(3, "Outro", { favorite: true, progress: { done: 2, total: 2 }, last: 15 }),
  ],
  collections: [{ id: "abc", name: "Coleção", ids: new Set([1, 3]) }],
  genres: [],
};
test("pesquisa ignora acentos e filtros usam dados conhecidos", () => {
  const ids = (f, q = "", s = "default") => api.selectGames(fixture, f, q, s).map((g) => g.id);
  assert.deepEqual(ids("all", "ACAO"), [1]);
  assert.deepEqual(ids("recent"), [3, 1]);
  assert.deepEqual(ids("installed"), [1]);
  assert.deepEqual(ids("unplayed"), [2]);
  assert.deepEqual(ids("complete"), [3]);
  assert.deepEqual(ids("favorites"), [3]);
  assert.deepEqual(ids("collection:abc"), [1, 3]);
  assert.deepEqual(ids("tag:19"), [1]);
  assert.deepEqual(ids("multi"), [1]);
  assert.deepEqual(ids("single"), []);
});
test("arte aceita apenas a pasta local do jogo correto", () => {
  const u = api.localArt(10, ["https://example.org/1.jpg", "/assets/11/1.jpg"], "hash/library_hero.jpg");
  assert.equal(u, "https://steamloopback.host/assets/10/hash/library_hero.jpg");
  assert.equal(api.localArt(10, ["/assets/10/../11/x.png"]), undefined);
  assert.equal(api.localArt(-1, [], "x.png"), undefined);
});
test("dados ausentes não produzem percentuais, datas ou ações fictícias", () => {
  assert.equal(api.progress(undefined, 40), undefined);
  assert.equal(api.progress(0, 0), undefined);
  assert.equal(api.progress(41, 40), undefined);
  assert.deepEqual(api.progress(0, 20), { done: 0, total: 20 });
  assert.equal(api.hours(undefined), undefined);
  assert.equal(api.lastPlayed(0), undefined);
  assert.equal(api.actionFor(g(1, "X", { status: 32 })), undefined);
  assert.equal(api.actionFor(g(1, "X", { status: 11, installed: true })).url, "steam://run/1");
  assert.equal(api.actionFor(g(1, "X", { status: 9, installed: false })).url, "steam://install/1");
});
test("desinstalação exige instalação local atual e pede confirmação da Steam", () => {
  const calls = [];
  const local = { installed: true, clientid: "0" };
  const previous = globalThis.window;
  function dialog(ids, owner, confirmPassword, clientId) {
    // ShowUninstallDialog() usa #UninstallDialog_Title na implementação nativa.
    calls.push([ids, owner, confirmPassword, clientId]);
  }
  globalThis.window = {
    appStore: { GetAppOverviewByAppID: (id) => (id === 10 ? { local_per_client_data: local } : undefined) },
    MILLENNIUM_API: { findModuleExport: (check) => [() => {}, dialog].find(check) },
  };
  try {
    const installed = g(10, "X", { installed: true });
    const request = api.uninstallAction(installed);
    assert.equal(api.uninstallAction(g(10, "X", { installed: false })), undefined);
    assert.equal(api.uninstallAction(g(11, "Y", { installed: true })), undefined);
    assert.deepEqual(calls, []);
    request();
    assert.deepEqual(calls, [[[10], window, false, "0"]]);
    local.installed = false;
    assert.throws(request, /instalação local/i);
    assert.equal(calls.length, 1);
  } finally {
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  }
});
test("a grade limita a quantidade de cards com bibliotecas de 5.000 jogos", () => {
  for (const w of [360, 820, 1280, 1920, 2560, 3440, 3840]) {
    const start = api.gridWindow(5000, w, 0, 720, 146, 15, 69);
    const last = api.gridWindow(5000, w, start.total - 720, 720, 146, 15, 69);
    assert.equal(start.start, 0);
    assert.ok(last.end * last.columns >= 5000);
    assert.ok((last.end - last.start) * last.columns < 300);
    assert.ok((last.columns - 1) * 15 + last.columns * 146 <= Math.max(w, 146));
  }
  assert.equal(api.gridWindow(0, 1000, 0, 700, 146, 15, 69).total, 0);
});
test("JSON tem versão, limita intervalos e ignora chaves desconhecidas", () => {
  assert.deepEqual(api.decode(api.encode(api.defaults)), api.defaults);
  assert.throws(() => api.decode('{"project":"Steam Next","version":4,"settings":{}}'));
  const p = api.sanitize({
    accent: "url(file:)",
    cover: 9000,
    railWidth: 1,
    enabled: "false",
    font: "invalida",
    surprise: 1,
  });
  assert.equal(p.accent, api.defaults.accent);
  assert.equal(p.cover, 235);
  assert.equal(p.railWidth, 152);
  assert.equal(p.enabled, true);
  assert.ok(!("surprise" in p));
});
test("presets, desempenho e contraste", () => {
  const e = (x) => api.effective({ ...api.defaults, ...x });
  assert.ok(e({ preset: "Cinematic Mode" }).height > e({}).height);
  assert.ok(e({ preset: "Compact Mode" }).cover < e({}).cover);
  assert.equal(e({ preset: "OLED Black" }).bg, "#000000");
  assert.equal(e({ performance: true }).dynamic, false);
  assert.equal(e({ reduce: true }).motion, false);
  assert.equal(api.ink("#ffffff"), "#000000");
  assert.equal(api.ink("#000000"), "#ffffff");
  assert.equal(api.dominant(new Uint8ClampedArray([30, 30, 30, 255])), undefined);
  assert.match(api.dominant(new Uint8ClampedArray([205, 29, 41, 255])), /^#[0-9a-f]{6}$/);
});
test("calendário usa uma única última sessão por jogo e atravessa meses", () => {
  const toEpoch = (d) => d.getTime() / 1000,
    end = new Date(2026, 10, 3, 18);
  const out = api.lastSessionDays(
    [
      g(1, "A", { last: toEpoch(new Date(2026, 9, 31)) }),
      g(2, "B", { last: toEpoch(end) }),
      g(3, "C", { last: 0 }),
    ],
    end,
    4,
  );
  assert.deepEqual(
    out.map((x) => x.count),
    [1, 0, 0, 1],
  );
});
