# Operação do KAIZZE

Guia do que fica fora do código: monitoramento, deploys, backup e segurança das
contas. Cada item leva poucos minutos e só precisa ser feito uma vez.

## 1. Saber se o site caiu (monitor gratuito)

Use um monitor externo, por exemplo o **UptimeRobot** (plano gratuito):

1. Crie a conta em uptimerobot.com e clique em **Add New Monitor**.
2. Tipo **HTTP(s)**, URL `https://kaizze-backend.onrender.com/health`, intervalo **5 minutos**.
3. Em **Alert Contacts**, deixe seu e-mail marcado.
4. Repita para a página: a URL do site na Vercel.

Bônus: esse monitor também mantém o servidor do Render acordado. Assim o jogo
não depende só da rotina "Manter servidor acordado" do GitHub, que o GitHub
desliga em repositórios sem commits por 60 dias.

O `/health` responde `{"status":"ok","version":"abc1234",...}`. O campo
`version` é o commit que está no ar: compare com o último commit no GitHub
para saber se uma atualização já subiu.

`forwardedHops` (quantos proxies a visita atravessou) deve ser igual a
`trustProxy` (a variável `TRUST_PROXY` do Render). Hoje os dois devem ser **3**.
Se forem diferentes, o servidor não enxerga o IP real dos jogadores: os limites
por IP passam a valer para todos juntos. Corrija `TRUST_PROXY` em Render →
`kaizze-backend` → **Environment**.

## 2. Publicar só depois que os testes passarem

- **Render (servidor):** serviço `kaizze-backend` → **Settings** → **Build & Deploy**
  → **Auto-Deploy** → escolha **After CI Checks Pass**. O Render passa a esperar o
  CI do GitHub (testes, lint e as partidas automáticas) antes de publicar.
- **Vercel (página):** o build da Vercel já roda a checagem de tipos. Quando ela
  falha, a Vercel mantém no ar a última versão boa e manda um e-mail ("Production
  deployment failed"), sem derrubar o site. Se o seu plano tiver **Deployment
  Checks** (Project Settings), ative para exigir o CI também.

## 3. Backup semanal do banco

O workflow **Backup do banco** (`.github/workflows/backup.yml`) roda toda
segunda-feira e guarda uma cópia por 30 dias em **Actions → Backup do banco →
artefato `backup-banco`**. Para ativar:

1. GitHub → repositório → **Settings** → **Secrets and variables** → **Actions** →
   **New repository secret**:
   - `BACKUP_DATABASE_URL`: a mesma `DATABASE_URL` do Render (Session pooler).
   - `BACKUP_PASSPHRASE` (recomendado): uma senha longa para criptografar o arquivo.
     Guarde-a num gerenciador de senhas: sem ela, o backup não abre.
2. Em **Actions → Backup do banco → Run workflow**, rode uma vez para testar.

Restaurar (num banco vazio):

```bash
gpg -d kaizze-AAAAMMDD-HHMM.sql.gz.gpg | gunzip | psql "$DATABASE_URL"
```

## 4. Segurança das contas

Quem entra numa destas contas controla o jogo inteiro:

- Ative a **verificação em duas etapas** no GitHub, Vercel, Render e Supabase.
- Apague chaves de API que não usa (Render → Account Settings → API Keys).
- Senha do banco forte e única. Se trocar, atualize `DATABASE_URL` no Render e
  `BACKUP_DATABASE_URL` no GitHub.

## 5. Aparecer no Google

O site já tem `robots.txt`, `sitemap.xml`, título e link canônico por página, e
imagem de prévia para links. Falta só avisar o Google (uma vez):

1. Entre em **search.google.com/search-console** com sua conta Google.
2. **Adicionar propriedade** → **Prefixo do URL** → `https://kaizze.vercel.app`.
3. Verifique pelo método **Tag HTML**: copie só o valor de `content` e peça para
   colocá-lo no `frontend/index.html` (é público, não é senha).
4. Em **Sitemaps**, envie `sitemap.xml`.

O Google costuma levar de alguns dias a semanas para mostrar o site.

A imagem de prévia (`frontend/public/og.jpg`) sai da própria página inicial.
Se o visual da página mudar, gere de novo com o site rodando localmente:

```bash
APP_URL=http://localhost:5173 node scripts/og-image.mjs
```

## 6. Antes de enviar código

```bash
npm run check
```

Roda a checagem de tipos, o lint e todos os testes de unidade (os testes de
banco usam `TEST_DATABASE_URL`). As partidas automáticas rodam no CI:

```bash
APP_URL=http://localhost:5173 node scripts/e2e.mjs
APP_URL=http://localhost:5173 node scripts/e2e-modes.mjs
```

## 7. Quando algo der errado

| Sintoma | Onde olhar |
|---|---|
| Site não abre | Vercel → Deployments (o último deve estar **Ready**) |
| "Conectando…" para sempre | Render → Events/Logs; `/health` do servidor |
| `database: down` no `/health` | Supabase → projeto pausado? Network Bans? |
| Partida some após atualização | Normal só se a sala ficou 30 min parada; veja os logs `sala restaurada` |
| E-mail "deployment failed" | GitHub → Actions: o CI mostra o erro; o site segue na versão anterior |

## 8. Métricas de uso

O servidor conta, por dia (horário de Brasília), quantas vezes cada coisa
aconteceu. Só números: sem apelido, IP ou identificador.

| Evento | Quem conta | Quando |
| --- | --- | --- |
| `session_started` | navegador | primeira página de cada sessão (aba aberta até fechar) |
| `user_registered` | servidor | perfil criado |
| `tutorial_completed` | navegador | fechou o tutorial da primeira partida |
| `room_created` / `room_joined` | servidor | sala criada / alguém entrou numa sala |
| `invite_sent` | navegador | copiou o link ou o código da sala |
| `invite_accepted` | navegador | entrou na sala pelo link do convite |
| `match_started` / `match_completed` | servidor | partida começou / terminou com resultado |
| `match_abandoned` | servidor | partida encerrada sem resultado (anfitrião encerrou, faltou gente ou a sala fechou) |
| `returned_d1` / `returned_d7` / `returned_d30` | servidor | um perfil voltou 1, 7 ou 30 dias depois de criado |
| `profile_active` | servidor | perfil criado ou primeira visita do dia de um perfil (sem saber qual) |
| `client_error` | servidor | um navegador relatou um erro (a mensagem fica só no log do Render) |
| `cosmetic:<tipo>:<item>` | servidor | entrou numa sala com esse enfeite (o que o servidor aceitou; os padrões não contam) |

Retenção D1 de um dia = `returned_d1` do dia seguinte ÷ `user_registered`
daquele dia. Os eventos do navegador vêm separados por aparelho (`mobile`,
`tablet`, `desktop`); os do servidor aparecem como `all`. Quem usa "não
rastrear" no navegador não envia os eventos do navegador, e a rota pública
aceita qualquer envio da lista, então trate esses números como aproximados.

**Ligar a leitura (uma vez):** gere uma chave longa no seu computador e
coloque em Render → serviço → Environment → `METRICS_TOKEN`. Não coloque a
chave no código nem em mensagens.

```bash
node -e "console.log(require('crypto').randomBytes(24).toString('hex'))"
```

**Ler os números dos últimos 30 dias** (troque o endereço e a chave):

```bash
curl -H "Authorization: Bearer SUA_CHAVE" "https://SEU-SERVICO.onrender.com/api/metrics?days=30"
```

A resposta traz `totals` (soma do período por evento) e `rows` (um item por
dia, evento e aparelho). As contagens ficam na memória e são gravadas a cada
minuto e quando o servidor desliga; a leitura grava o que estiver pendente
antes de responder.

**Painel (`/admin` no site).** Abra `https://kaizze.vercel.app/admin` e digite
a mesma chave do `METRICS_TOKEN`. A chave fica só naquela aba (some quando ela
fecha) e vai só no cabeçalho do pedido ao servidor. Quem protege os números é o
servidor: sem a chave certa ele responde 401 e a página não mostra nada. A
página fica fora dos buscadores. Mostra os totais do período (7, 30 ou 90 dias),
taxa de conclusão e de abandono, retenção D1/D7/D30, partidas concluídas por dia
(com a tabela dia a dia), aparelhos, enfeites mais usados e o estado do
servidor agora (versão, tempo ligado, banco, conectados). O tempo fora do ar ao
longo dos dias precisa de um monitor externo.

