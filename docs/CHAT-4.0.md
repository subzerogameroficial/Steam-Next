# Chat 4.0

Abra **Aparência do chat → Chat Studio 4.0** no cabeçalho da conversa ou na lista de amigos. As mudanças aparecem enquanto a conversa está aberta. Pela lista de amigos, o modelo rápido é aplicado ao perfil global. Pelo cabeçalho, o modelo é aplicado ao tipo da conversa ativa.

- **Modern Chat** mantém as mensagens em linhas abertas, com as suas à direita e as recebidas à esquerda. Cada grupo mantém o cabeçalho nativo com nome e horário na mesma linha.
- **Bubble Chat** aplica uma superfície a cada mensagem. Os avatares ficam do lado de fora e o horário fica ao lado do texto quando couber. Horários suplementares usam o timestamp do próprio componente da Steam.
- Os perfis **Global**, **Privado** e **Grupo** podem ter seu próprio modelo, densidade e preferências. Um campo sem substituição acompanha o perfil global. Os presets incluem Modern Default, Modern Compact, Bubble Premium, Bubble Minimal e OLED Chat.

## Compatibilidade e validação

- O tema usa os grupos de mensagens produzidos pela Steam. Isso preserva limites por remetente, data e eventos nativos. O controle de agrupamento no Studio altera o espaçamento interno desses grupos. O avatar e o nome do grupo continuam sendo fornecidos pelo cabeçalho nativo.
- O cabeçalho, as abas, o compositor, as reações, as ações de mídia, os marcadores temporais e o botão de mensagens recentes continuam sendo componentes da Steam. O tema acrescenta texto de horário apenas quando encontra um timestamp válido e o componente não traz um horário individual.
- O teste de navegador usa conversas privadas e de grupo de demonstração, as classes dos componentes nativos e o CSS da instalação local da Steam. Cobriu 320, 400, 480, 640, 800, 1024 e 1440 px em escalas simuladas de 100%, 150% e 200%. Também verificou links longos, texto bidirecional, mídia, histórico com mais de 300 mensagens, alterações persistentes entre contextos e troca de modo mantendo a mensagem visível. DPI físico, múltiplos monitores e conversas reais na sessão da Steam ainda precisam de validação.
