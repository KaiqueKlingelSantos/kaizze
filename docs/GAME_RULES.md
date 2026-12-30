# Regras do KAIZZE

## Preparação

1. O anfitrião cria a sala e compartilha o código (6 caracteres) ou o link de convite.
2. São necessários de **3 a 10 jogadores**. Recomenda-se uma chamada de voz (Discord, Meet…).
3. O anfitrião configura a partida. Somente ele altera configurações e inicia.

## Configurações

| Opção | Valores | Padrão |
| --- | --- | --- |
| Jogadores (limite da sala) | 3–10 | 8 |
| Espiões | 1 (até 4 jogadores), até 2 (5–7), até 3 (8–10) | 1 |
| Duração da investigação | 3–15 min | 8 min |
| Duração da votação | 20–120 s | 45 s |
| Modo | **Clássico** (local + função) / **Sem funções** (só o local) | Clássico |
| Votação antecipada | Sim / Não | Sim |
| Desempate | Nova votação / Favorece o espião | Nova votação |
| Categorias | Qualquer combinação com ≥ 5 locais | Todas |

Se a quantidade de espiões configurada exceder o permitido para o número real de jogadores, o servidor usa o máximo permitido.

## Distribuição de papéis

- O servidor sorteia um local das categorias escolhidas e os espiões.
- Investigadores recebem o local (e, no modo clássico, uma função dentro dele).
- Espiões recebem apenas a informação de que são espiões. Com mais de um espião, eles **não sabem** quem é o outro.
- Cada jogador revela o próprio cartão e confirma "Estou pronto". A investigação começa quando todos os conectados confirmam, ou automaticamente após 90 s.

## Investigação

- Um jogador aleatório começa. Na sua vez, ele escolhe alguém e faz uma pergunta em voz alta.
- Quem respondeu passa a perguntar.
- **Não vale devolver**: não se pode perguntar para quem acabou de te perguntar (regra aplicada com 4+ jogadores).
- **Passar a vez**: quem está com a vez (ou o anfitrião) pode passar; a vez vai para o próximo jogador conectado. Se quem tem a vez cair, qualquer jogador pode passar.
- Todos veem a lista pública de locais possíveis e podem riscar os descartados (marcação local, privada).

## Votação

**Antecipada** — durante a investigação, cada jogador pode convocar **uma** votação por partida (se permitido). O cronômetro pausa.

**Final** — abre automaticamente quando o cronômetro zera.

Durante a votação:

- Cada jogador vota em quem acredita ser o espião. Não é possível votar em si mesmo nem mudar o voto.
- Todos veem *quem já votou*, nunca *em quem*.
- A votação fecha quando todos os conectados votam ou o tempo acaba.

Apuração:

| Situação | Votação antecipada | Votação final |
| --- | --- | --- |
| Um mais votado, que é espião | Investigadores vencem (se tiver mais da metade dos votos) | Investigadores vencem |
| Um mais votado, inocente | Espião vence (se tiver mais da metade dos votos) | Espião vence |
| Mais votado sem mais da metade dos votos | Investigação continua com o tempo restante | Vale o mais votado |
| Empate + regra "nova votação" (1ª rodada) | Nova votação só entre os empatados | Idem |
| Empate persistente ou regra "favorece o espião" | Investigação continua com o tempo restante | Espião vence |
| Nenhum voto | Investigação continua | Espião vence |

Na votação antecipada, "mais da metade" conta quem está votando: quem caiu e
não voltou deixa de contar. Exemplo com 6 jogadores: são precisos 4 votos na
mesma pessoa. Assim um voto sozinho (às vezes o do próprio espião) não encerra a
partida enquanto os outros ainda pensam.

Com múltiplos espiões, acusar **qualquer** espião dá a vitória aos investigadores.

## Palpite do espião

A qualquer momento da investigação, o espião pode arriscar o local:

- **Acertou** → espião vence.
- **Errou** → investigadores vencem.

## Desistências e conexão

- Jogador desconectado tem 90 s para voltar (20 s no lobby). Recarregar a página reconecta automaticamente.
- Saída definitiva de um **espião** (e não sobrar nenhum espião) → investigadores vencem.
- Se restarem **menos de 3 jogadores** → partida cancelada, sem vencedor, volta ao lobby.
- Saída do anfitrião → o jogador conectado mais antigo assume.
- O anfitrião pode **encerrar** a partida a qualquer momento (cancelada, sem estatísticas).

## Fim de partida

A tela de resultado mostra vencedor, motivo, espião(ões), local, contagem de votos, quem votou em quem e estatísticas (duração, perguntas, rodadas, votações). O anfitrião pode **jogar novamente** (novo sorteio, mesmas regras) ou **voltar ao lobby da sala**.

## Nível e experiência

Quem tem perfil ganha experiência a cada partida: **10** por jogar, **+15** por
vencer e **+10** a mais por vencer como espião. O nível sai do total (nível 2
com 60, nível 3 com 180, nível 4 com 360: cada nível pede 60 a mais que o
anterior). O cálculo usa as estatísticas que o servidor já guarda; o resultado
mostra quanto a partida rendeu.

**Partida curta não conta no perfil.** Para somar em estatísticas, enfeites e
nível, a investigação precisa ter durado pelo menos **1 minuto** ou ter tido
pelo menos **3 perguntas**. Mais curta que isso (por exemplo, o espião acerta o
local em 20 segundos), a partida vale normalmente no placar da sala, mas não
entra no perfil nem no histórico. Assim ninguém "fabrica" vitórias jogando
sozinho com várias abas.

## Conquistas

Metas com barra de progresso no perfil. Só reconhecimento: nenhuma dá vantagem
no jogo. Contam a partir de 30/12/2026 (as partidas anteriores não guardavam
votos nem sequências) e só com partidas que contam no perfil.

| Conquista | Meta |
|---|---|
| Primeira pista / Faro fino | Votar num espião na última votação da partida: 1 / 10 partidas |
| Última cartada / Sangue frio | Acusado, acertar o local na última chance: 1 / 5 vezes |
| Embalado / Imparável | Vencer 3 / 5 partidas seguidas (a sequência volta a zero ao perder) |
| Veterano | Jogar 100 partidas até o fim |

## Missões

Duas missões do dia (trocam à meia-noite de Brasília) e uma da semana (troca na
segunda-feira). Todo mundo tem as mesmas missões no mesmo dia. Contam só as
partidas que entram no perfil. Recompensa: experiência para o nível (+30 por
missão do dia, +100 pela da semana), nenhuma vantagem no jogo.

| Do dia (2 por dia, em rodízio) | Da semana (1, em rodízio) |
|---|---|
| Termine 3 partidas | Termine 15 partidas |
| Vote no espião certo | Vote no espião certo em 5 partidas |
| Faça 3 perguntas a quem ainda não tinha sido perguntado | Faça 12 perguntas a quem ainda não tinha sido perguntado |
| Vença uma partida, de qualquer lado | |

"Quem ainda não tinha sido perguntado" vale dentro de cada partida: premia
incluir todo mundo na conversa.

## Personalização (enfeites)

Quem tem perfil desbloqueia itens jogando. A escolha fica salva no aparelho
e vai junto ao entrar numa sala; o servidor confere as estatísticas do perfil
e mostra aos outros **apenas** o que já foi conquistado (convidados sem perfil
ficam com o visual padrão). Regras em `shared/src/cosmetics.ts`.

| Tipo | Item | Como desbloquear |
|---|---|---|
| Moldura | Bronze / Prata / Ouro | Jogue 1 / 10 / 30 partidas |
| Moldura | Neon | Vença 5 vezes como investigador |
| Moldura | Sombra | Vença 3 vezes como espião |
| Adesivo | Lupa / Estrela | Jogue 3 / 20 partidas |
| Adesivo | Distintivo / Raio | Vença 1 / 15 vezes como investigador |
| Adesivo | Máscara | Vença 1 vez como espião |
| Adesivo | Coroa | Some 25 vitórias |
| Título | Recruta / Interrogador / Lenda | Jogue 1 / 15 / 50 partidas |
| Título | Detetive | Vença 3 vezes como investigador |
| Título | Mestre do disfarce | Vença 5 vezes como espião |
| Título | Agente duplo | Vença 5 vezes de cada lado |

## Modo "Campeão secreto" (League of Legends, fã)

Em vez de um local, o segredo da partida é um **campeão de LoL**. O jogo tem
o elenco completo (171 campeões de 14 regiões), e cada partida sorteia **24**
deles para a lista, sempre com o campeão secreto no meio; na partida seguinte
a lista é outra. Todos os investigadores recebem o mesmo campeão e respondem
como ele, sem dizer o nome; o espião vê os 24 campeões possíveis e pode
arriscar o palpite a qualquer momento, como no modo normal. Escolha em
**Regras da partida → Modo de jogo → Campeão secreto**. Só nomes: nenhuma arte
ou logo da Riot.
