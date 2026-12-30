/**
 * Teste ponta a ponta: uma partida completa com 5 jogadores pela interface real,
 * cada um em um contexto de navegador isolado (como 5 pessoas diferentes).
 *
 * Pré-requisito: backend e frontend rodando.
 *   APP_URL=http://localhost:5173 node scripts/e2e.mjs
 * Capturas de tela ficam em scripts/.screens/
 */
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const APP = process.env.APP_URL ?? 'http://localhost:5173';
const OUT = new URL('./.screens/', import.meta.url).pathname;
const NAMES = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa'];
mkdirSync(OUT, { recursive: true });

const step = (msg) => console.log(`  ✓ ${msg}`);
const shot = (page, name) => page.screenshot({ path: `${OUT}${name}.png` });

const browser = await chromium.launch();
const errors = [];
try {
  const players = [];
  for (let i = 0; i < NAMES.length; i++) {
    const ctx = await browser.newContext({
      viewport: i === 4 ? { width: 390, height: 844 } : { width: 1440, height: 900 },
      deviceScaleFactor: 2,
    });
    await ctx.addInitScript(() => localStorage.setItem('kaizze.tutorial.v1', '1'));
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`${NAMES[i]}: ${e.message}`));
    players.push({ name: NAMES[i], page });
  }
  const [host, ...guests] = players;

  // 1. Anfitrião cria a sala
  await host.page.goto(`${APP}/jogar`);
  await host.page.getByLabel('Apelido').fill(host.name);
  await host.page.getByRole('button', { name: /Criar sala/ }).last().click();
  await host.page.waitForURL(/\/sala\/[A-Z2-9]{6}$/);
  const code = host.page.url().split('/').pop();
  step(`sala criada: ${code}`);

  // 2. Convidados entram pelo link de convite
  for (const g of guests) {
    await g.page.goto(`${APP}/sala/${code}`);
    await g.page.getByLabel('Apelido').fill(g.name);
    await g.page.getByRole('button', { name: 'Entrar na sala' }).click();
    await g.page.getByText('Código da sala').waitFor();
  }
  await host.page.getByText('5/8 agentes').waitFor();
  step('5 jogadores na sala de espera');
  await shot(host.page, 'e2e-01-sala-espera');
  await shot(guests[3].page, 'e2e-01-sala-espera-mobile');

  // Somente o anfitrião vê o botão de iniciar
  if (await guests[0].page.getByRole('button', { name: 'Iniciar partida' }).count()) {
    throw new Error('convidado não deveria ver "Iniciar partida"');
  }

  // 3. Início e revelação
  await host.page.getByRole('button', { name: 'Iniciar partida' }).click();
  let spy = null;
  for (const p of players) {
    await p.page.getByRole('button', { name: 'Revelar meu papel' }).first().click();
    await p.page.waitForTimeout(700);
    p.isSpy = (await p.page.getByText('Você é o infiltrado').count()) > 0;
    if (p.isSpy) spy = p;
  }
  const investigators = players.filter((p) => !p.isSpy);
  if (!spy || investigators.length !== 4) throw new Error('distribuição de papéis inesperada');
  step(`papéis revelados — espião: ${spy.name}`);
  await shot(spy.page, 'e2e-02-revelacao-espiao');
  await shot(investigators[0].page, 'e2e-02-revelacao-investigador');

  // Sigilo: o nome do local nunca aparece no DOM do espião
  const location = (await investigators[0].page.getByTestId('location-name').first().textContent()).trim();
  const spyHtml = await spy.page.content();
  if (spyHtml.includes(location)) throw new Error('o local apareceu na tela do espião durante a revelação');
  step(`sigilo ok — local "${location}" ausente na tela do espião`);

  for (const p of players) await p.page.getByRole('button', { name: 'Estou pronto' }).click();
  await host.page.getByRole('timer').waitFor();
  step('investigação iniciada');

  // 4. Dois turnos de pergunta e resposta
  let previousAsker = null;
  for (let t = 0; t < 3; t++) {
    // As telas entram com animação: procura quem está com a vez por até 5 s.
    let asker = null;
    for (let tries = 0; !asker && tries < 25; tries++) {
      for (const p of players) {
        if (await p.page.getByText('Sua vez de perguntar!').count()) asker = p;
      }
      if (!asker) await host.page.waitForTimeout(200);
    }
    if (!asker) throw new Error('ninguém está com a vez');
    const target = players.find((p) => p !== asker && p !== previousAsker);
    await asker.page.getByRole('button', { name: `Perguntar para ${target.name}` }).click();
    await target.page.getByRole('button', { name: /Respondi/ }).waitFor();
    if (t === 0) {
      await host.page.waitForTimeout(1800); // espera a vinheta sair
      await shot(host.page, 'e2e-03-investigacao');
    }
    await target.page.getByRole('button', { name: /Respondi/ }).click();
    previousAsker = asker;
    await target.page.getByText('Sua vez de perguntar!').waitFor();
    step(`turno ${t + 1}: ${asker.name} → ${target.name}`);
  }
  await shot(guests[3].page, 'e2e-03-investigacao-mobile');

  // 5. Votação antecipada: investigadores acusam o espião
  const caller = investigators[0];
  await caller.page.getByRole('button', { name: 'Convocar votação' }).click();
  await caller.page.getByRole('button', { name: 'Convocar agora' }).click();
  await host.page.getByText('Quem é o').waitFor();
  step(`votação convocada por ${caller.name}`);

  for (const p of players) {
    const accused = p.isSpy ? investigators[0].name : spy.name;
    await p.page.getByRole('button', { name: `Acusar ${accused}` }).click();
    if (p === investigators[1]) await shot(p.page, 'e2e-04-votacao');
    await p.page.getByRole('button', { name: 'Confirmar voto' }).click();
    if (p !== players[players.length - 1]) await p.page.getByText('Voto registrado').waitFor();
  }
  step('5 votos registrados');

  // 5b. Última chance: o espião descoberto arrisca um local errado
  await spy.page.getByText('Última chance: onde vocês estão?').waitFor();
  await host.page.getByText(/era o espião!|Última chance/).first().waitFor();
  await shot(spy.page, 'e2e-04b-ultima-chance-espiao');
  await shot(investigators[0].page, 'e2e-04c-ultima-chance-investigador');
  const options = spy.page.locator('div.grid button');
  const total = await options.count();
  for (let i = 0; i < total; i++) {
    if ((await options.nth(i).innerText()).trim() !== location) {
      await options.nth(i).click();
      break;
    }
  }
  await spy.page.getByRole('button', { name: 'Confirmar palpite' }).click();
  step('última chance: espião arriscou um local errado');

  // 6. Resultado
  for (const p of players) await p.page.getByText('Caso encerrado').waitFor();
  await host.page.waitForTimeout(2600);
  const verdict = await host.page.locator('h1').first().textContent();
  if (!/Investigadores/.test(verdict)) throw new Error(`resultado inesperado: ${verdict}`);
  if (!(await host.page.getByText(location).count())) throw new Error('local não revelado no resultado');
  step(`resultado: "${verdict.trim()}" — local revelado`);
  // 3 perguntas: a partida conta para o perfil. Convidados veem quanto ganhariam com um.
  if (!(await host.page.getByText(/Com um perfil, esta partida daria \+\d+ de experiência/).count())) {
    throw new Error('aviso de experiência ausente no resultado');
  }
  step('aviso de experiência no resultado');
  await shot(host.page, 'e2e-05-resultado');
  await host.page.screenshot({ path: `${OUT}e2e-05-resultado-full.png`, fullPage: true });

  // 6b. Card de compartilhamento: gerado no navegador, em PNG
  await host.page.getByRole('button', { name: 'Compartilhar resultado' }).click();
  const cardImg = host.page.getByRole('img', { name: /Card com o resultado/ });
  await cardImg.waitFor({ timeout: 15000 });
  const src = await cardImg.getAttribute('src');
  if (!src?.startsWith('data:image/png')) throw new Error('card do resultado não foi gerado');
  writeFileSync(`${OUT}e2e-06-card-resultado.png`, Buffer.from(src.split(',')[1], 'base64'));
  await host.page.keyboard.press('Escape');
  step('card do resultado gerado');

  // 7. Jogar novamente
  await host.page.getByRole('button', { name: 'Jogar novamente' }).click();
  for (const p of players) await p.page.getByRole('button', { name: 'Revelar meu papel' }).first().waitFor();
  step('nova partida iniciada com "Jogar novamente"');

  // 8. Reconexão: recarregar a página mantém o jogador na partida
  await guests[1].page.reload();
  await guests[1].page.getByRole('button', { name: 'Revelar meu papel' }).first().waitFor({ timeout: 8000 });
  step('recarregar a página reconecta na mesma partida');

  if (errors.length) throw new Error(`erros de página:\n${errors.join('\n')}`);
  console.log('\nE2E OK — partida completa com 5 jogadores');
} catch (err) {
  console.error('\nE2E FALHOU:', err.message);
  process.exitCode = 1;
} finally {
  await browser.close();
}
