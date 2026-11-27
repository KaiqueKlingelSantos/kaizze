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
| Um mais votado, que é espião | Investigadores vencem | Investigadores vencem |
| Um mais votado, inocente | Espião vence | Espião vence |
| Empate + regra "nova votação" (1ª rodada) | Nova votação só entre os empatados | Idem |
| Empate persistente ou regra "favorece o espião" | Investigação continua com o tempo restante | Espião vence |
| Nenhum voto | Investigação continua | Espião vence |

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
