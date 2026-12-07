import { React } from "../compatibility/contracts";
import { navigate, type Game } from "../compatibility/library";
import { bounds, choices, decode, defaults, encode, presets, save, type Field, type Prefs } from "./preferences";
import { Icon } from "../ui/icons";
import { LauncherSettings } from "../launcher/LauncherSettings";
import { MenuSelect } from "../menu/MenuSelect";
const presetOptions = {
  "Modern Library": "Biblioteca moderna",
  "Cinematic Mode": "Modo cinematográfico",
  "Compact Mode": "Modo compacto",
  "OLED Black": "Preto OLED",
};
const categories: Record<string, [Field, string][]> = {
  Aparência: [
    ["preset", "Modo de visualização"],
    ["accent", "Cor principal"],
    ["background", "Cor de fundo"],
    ["glass", "Opacidade do vidro"],
    ["blur", "Desfoque"],
    ["radius", "Arredondamento"],
    ["shadow", "Sombras"],
    ["font", "Tipografia"],
    ["textSize", "Tamanho do texto"],
    ["dynamic", "Usar as cores da arte"],
  ],
  Biblioteca: [
    ["cover", "Largura das capas"],
    ["gap", "Espaçamento dos cards"],
    ["density", "Densidade da grade"],
    ["banner", "Banner cinematográfico"],
    ["height", "Altura do banner"],
    ["heroSource", "Jogo em destaque"],
    ["heroId", "Escolher jogo"],
    ["recent", "Continuar jogando"],
    ["collections", "Atalhos de coleções"],
    ["stats", "Estatísticas nos cards e no banner"],
    ["order", "Ordem das seções"],
  ],
  Navegação: [
    ["rail", "Menu lateral"],
    ["railWidth", "Largura do menu"],
    ["autoHide", "Recolher o menu ao sair"],
    ["icons", "Ícones no menu expandido"],
  ],
  "Interface do Launcher": [],
  Animações: [
    ["animations", "Ativar animações"],
    ["speed", "Duração"],
    ["strength", "Elevação dos cards"],
    ["hover", "Animar ao passar o mouse"],
    ["transitions", "Transições de página"],
  ],
  Desempenho: [
    ["performance", "Modo desempenho"],
    ["noBlur", "Desativar desfoque"],
    ["noShadow", "Desativar sombras"],
    ["noDynamic", "Desativar cores dinâmicas"],
    ["reduce", "Reduzir animações"],
    ["limit", "Reduzir pré-carregamento visual"],
  ],
  Sistema: [],
};
export function Settings({ p, games, close }: { p: Prefs; games: Game[]; close: () => void }) {
  const [tab, setTab] = React.useState("Aparência"),
    [transfer, setTransfer] = React.useState<"export" | "import" | null>(null),
    [json, setJson] = React.useState(""),
    [message, setMessage] = React.useState("");
  const dialog = React.useRef<HTMLDialogElement>(null),
    text = React.useRef<HTMLTextAreaElement>(null);
  React.useLayoutEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);
  const select = (tab: string) => {
    setTab(tab);
    setTransfer(null);
    setMessage("");
  };
  function field(k: Field, title: string) {
    if (k === "heroId" && p.heroSource !== "Seleção manual") return null;
    const v = p[k],
      id = "sn-pref-" + k;
    let control: React.ReactNode;
    if (k === "heroId")
      control = (
        <MenuSelect id={id} label={title} value={String(p.heroId)}
          onChange={(value) => save({ heroId: Number(value) })}
          groups={[{ options: [["0", "Escolha um jogo"], ...games.map((g) => [String(g.id), g.name] as const)] }]} />
      );
    else if (choices[k])
      control = (
        <MenuSelect id={id} label={title} value={String(v)}
          onChange={(value) => save({ [k]: value })}
          groups={[{ options: k === "preset"
            ? presets.map((value) => [value, presetOptions[value]])
            : choices[k]!.map((value) => [value, value]) }]} />
      );
    else if (typeof v === "boolean")
      control = (
        <input
          id={id}
          type="checkbox"
          role="switch"
          checked={v}
          onChange={(e) => save({ [k]: e.target.checked })}
        />
      );
    else if (typeof v === "number" && bounds[k])
      control = (
        <span className="sn-range">
          <input
            id={id}
            type="range"
            min={bounds[k]![0]}
            max={bounds[k]![1]}
            value={v}
            onChange={(e) => save({ [k]: Number(e.target.value) })}
          />
          <output htmlFor={id}>
            {v}
            {k === "speed" ? " ms" : k === "shadow" || k === "glass" ? "%" : " px"}
          </output>
        </span>
      );
    else
      control = (
        <input id={id} type="color" value={String(v)} onChange={(e) => save({ [k]: e.target.value })} />
      );
    return (
      <div className="sn-field" key={k}>
        <label htmlFor={id}>{title}</label>
        {control}
      </div>
    );
  }
  function apply(text: string) {
    try {
      const next = decode(text);
      save(next, true);
      setMessage("Configurações importadas.");
      setTransfer(null);
    } catch (e) {
      setMessage(
        e instanceof SyntaxError ? "O texto precisa ser um JSON válido." : String((e as Error).message),
      );
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(json);
      setMessage("JSON copiado.");
    } catch {
      text.current?.focus();
      text.current?.select();
      setMessage("Pressione Ctrl+C para copiar o texto selecionado.");
    }
  }
  return (
    <dialog
      ref={dialog}
      className="sn-dialog"
      aria-labelledby="sn-settings-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === dialog.current) {
          const b = dialog.current!.getBoundingClientRect();
          if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) close();
        }
      }}
    >
      <div className="sn-dialog-head">
        <div>
          <h2 id="sn-settings-title">Configurações do Steam Next</h2>
        </div>
        <button className="sn-iconbtn" title="Fechar" aria-label="Fechar configurações" onClick={close}>
          <Icon name="close" />
        </button>
      </div>
      <div className="sn-settings-body">
        <nav aria-label="Categorias de configurações">
          {Object.keys(categories).map((t) => (
            <button className={tab === t ? "current" : ""} key={t} onClick={() => select(t)}>
              {t}
            </button>
          ))}
        </nav>
        <section>
          <h3>{tab}</h3>
          {tab === "Interface do Launcher" && <LauncherSettings />}
          {categories[tab].map(([k, t]) => field(k, t))}
          {tab === "Sistema" && (
            <>
              <div className="sn-field sn-language-field">
                <div>
                  <strong>Idioma da Steam</strong>
                  <small>Escolha português do Brasil ou outro idioma na interface da Steam.</small>
                </div>
                <button type="button" onClick={() => navigate("steam://settings/interface")}>
                  Alterar idioma
                  <Icon name="right" size={14} />
                </button>
              </div>
              <p>
                As preferências ficam neste cliente Steam. O atalho Ctrl+Alt+N permite reativar a interface.
              </p>
              <div className="sn-system-actions">
                <button
                  onClick={() => {
                    setJson(encode(p));
                    setTransfer("export");
                    setMessage("");
                  }}
                >
                  Exportar configurações
                </button>
                <button
                  onClick={() => {
                    setJson("");
                    setTransfer("import");
                    setMessage("");
                  }}
                >
                  Importar configurações
                </button>
              </div>
              {transfer && (
                <div className="sn-transfer">
                  <label htmlFor="sn-json">
                    {transfer === "export" ? "JSON das configurações" : "Cole o JSON exportado"}
                  </label>
                  <textarea
                    id="sn-json"
                    ref={text}
                    value={json}
                    readOnly={transfer === "export"}
                    onChange={(e) => setJson(e.target.value)}
                  />
                  {transfer === "export" ? (
                    <button onClick={copy}>Copiar JSON</button>
                  ) : (
                    <>
                      <button onClick={() => apply(json)}>Aplicar JSON</button>
                      <label className="sn-file">
                        Abrir arquivo JSON
                        <input
                          type="file"
                          accept=".json,application/json"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (f && f.size <= 65536) apply(await f.text());
                            else setMessage("Escolha um arquivo JSON de até 64 KB.");
                          }}
                        />
                      </label>
                    </>
                  )}
                </div>
              )}
              <div className="sn-system-actions second">
                <button
                  onClick={() => {
                    save(defaults, true);
                    setMessage("Padrões restaurados.");
                  }}
                >
                  Restaurar padrões
                </button>
                <button
                  onClick={() => {
                    close();
                    save({ enabled: false });
                  }}
                >
                  Restaurar interface original
                </button>
              </div>
            </>
          )}
          {message && <p role="status">{message}</p>}
        </section>
      </div>
    </dialog>
  );
}
