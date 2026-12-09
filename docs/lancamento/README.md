# Lançamento: do teste com amigos à primeira divulgação

Material para tirar o KAIZZE do "funciona" e levar a pessoas de verdade.
Nada aqui muda o site publicado.

| Arquivo | Para quê |
|---|---|
| [ROTEIRO_PLAYTEST.md](ROTEIRO_PLAYTEST.md) | Como fazer o teste com 5 a 8 amigos e o que anotar |
| [PAGINA_ITCH.md](PAGINA_ITCH.md) | Textos, campos e passo a passo da página no itch.io |
| [ROTEIRO_VIDEO.md](ROTEIRO_VIDEO.md) | Três roteiros de vídeo curto vertical e os cuidados antes de postar |
| [imagens/](imagens/) | Capa do itch.io e 7 capturas de uma partida real (rodada aqui, com nomes inventados) |
| `itch/index.html` | O lançador que vai no zip do itch.io (`npm run build:itch`) |

## Ordem sugerida

1. **Teste com amigos** ([roteiro](ROTEIRO_PLAYTEST.md)). Mande a ficha preenchida
   e eu corrijo o que aparecer antes de qualquer divulgação.
2. **Decida sobre o servidor.** Leia "O servidor dorme" abaixo.
3. **Página no itch.io** como rascunho, confira e publique ([passo a passo](PAGINA_ITCH.md)).
4. **Vídeo curto** gravado numa partida de verdade ([roteiros](ROTEIRO_VIDEO.md)).
5. **Posts em comunidades**, sempre na sua conta, com o link do site ou do itch.io.
6. **Acompanhe as métricas** (`docs/OPERATIONS.md`, seção 8). Se as pessoas
   voltam no dia seguinte, vale investir em inglês e em outras plataformas.

## O servidor dorme

O servidor está no plano gratuito do Render, que desliga depois de uns 15
minutos sem visitas. Quem chega depois disso espera cerca de um minuto até ele
ligar, e as salas abertas somem quando ele reinicia.

Existe uma tarefa no GitHub (`.github/workflows/keepalive.yml`) feita para
visitar o servidor a cada 10 minutos. Na prática o GitHub atrasa tarefas
agendadas: de 02/12 a 09/12/2026 ela rodou só de 2 a 4 vezes por dia, com
intervalos de 5 a 12 horas. Ou seja, não mantém o servidor acordado.

Saídas, todas decisão sua:

- **Plano pago do Render** (o mais barato custa por volta de US$ 7/mês). O
  servidor não dorme e as atualizações não derrubam as salas por tanto tempo.
  É a saída mais confiável para divulgar.
- **Monitor externo gratuito** (serviços de "uptime" que visitam um endereço
  a cada 5 minutos), apontado para `https://kaizze-backend.onrender.com/health`.
  Custa zero, mas exige criar conta num serviço de terceiros e depende das
  regras do plano gratuito do Render, que podem mudar.

Enquanto nada disso estiver feito: antes de uma partida marcada, abra o site
um ou dois minutos antes para o servidor acordar.

## O que eu não fiz, porque é com você

- Criar contas, publicar páginas, postar vídeos ou comentar em comunidades.
- Comprar plano, domínio ou qualquer serviço.
- Enviar o KAIZZE a uma plataforma: o zip e os textos estão prontos, o envio é seu.
