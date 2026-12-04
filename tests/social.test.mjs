import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
const buildResult = await build({
  stdin: {
    contents:
      'export {fold,availability} from "./src/friends/native";export {matchFilter} from "./src/friends/directory";',
    resolveDir: process.cwd(),
  },
  platform: "node",
  format: "esm",
  bundle: true,
  write: false,
});
const { fold, availability, matchFilter } = await import(
  "data:text/javascript;base64," +
    Buffer.from(buildResult.outputFiles[0].contents).toString("base64")
);
test("Pesquisa social ignora acentos, caixa e espaços externos", () =>
  assert.equal(fold("  AÇÃO e Fórum  "), "acao e forum"));
test("Presença e filtros preservam a sobreposição de jogo e ausência", () => {
  const friend = {
    persona: { is_ingame: true, is_online: true, is_awayOrSnooze: true },
  };
  assert.equal(availability(friend), "away");
  for (const f of ["Online", "Jogando", "Ausentes", "Todos", "Favoritos"])
    assert.ok(matchFilter(f, friend, true));
  assert.ok(!matchFilter("Offline", friend, true));
  assert.ok(!matchFilter("Favoritos", friend, false));
});
test("Os estados offline e ocupado são distinguíveis", () => {
  const off = { persona: { is_online: false } },
    busy = { persona: { is_online: true, m_ePersonaState: 2 } };
  assert.equal(availability(off), "offline");
  assert.equal(availability(busy), "busy");
  assert.ok(matchFilter("Offline", off, false));
  assert.ok(!matchFilter("Online", off, false));
});
