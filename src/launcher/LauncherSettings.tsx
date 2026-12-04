import { React } from "../compatibility/contracts";
import { launcherPrefs, ranges, saveLauncher, subscribeLauncher, type LauncherPrefs } from "./settings";
const fields: [keyof LauncherPrefs, string][] = [
  ["header", "Ativar Header 2.0"],
  ["compactHeader", "Barra superior compacta"],
  ["labels", "Textos das abas"],
  ["console", "Exibir Consola quando disponível"],
  ["headerHeight", "Altura da barra superior"],
  ["footer", "Ativar Footer 2.0"],
  ["compactFooter", "Barra inferior compacta"],
  ["footerHeight", "Altura da barra inferior"],
  ["downloads", "Detalhes das transferências"],
  ["online", "Contagem de amigos online"],
  ["unread", "Contagem de mensagens não lidas"],
  ["opacity", "Opacidade das barras"],
  ["blur", "Desfoque"],
  ["motion", "Animar os controles"],
];
export function LauncherSettings() {
  const p = React.useSyncExternalStore(subscribeLauncher, launcherPrefs);
  return (
    <>
      {fields.map(([key, label]) => {
        const value = p[key],
          id = "sn-launcher-" + key,
          range = ranges[key];
        return (
          <div className="sn-field" key={key}>
            <label htmlFor={id}>{label}</label>
            {typeof value === "boolean" ? (
              <input
                id={id}
                type="checkbox"
                role="switch"
                checked={value}
                onChange={(e) => saveLauncher({ [key]: e.target.checked })}
              />
            ) : (
              range && (
                <span className="sn-range">
                  <input
                    id={id}
                    type="range"
                    min={range[0]}
                    max={range[1]}
                    value={value}
                    onChange={(e) => saveLauncher({ [key]: Number(e.target.value) })}
                  />
                  <output htmlFor={id}>
                    {value}
                    {key === "opacity" ? "%" : " px"}
                  </output>
                </span>
              )
            )}
          </div>
        );
      })}
      <div className="sn-system-actions">
        <button onClick={() => saveLauncher({ header: false, footer: false })}>
          Restaurar barras originais
        </button>
      </div>
    </>
  );
}
