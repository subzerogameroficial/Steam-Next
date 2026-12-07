import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
const buildResult = await build({
  stdin: {
    contents:
      'export {fold,availability} from "./src/friends/native";export {matchFilter} from "./src/friends/directory";export {chatDefaults,decodeChat,resolveChatProfile,sanitizeChat} from "./src/friends/chat-preferences";export {defaults} from "./src/settings/preferences";export {messageDate} from "./src/friends/history";',
    resolveDir: process.cwd(),
  },
  platform: "node",
  format: "esm",
  bundle: true,
  write: false,
});
const { fold, availability, matchFilter, chatDefaults, decodeChat, resolveChatProfile, sanitizeChat, defaults, messageDate } = await import(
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
test("O Chat Studio migra o modo antigo e valida os perfis de conversa separadamente", () => {
  const profile = decodeChat({
    global: { textSize: 98, lineHeight: 1.512, unknown: 4 },
    private: { mode: "modern", avatarSize: 0 },
    group: { mode: "unsupported", textSize: 11, incoming: "url(invalid)" },
  }, "bubble");
  assert.equal(profile.global.mode, "bubble");
  assert.equal(profile.global.textSize, 20);
  assert.equal(profile.global.lineHeight, 1.5);
  assert.ok(!Object.hasOwn(profile.global, "unknown"));
  assert.deepEqual(profile.private, { mode: "modern", avatarSize: 0 });
  assert.deepEqual(profile.group, { textSize: 12 });
  assert.deepEqual(sanitizeChat({ bubbleWidth: 300, outgoing: "#102030", ownAvatar: "true" }),
    { bubbleWidth: 90, outgoing: "#102030" });
});

test("Conversas acompanham o modo visual e preservam ajustes explícitos", () => {
  const legacy = decodeChat({
    global: { ...chatDefaults, mode: "bubble" },
    private: { ...chatDefaults, background: "#221e28" },
    group: { density: "comfortable" },
  });
  const compact = { ...defaults, preset: "Compact Mode" };
  assert.equal(resolveChatProfile(legacy, compact, "private").density, "compact");
  assert.equal(resolveChatProfile(legacy, compact, "private").compactHeader, true);
  assert.equal(resolveChatProfile(legacy, compact, "group").density, "comfortable");
  assert.equal(resolveChatProfile(legacy, compact, "group").mode, "bubble");

  const oled = { ...defaults, preset: "OLED Black" };
  assert.equal(resolveChatProfile(legacy, oled, "private").background, "#221e28");
  assert.equal(resolveChatProfile(legacy, oled, "group").background, "#000000");
  assert.equal(resolveChatProfile(legacy, oled, "group").incoming, "#141414");
  const explicit = decodeChat({ version: 2, global: { background: defaults.background } });
  assert.equal(resolveChatProfile(explicit, oled, "group").background, defaults.background);

  const cinema = { ...defaults, preset: "Cinematic Mode" };
  assert.equal(resolveChatProfile(legacy, cinema, "private").density, "spacious");
  assert.equal(resolveChatProfile(decodeChat(null), defaults, "group").density, "comfortable");
});

test("O histórico só apresenta horários derivados de timestamps válidos da Steam", () => {
  assert.equal(messageDate(1765112400)?.toISOString(), "2025-12-07T13:00:00.000Z");
  for (const value of [0, null, -1, NaN, 1.5, "1765112400", 2 ** 32])
    assert.equal(messageDate(value), undefined);
});
test("Os estados offline e ocupado são distinguíveis", () => {
  const off = { persona: { is_online: false } },
    busy = { persona: { is_online: true, m_ePersonaState: 2 } };
  assert.equal(availability(off), "offline");
  assert.equal(availability(busy), "busy");
  assert.ok(matchFilter("Offline", off, false));
  assert.ok(!matchFilter("Online", off, false));
});
