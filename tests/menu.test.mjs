import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";

const { outputFiles } = await build({
  stdin: {
    contents:
      'export {iconForLabel, iconForTrayLabel} from "./src/menu/icons"; export {positionMenu} from "./src/menu/position";',
    resolveDir: process.cwd(),
  },
  platform: "node",
  bundle: true,
  format: "esm",
  write: false,
});
const { iconForLabel, iconForTrayLabel, positionMenu } = await import(
  "data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64")
);

test("Ícones de ações reais reconhecem os rótulos da Steam em português e inglês", () => {
  assert.equal(iconForLabel("Biblioteca"), "grid");
  assert.equal(iconForLabel("  Ver lista de amigos (12 online)"), "friends");
  assert.equal(iconForLabel("DOWNLOADS"), "down");
  assert.equal(iconForLabel("View my profile"), "user");
  assert.equal(iconForLabel("Desinstalar..."), "trash");
  assert.equal(iconForLabel("Steam Deck"), undefined);
});

test("A bandeja identifica atalhos específicos e reutiliza ícones dos outros menus", () => {
  assert.equal(iconForTrayLabel("Comunidade"), "friends");
  assert.equal(iconForTrayLabel("Big Picture"), "screen");
  assert.equal(iconForTrayLabel("SteamVR"), "vr");
  assert.equal(iconForTrayLabel("Sair do Steam"), "power");
  assert.equal(iconForTrayLabel("Loja"), "cart");
});

test("Menus próprios ficam dentro da janela e abrem acima quando falta espaço abaixo", () => {
  const panel = {
    ownerDocument: { defaultView: { innerWidth: 480, innerHeight: 300 } },
    style: {},
    offsetHeight: 120,
    offsetWidth: 230,
  };
  positionMenu(panel, { right: 478, top: 258, bottom: 290 });
  assert.equal(panel.style.left, "242px");
  assert.equal(panel.style.top, "132px");
  positionMenu(panel, { x: 476, y: 293 });
  assert.equal(panel.style.left, "242px");
  assert.equal(panel.style.top, "172px");
});
