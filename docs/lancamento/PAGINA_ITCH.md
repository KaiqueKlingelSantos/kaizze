# Página do KAIZZE no itch.io

> **Confira no itch.io.** Não consegui abrir o site do itch.io daqui (a rede
> desta sessão não chega lá). Os nomes dos campos abaixo vêm do que eu sei do
> formulário deles e podem ter mudado. Onde estiver marcado "(confira)", siga o
> que a tela mostrar.

## 1. O pacote

O itch.io mostra jogos de navegador dentro de uma moldura (iframe) de outro
domínio. O site do KAIZZE **proíbe ser aberto dentro de outra página**: é uma
proteção contra golpes de "clique escondido" (clickjacking) e fica como está.

Por isso o pacote do itch.io é um **lançador**: uma página leve, com a cara do
jogo, que abre o KAIZZE oficial numa aba nova.

- **Criar sala** abre `kaizze.vercel.app/jogar`.
- **Entrar** com o código abre `kaizze.vercel.app/sala/CÓDIGO`. Aceita minúsculas
  e espaços, e avisa se o código estiver errado.
- Se o navegador bloquear a aba nova, aparece o endereço para tocar ou copiar.
- Funciona deitado (janela do computador) e em pé (celular).
- Não carrega nada de fora: fonte e imagem vão dentro do zip (3 arquivos, ~105 KB).

Para gerar o zip:

```bash
npm run build:itch
```

Sai em `dist-itch/kaizze-itch.zip`. Quando houver domínio próprio:

```bash
KAIZZE_SITE_URL=https://seu-dominio.com.br npm run build:itch
```

O teste `npm run test:itch` simula o itch (página de outro endereço com
moldura e sandbox) e confere tudo isso, inclusive o caso de aba bloqueada.

**E se um dia quiser o jogo rodando dentro do itch?** Seria preciso liberar o
site para ser emoldurado pelo domínio dos jogos do itch.io. Esse domínio é
compartilhado por todos os jogos de lá, então qualquer jogo publicado no itch
poderia emoldurar o KAIZZE. O risco é baixo (não há pagamento nem dado sensível
no jogo), mas é real. Só faço isso com sua aprovação.

## 2. Passo a passo

1. Crie a conta no itch.io (se ainda não tiver) e vá em **Upload new project** (confira).
2. Preencha os campos da seção 3.
3. Em **Uploads**, envie `kaizze-itch.zip` e marque **This file will be played in the browser** (confira).
4. Em **Embed options** (confira):
   - tamanho da janela: **960 × 600**;
   - marque **Mobile friendly**, com orientação livre ou "deitado e em pé";
   - botão de tela cheia e "abrir em tela cheia": desligados (o jogo abre em aba nova);
   - barras de rolagem: desligadas.
5. Suba a capa e as capturas (seção 5).
6. Salve como **Draft** (rascunho), abra a página, teste Criar sala e Entrar
   no computador **e** no celular. Só então mude para **Public**.

## 3. Campos

| Campo | O que colocar |
|---|---|
| Title | `KAIZZE` |
| Project URL | `kaizze` (fica `seu-usuario.itch.io/kaizze`) |
| Short description or tagline | `Um de vocês não sabe onde está. Dedução social para 3 a 10 amigos na call.` |
| Classification | Games |
| Kind of project | HTML |
| Release status | **In development** enquanto colhe opiniões; troque para **Released** depois |
| Pricing | **No payments** (doação ou preço é monetização: só com sua decisão) |
| Genre | Other (ou o mais próximo de "dedução social"/"party game" na lista) |
| Tags | `social-deduction`, `party-game`, `multiplayer`, `online`, `mystery`, `detective`, `spy`, `browser`, `mobile`, `portuguese` (até onde o limite deixar) |
| Languages | Portuguese (Brazil) |
| Inputs | Mouse, Touchscreen, Keyboard |
| Multiplayer | Server-based networked multiplayer; jogadores: 3 a 10 (confira) |
| Average session | About a half-hour (uma noite de 3 partidas) (confira) |
| Comments | **Ligados**: são a sua caixa de opiniões |
| Visibility | Draft até testar; depois Public |

Se aparecer a pergunta sobre **uso de IA generativa**, responda com
sinceridade: o código foi feito com ajuda de IA. Sobre as imagens, você é quem
sabe a origem de cada uma.

**Não cite o modo "Campeão secreto" (League of Legends) nesta página.** É
conteúdo de fã de outra empresa. No site ele tem o aviso da Riot, mas numa
vitrine de jogos é melhor deixar fora.

## 4. Descrição (cole no campo Description)

```text
Um de vocês não sabe onde está.

KAIZZE é um jogo de dedução social para jogar com amigos numa chamada de voz.
Todos recebem o mesmo local secreto (uma biblioteca, um churrasco na laje, uma
colônia em Marte), menos o espião. Na sua vez, você faz uma pergunta para
alguém. Pergunte demais e o espião descobre onde vocês estão. Pergunte de
menos e ele passa despercebido.

COMO JOGAR
1. Alguém cria a sala e manda o link no grupo.
2. Cada um abre no próprio celular ou computador e vê a sua carta em segredo.
3. Perguntem e respondam em voz alta, um de cada vez.
4. Votem em quem vocês acham que é o espião. Se você for o espião, adivinhe o
   local antes que te peguem.

O QUE TEM
- 3 a 10 jogadores, cada um no seu aparelho
- 162 locais em 16 categorias, ou uma lista criada pela sala
- Regras ajustáveis: número de espiões, tempo da rodada, categorias
- Sem cadastro e sem baixar nada
- Mesa 3D (beta) e visuais que você desbloqueia jogando

O botão abre o jogo numa aba nova, no site oficial (kaizze.vercel.app).
Por enquanto, só em português.

Achou um problema ou tem uma ideia? Deixe nos comentários.
Privacidade: https://kaizze.vercel.app/privacidade
```

Versão curta em inglês, para quem cair na página de fora (opcional, depois do texto em português):

```text
One of you doesn't know where you are. KAIZZE is a social deduction party game
for 3–10 friends on a voice call: everyone gets the same secret location except
the spy. Ask, answer, vote. Free, no sign-up, phone or computer.
Currently in Brazilian Portuguese only.
```

## 5. Imagens

Todas em [`imagens/`](imagens/), tiradas de uma partida real rodando aqui
(nomes inventados, sem o modo de LoL).

| Arquivo | Uso |
|---|---|
| `capa-itch.jpg` (1260 × 1000) | **Cover image**. Mesma proporção do tamanho que o itch costuma pedir (630 × 500), em dobro para ficar nítida (confira) |
| `1-mesa-3d.jpg` | 1ª captura: a mesa 3D na hora da pergunta |
| `2-carta-do-espiao.jpg` | A carta secreta do espião |
| `3-votacao.jpg` | Votação convocada |
| `4-espiao-descoberto.jpg` | Espião descoberto, com a última chance de acertar o local |
| `5-resultado.jpg` | Tela de resultado |
| `6-sala-de-espera.jpg` | Sala de espera em 3D com 7 jogadores |
| `7-celular-mesa.jpg` | A mesa 3D no celular |

Para gerar a capa de novo (com o site rodando localmente):

```bash
OG_WIDTH=1260 OG_HEIGHT=1000 OG_ZOOM=1.2 OG_OUT=docs/lancamento/imagens/capa-itch.jpg APP_URL=http://localhost:4173 node scripts/og-image.mjs
```

Quando o vídeo curto estiver pronto, suba no YouTube e cole o link em
**Gameplay video or trailer**.

## 6. Primeira publicação no diário (Devlog), opcional

```text
KAIZZE chegou ao itch.io

Um jogo de dedução social para jogar na call com 3 a 10 amigos. Ainda está em
desenvolvimento: se algo travar, confundir ou parecer chato, conta nos
comentários. Cada comentário vira correção.
```
