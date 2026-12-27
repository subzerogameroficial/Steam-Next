import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";

const { outputFiles } = await build({
  stdin: {
    contents:
      'export {iconForLabel, iconForTrayLabel} from "./src/menu/icons"; export {positionMenu} from "./src/menu/position"; export {placeRootMenus} from "./src/launcher/rootMenuPlacement";',
    resolveDir: process.cwd(),
  },
  platform: "node",
  bundle: true,
  format: "esm",
  write: false,
});
const { iconForLabel, iconForTrayLabel, positionMenu, placeRootMenus } = await import(
  "data:text/javascript;base64," + Buffer.from(outputFiles[0].contents).toString("base64")
);

test("Ícones de ações reais reconhecem os rótulos da Steam em português e inglês", () => {
  assert.equal(iconForLabel("Biblioteca"), "grid");
  assert.equal(iconForLabel("Adicionar a"), "plus");
  assert.equal(iconForLabel("Gerenciar"), "tools");
  assert.equal(iconForLabel("Propriedades..."), "settings");
  assert.equal(iconForLabel("  Ver lista de amigos (12 online)"), "friends");
  assert.equal(iconForLabel("DOWNLOADS"), "down");
  assert.equal(iconForLabel("View my profile"), "user");
  assert.equal(iconForLabel("Desinstalar..."), "trash");
  assert.equal(iconForLabel("Steam Deck"), undefined);
});

test("Navegação e conta têm ícones em português e inglês", () => {
  for (const [pt, en] of [
    ["Página inicial", "Home"], ["Lista de descobrimento", "Discovery Queue"],
    ["Calendário pessoal", "Personal Calendar"], ["Listas", "Charts"],
    ["Discussões", "Discussions"], ["Oficina", "Workshop"], ["Mercado", "Market"],
    ["Transmissões", "Broadcasts"], ["Atividade", "Activity"], ["Grupos", "Groups"],
    ["Conteúdo", "Content"], ["Insígnias", "Badges"], ["Inventário", "Inventory"],
    ["Replay Steam", "Steam Replay"], ["Detalhes da conta: exemplo", "Account details: demo"],
    ["Ver a minha Carteira", "View my wallet"], ["Trocar conta...", "Change account"],
    ["Finalizar sessão...", "Sign out"],
  ]) {
    assert.ok(iconForLabel(pt), pt);
    assert.equal(iconForLabel(pt), iconForLabel(en), en);
  }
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

test("O menu principal posiciona seus popups ao lado sem afetar outros menus", () => {
  let notify;
  const shown = [];
  const visible = [];
  const changes = [];
  const manager = {
    GetAllMenus: () => shown,
    GetVisibleMenus: () => visible,
    OnMenusChanged: {
      Register(update) {
        notify = update;
        return { Unregister: () => { notify = undefined; } };
      },
    },
  };
  const root = { querySelector: () => button };
  const button = {
    parentElement: root,
    matches: (selector) => selector === ".RootMenuButton",
    __reactFiber$test: { return: { dependencies: { firstContext: { memoizedValue: manager } } } },
  };
  function popup(title, anchor, flags) {
    const options = { title, ...flags };
    return { options, position: { element: anchor, options } };
  }
  const steam = popup("Steam Root Menu", button, { bOverlapHorizontal: true });
  const store = popup("Store Supernav", { parentElement: {} }, { bOverlapHorizontal: true });
  shown.push(steam, store);
  const dispose = placeRootMenus(root, active => changes.push(active));
  visible.push(steam);
  notify();
  notify();
  assert.deepEqual(changes, [steam]);
  visible[0] = store;
  notify();
  assert.deepEqual(changes, [steam, undefined]);
  assert.equal(steam.options.bOverlapHorizontal, false);
  assert.equal(steam.options.bOverlapVertical, true);
  assert.equal(store.options.bOverlapHorizontal, true);

  const help = popup("Help Root Menu", button, { bFitToWindow: false });
  shown.push(help);
  notify();
  assert.equal(help.options.bFitToWindow, true);
  visible[0] = help;
  notify();
  assert.equal(changes.at(-1), help);
  shown.shift();
  notify();
  assert.deepEqual(steam.options, { title: "Steam Root Menu", bOverlapHorizontal: true });
  dispose();
  assert.equal(changes.at(-1), undefined);
  assert.equal(notify, undefined);
  assert.deepEqual(help.options, { title: "Help Root Menu", bFitToWindow: false });
});
