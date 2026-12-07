import {
  chatBounds, chatChoices, chatDefaults, chatPresets, chatProfile, hasOverride, updateChat,
  type ChatField, type ChatPrefs, type ChatScope,
} from "./chat-preferences";

const groups: readonly [string, readonly [ChatField, string][]][] = [
  ["Tipografia", [
    ["textSize", "Texto (px)"], ["weight", "Peso do texto"], ["lineHeight", "Altura da linha"],
    ["nameSize", "Nome (px)"], ["timeSize", "Horário (px)"], ["timeContrast", "Contraste do horário (%)"],
  ]],
  ["Avatares", [
    ["avatarSize", "Tamanho (px, 0 = automático)"], ["avatarShape", "Formato"],
    ["presence", "Exibir presença nativa"], ["ownAvatar", "Meu avatar nos balões"],
  ]],
  ["Mensagens", [
    ["rowGap", "Entre mensagens (px, 0 = automático)"], ["groupGap", "Entre grupos (px, 0 = automático)"],
    ["grouped", "Manter próximas as mensagens do grupo"], ["privateNames", "Nome recebido no Bubble Chat privado"],
    ["timestamps", "Exibição dos horários"], ["highlightOwn", "Destacar minhas mensagens no Modern Chat"],
  ]],
  ["Bubble Chat", [
    ["incoming", "Cor recebida"], ["outgoing", "Cor enviada"], ["radius", "Arredondamento (px)"],
    ["bubbleX", "Padding horizontal (px)"], ["bubbleY", "Padding vertical (px)"], ["bubbleWidth", "Largura máxima (%)"],
    ["timePosition", "Posição dos horários"], ["ownName", "Meu nome no chat privado"],
  ]],
  ["Modern Chat", [
    ["hover", "Destaque ao passar o mouse"], ["avatarAlign", "Alinhamento do avatar"],
    ["avatarGap", "Espaço entre avatar e texto (px)"], ["compactHeader", "Cabeçalho compacto"],
  ]],
  ["Aparência geral", [
    ["background", "Fundo da conversa"], ["opacity", "Opacidade das superfícies (%)"],
    ["motion", "Animações do chat"], ["scrollbar", "Barra de rolagem"], ["separators", "Linhas nos separadores"],
  ]],
];

function make<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  return element;
}

function select(options: Readonly<Record<string, string>>, value: string) {
  const input = make("select");
  for (const [key, label] of Object.entries(options)) input.add(new Option(label, key));
  input.value = value;
  return input;
}

function labeled(text: string, child: HTMLElement) {
  const label = make("label");
  label.className = "sns-studio-field";
  label.append(make("span", text), child);
  return label;
}

export function chatStudio(initialScope: ChatScope, onResize: () => void) {
  let scope = initialScope;
  const panel = make("div");
  panel.className = "sns-studio";
  const scopeInput = select({ global: "Todas as conversas", private: "Conversas privadas", group: "Grupos e canais" }, scope);
  const content = make("div");
  panel.append(labeled("Aplicar a", scopeInput), content);
  scopeInput.onchange = () => { scope = scopeInput.value as ChatScope; render(); onResize(); };

  function render() {
    const p = chatProfile(scope);
    const opened = new Set([...content.querySelectorAll<HTMLDetailsElement>("details[open]")].map((d) => d.dataset.group));
    const presetInput = select({
      "": "Escolher preset",
      ...Object.fromEntries(Object.keys(chatPresets).map((key) => [key, key])),
    }, "");
    presetInput.options[0].disabled = true;
    presetInput.onchange = () => {
      const preset = chatPresets[presetInput.value as keyof typeof chatPresets];
      updateChat(scope, { ...(scope === "global" ? { mode: "modern" } : chatDefaults), ...preset }, true);
      render();
      content.querySelector("select")?.focus();
      onResize();
    };
    const model = select(chatChoices.mode!, p.mode);
    model.onchange = () => updateChat(scope, { mode: model.value as ChatPrefs["mode"] });
    const density = select(chatChoices.density!, p.density);
    density.onchange = () => updateChat(scope, { density: density.value });
    const state = make("p", scope === "global" ? "Os campos sem ajustes acompanham o modo de visualização do Steam Next." :
      hasOverride(scope) ? "Ajustes próprios deste tipo de conversa." : "Este tipo acompanha os ajustes globais até você mudar um valor.");
    state.className = "sns-mode-hint";
    content.replaceChildren(labeled("Presets", presetInput), labeled("Modelo", model), labeled("Densidade", density), state);
    for (const [title, fields] of groups) {
      const section = make("details");
      section.dataset.group = title;
      section.open = opened.has(title);
      section.ontoggle = onResize;
      section.append(make("summary", title));
      for (const [field, label] of fields) {
        const value = p[field];
        const choices = chatChoices[field];
        const input = choices ? select(choices, String(value)) : make("input");
        if (input instanceof HTMLInputElement) {
          const bounds = chatBounds[field];
          input.type = typeof value === "boolean" ? "checkbox" : bounds ? "number" : "color";
          if (bounds) {
            input.min = String(chatDefaults[field] === 0 ? 0 : bounds[0]);
            input.max = String(bounds[1]);
            input.step = String(chatDefaults[field] === 0 ? 1 : bounds[2]);
          }
          if (typeof value === "boolean") input.checked = value;
          else input.value = String(value);
        }
        input.onchange = () => {
          if (input instanceof HTMLInputElement && input.type === "number" && !Number.isFinite(input.valueAsNumber)) {
            input.value = String(chatProfile(scope)[field]);
            return;
          }
          const value = input instanceof HTMLInputElement && input.type === "checkbox" ? input.checked :
            input instanceof HTMLInputElement && input.type === "number" ? input.valueAsNumber : input.value;
          updateChat(scope, { [field]: value });
          if (input instanceof HTMLInputElement && input.type === "number") input.value = String(chatProfile(scope)[field]);
          if (scope !== "global") state.textContent = "Ajustes próprios deste tipo de conversa.";
        };
        section.append(labeled(label, input));
      }
      content.append(section);
    }
    const reset = make("button", scope === "global" ? "Restaurar padrões" : "Usar ajustes globais");
    reset.className = "sn-menu-item sns-studio-reset";
    reset.type = "button";
    reset.onclick = () => { updateChat(scope, null, true); render(); content.querySelector("select")?.focus(); onResize(); };
    content.append(reset);
  }

  render();
  return panel;
}
