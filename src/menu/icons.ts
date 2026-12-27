import { paths, type IconName } from "../ui/icons";

const icons: [IconName, RegExp][] = [
  ["plus", /^(adicionar a|add to)$/],
  ["tools", /^gerenciar$/],
  ["home", /^p[áa]gina inicial\b/],
  ["compass", /^((lista|fila) (de )?descob|discovery queue)/],
  ["calendar", /^(calend[áa]rio|personal calendar|your calendar)\b/],
  ["list", /^(listas|tabelas|charts|top sellers)\b/],
  ["chat", /^(discuss[oõ]es|discussions)\b/],
  ["tools", /^(oficina|workshop)\b/],
  ["cart", /^(mercado|market|community market)\b/],
  ["screen", /^(transmiss[oõ]es|broadcasts?)\b/],
  ["activity", /^(atividade|activity)\b/],
  ["friends", /^(grupos|groups)\b/],
  ["image", /^(conte[úu]do|content)\b/],
  ["trophy", /^(ins[ií]gnias|badges)\b/],
  ["box", /^(invent[áa]rio|inventory)\b/],
  ["replay", /^(replay steam|steam replay)\b/],
  ["user", /^(detalhes da conta|account details)\b/],
  ["wallet", /^(ver (a )?minha carteira|view (my )?wallet)\b/],
  ["swap", /^((mudar|trocar) (de )?conta|(change|switch) account)\b/],
  ["power", /^((finalizar|terminar|encerrar) sess[ãa]o|sign out|log out)\b/],
  ["screen", /^(este dispositivo|this device)\b/],
  ["play", /^(jogar em um tablet|play on a tablet)/],
  ["trash", /^(desinstalar|uninstall|excluir|delete)\b/],
  [
    "settings",
    /^(configura[cç][oõ]es|defini[cç][oõ]es|settings|properties|propriedades|prefer[eê]ncias|manage|gerir)\b/,
  ],
  ["cart", /^(loja|shop|store|ver jogos na loja|browse (the )?store)\b/],
  ["search", /^(procurar|pesquisar|buscar|search|find)\b/],
  [
    "friends",
    /^(adicionar amigo|add friend|ver lista de amigos|view friends|amigos|friends|invite|convidar)\b/,
  ],
  [
    "chat",
    /^(chat|conversar|enviar mensagem|send message|abrir conversa|open chat)\b/,
  ],
  ["user", /^(ver .*perfil|view .*profile|my profile|perfil|profile)\b/],
  ["down", /^(downloads?|baixar|instalar|install|retomar download)\b/],
  [
    "star",
    /^(favoritos?|favou?rites?|adicionar aos favoritos|remover dos favoritos|.*lista de desejos|.*wishlist)\b/,
  ],
  ["grid", /^(biblioteca|library|cole[cç][oõ]es|collections|big picture)\b/],
  ["home", /^(in[ií]cio|home|destaques|featured)\b/],
  [
    "image",
    /^(enviar imagem|send image|capturas|screenshots?|carregar imagem)\b/,
  ],
  ["play", /^(jogar|play|launch|iniciar o jogo)\b/],
  ["info", /^(ajuda|help|news|not[ií]cias|suporte|support|sobre|about)\b/],
  [
    "plus",
    /^(adicionar jogo|add .*game|criar|create|new channel|novo canal)\b/,
  ],
];

export function iconForLabel(label: string) {
  const name = label.trim().toLocaleLowerCase("pt-BR");
  return icons.find(([, test]) => test.test(name))?.[0];
}

const trayIcons = [
  [
    "friends",
    /^(comunidade|community|atividade dos amigos|friend activity)\b/i,
  ],
  [
    "screen",
    /^(modo big picture|big picture|sair do modo big picture|exit big picture)\b/i,
  ],
  ["vr", /^(steam\s?vr|vr)\b/i],
  ["power", /^(sair do steam|encerrar o steam|exit steam|quit steam)\b/i],
  ["console", /^(consola|console)\b/i],
  ["image", /^(capturas de (ecrã|tela)|screenshots?)\b/i],
  ["drive", /^(servidores|servers)\b/i],
] as const;

export function iconForTrayLabel(label: string) {
  const text = label.trim();
  return (
    trayIcons.find(([, test]) => test.test(text))?.[0] ?? iconForLabel(text)
  );
}

const masks = new Map<IconName, string>();
export function iconMask(icon: IconName) {
  const cached = masks.get(icon);
  if (cached) return cached;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[icon]}"/></svg>`;
  const mask = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  masks.set(icon, mask);
  return mask;
}
