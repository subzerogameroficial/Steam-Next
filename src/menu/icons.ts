import { paths, type IconName } from "../ui/icons";

const icons: [IconName, RegExp][] = [
  ["info", /^(informa[cç][oõ]es da partida|game info|view game info)\b/],
  // The presence picker joins the status and description without whitespace.
  ["hidden", /^(invis[ií]vel|invisible)/],
  ["power", /^off-?line/],
  ["screen", /^(adicionar atalho|criar atalho|add desktop shortcut|create desktop shortcut)/],
  ["drive", /^(explorar arquivos|explorar ficheiros|browse local files|browse installed files)/],
  ["shield", /^(marcar como privado|desmarcar como privado|mark as private|unmark as private)/],
  ["swap", /^(troca|enviar proposta de troca|send (a )?trade offer)\b/],
  ["box", /^(ver invent[aá]rio|view inventory)\b/],
  ["block", /^desfazer amizade\b/],
  ["mic", /^iniciar conversa por voz\b/],
  ["search", /^encontrar jogos\b/],
  ["friends", /^central da comunidade\b/],
  ["power", /^(sair|exit|quit|go off-?line|ficar off-?line)\b/],
  ["swap", /^(verificar atualiza|procurar atualiza|check for .*updates|trocar\b|trade\b)/],
  ["replay", /^(restaurar|restore|desfazer|undo|refazer|redo)\b/],
  ["stack", /^(millennium|gerenciador de biblioteca do millennium|gestor de biblioteca do millennium)\b/],
  ["hidden", /^(jogos ocultos|hidden games|ocultar|hide)\b/],
  ["music", /^(trilhas sonoras|bandas sonoras|soundtracks?)\b/],
  ["screen", /^(modo (compacto|big picture)|small mode|large mode|big picture mode)\b/],
  ["friends", /^(jogadores|players|comunidade|community)\b/],
  ["drive", /^(servidores|game servers|servers)\b/],
  ["info", /^(novidades|informa[cç][oõ]es do sistema|system information|steam support)\b/],
  ["image", /^(grava[cç][oõ]es|recordings|game recording|enviar captura|send .*screenshot)\b/],
  ["userPlus", /^(enviar pedido de amizade|add a friend|send friend request|adicionar (um )?amigo|adicionar participante)/],
  ["edit", /^(editar|edit|adicionar alcunha|adicionar apelido|add nickname|rename|renomear)\b/],
  ["moon", /^(ausente|away|n[aã]o perturbe|do not disturb)\b/],
  ["user", /^(online|dispon[ií]vel|available)\b/],
  ["grid", /^((exibir|ver|mostrar) (a )?biblioteca|view library)\b/],
  ["wallet", /^(ativar .*carteira|redeem .*wallet)/],
  ["key", /^(ativar|activate)\b/],
  ["gift", /^(gerenciar presentes|gerir presentes|manage gifts)\b/],
  ["shield", /^(pol[ií]tica de privacidade|privacy policy|denunciar|report)\b/],
  ["document", /^(informa[cç][oõ]es legais|acordo de assinatura|relat[oó]rio do sistema|legal|steam subscriber agreement|system report)\b/],
  ["close", /^(fechar|close|cancelar|cancel)\b/],
  ["mic", /^(iniciar (um )?chat de voz|start voice chat|voice call|chamada de voz|microfone|microphone)\b/],
  ["bell", /^(notifica[cç][oõ]es|notifications)\b/],
  ["block", /^(bloquear|block|remover como amigo|remove friend|silenciar|mute)\b/],
  ["recent", /^(nomes recentes|recent names|recentemente|recently)\b/],
  ["stack", /^(categorizar|categorize|mover para|move to)\b/],
  ["copy", /^(copiar|copy|duplicar|duplicate)\b/],
  ["document", /^(colar|paste|notas|notes)\b/],
  ["play", /^(entrar (no jogo|na partida)|iniciar jogo|join game|assistir|watch)\b/],
  ["cart", /^(p[áa]gina na loja|store page)\b/],
  ["friends", /^(central comunit[áa]ria|community hub)\b/],
  ["plus", /^(adicionar (um )?jogo|add a game|adicionar (a|à) )/],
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
  const name = label.trim().replace(/\s+/g, " ").toLocaleLowerCase("pt-BR");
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
