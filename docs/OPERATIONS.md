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
