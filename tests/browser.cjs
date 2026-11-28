const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8');
const server=http.createServer((req,res)=>{if(req.url==='/'||req.url==='/index.html'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html)}else{res.writeHead(404);res.end()}});
const textHas=(page,id,value)=>page.waitForFunction(([id,value])=>document.getElementById(id).textContent.includes(value),[id,value]);
const upload=(page,id,data)=>page.locator('#'+id).setInputFiles({name:id+'.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
async function main(){
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const url='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({headless:true});
 const context=await browser.newContext();
 let page=await context.newPage();const errors=[];
 function watch(p){p.on('pageerror',e=>errors.push(e.message))}
 watch(page);
 const origin='https://fixture.example.invalid';
 let mode='ok', marketCalls=0, historyCalls=0, fixture, calendarFixture=null;
 await context.route('**/*',async route=>{
  const u=route.request().url();
  if(u.startsWith(url))return route.continue();
  if(u===origin+'/calendario.json')return route.fulfill({json:calendarFixture,headers:{'Access-Control-Allow-Origin':'*'}});
  if(u===origin+'/historico.json'){historyCalls++;return route.fulfill({json:fixture.history,headers:{'Access-Control-Allow-Origin':'*'}})}
  if(u===origin+'/mercado.json'){marketCalls++;
   if(mode==='error')return route.fulfill({status:503,body:'indisponivel',headers:{'Access-Control-Allow-Origin':'*'}});
   const data=structuredClone(fixture.market);data.coletado_em=data.temporada===2027?'2027-03-01T14:00:00Z':'2026-11-27T14:00:00Z';data.atletas[0].preco=6;
   if(mode==='old')data.coletado_em='2026-11-26T12:00:00Z';
   if(mode==='wrong')data.rodada=38;
   return route.fulfill({json:data,headers:{'Access-Control-Allow-Origin':'*'}});
  }
  return route.abort();
 });
 try{
  await page.goto(url);
  await textHas(page,'cacheSummary','Armazenamento local disponível');
  await textHas(page,'feedState','Nenhuma fonte autorizada configurada');
  assert.equal(await page.locator('#grid .pitch').count(),10);
  assert.equal(await page.locator('#grid .player').count(),220);
  assert.equal(await page.locator('#teamGenerate').isDisabled(),true);
  await page.locator('#filter').selectOption('valid');assert.equal(await page.locator('#grid .pitch').count(),7);
  await page.locator('#filter').selectOption('invalid');assert.equal(await page.locator('#grid .pitch').count(),3);
  await page.locator('#filter').selectOption('all');
  // Test the user-approved relative left/right orientation, not screen pixel coordinates.
  const geometry=await page.locator('#grid .pitch').first().locator('.player').evaluateAll(a=>a.map(b=>parseFloat(b.style.left)));
  assert.ok(geometry[1]<geometry[4]&&geometry[2]<geometry[3]&&geometry[8]<geometry[10]);
  assert.ok(geometry[12]>geometry[15]&&geometry[13]>geometry[14]&&geometry[19]>geometry[21]);
  console.log('PASS: cold start, campinhos, filtros e orientação');
  fixture=await page.evaluate(()=>{
   const history=[],athletes=[];let id=1;
   for(const m of M)for(const [c,o,ns,mando] of [[m.a,m.b,m.x,'casa'],[m.b,m.a,m.y,'fora']]){
    ns.forEach((n,j)=>{const key=String(id++),pos=broad(roles[j]);athletes.push({id:key,clube:c,nome:n,nome_completo:n,posicao:pos,preco:5,status:7});for(let rd=1;rd<=6;rd++)history.push({rodada:rd,clube:c,adversario:o,jogador:n,posicao:pos,mando,pontos:3+j/10,scouts:{DS:1},atleta_id:key})});
    athletes.push({id:String(id++),clube:c,nome:'Técnico '+c,posicao:'TEC',preco:5,status:7,media:4,jogos:6});
   }
   return {history,market:{rodada:37,coletado_em:'2026-11-27T12:00:00Z',atletas:athletes}};
  });
  await upload(page,'file',fixture.history);await textHas(page,'cacheSummary','Histórico: salvo neste navegador');
  await upload(page,'marketFile',fixture.market);await textHas(page,'cacheSummary','Mercado: salvo neste navegador');
  await textHas(page,'identitySummary','220/220');
  await page.locator('#mode').selectOption('calibrated');
  await textHas(page,'coverage','220/220');
  await page.locator('#grid .player').first().click();await textHas(page,'grid','ID');
  await textHas(page,'tacticalCoverage','140/154');
  await page.locator('#tacticalPosition').selectOption('ATA');await textHas(page,'tacticalCoverage','42/42');
  assert.equal(await page.locator('#tacticalRows tr').count(),42);
  await page.locator('#tacticalSort').selectOption('score');
  const scores=await page.locator('#tacticalRows tr').evaluateAll(rows=>rows.map(r=>Number(r.cells[7].textContent.replace(',','.'))));
  assert.ok(scores.every((v,i)=>i===0||scores[i-1]>=v),'Ranking tático ordenado');
  await page.locator('#tacticalPosition').selectOption('GOL');await textHas(page,'tacticalCoverage','0/14');await textHas(page,'tacticalRows','Sem amostra suficiente');
  await page.locator('#tacticalPosition').selectOption('all');
  await page.locator('#grid .pitch').nth(3).locator('.player').nth(8).click();
  const detail=page.locator('#grid .card').nth(3).locator('.detail');
  assert.ok((await detail.textContent()).includes('Oportunidade tática'));
  assert.ok((await detail.textContent()).includes('Scouts cedidos por categoria e mando'));
  assert.ok((await detail.textContent()).includes('não há eventos de duelos individuais'));
  assert.ok((await detail.textContent()).includes('Zeros com scouts vazios'));
  console.log('PASS: inteligência tática, filtros, amostra mínima, ranking e painel de scouts');
  await page.locator('#rankbtn').click();assert.equal(await page.locator('#ranking tr').count(),155);
  await page.locator('#backtest').click();await textHas(page,'validation','220 previsões');
  for(const formation of ['4-3-3','3-4-3','3-5-2','4-4-2','4-5-1','5-3-2','5-4-1']){
   await page.locator('#teamFormation').selectOption(formation);
   await page.locator('#teamGenerate').click();
   assert.equal(await page.locator('#teamResult table tr').count(),13,formation);
   assert.equal(await page.locator('#teamResult table').getByText('★',{exact:false}).count(),1,formation);
   await textHas(page,'teamResult','C$ 60,00');
  }
  for(const strategy of ['balanced','conservative','aggressive','value']){
   await page.locator('#teamStrategy').selectOption(strategy);
   await page.locator('#teamGenerate').click();
   assert.equal(await page.locator('#teamResult table tr').count(),13);
   await textHas(page,'teamResult','Objetivo estratégico');
   await textHas(page,'teamResult','11/11 jogadores');
  }
  await page.locator('#teamCompare').click();
  assert.equal(await page.locator('#teamComparison > div table tbody tr').count(),4);
  assert.equal(await page.locator('#teamComparison details').count(),4);
  await textHas(page,'teamComparison','Trocas vs. equilibrado');
  await page.locator('#teamComparison details').first().locator('summary').click();
  assert.equal(await page.locator('#teamComparison details').first().locator('table tr').count(),13);
  await page.locator('#teamStrategy').selectOption('balanced');
  assert.equal(await page.locator('#teamComparison').textContent(),'');
  console.log('PASS: quatro estratégias, comparação, métricas de risco e composição');
  await page.locator('#mcCount').selectOption('1000');
  await page.locator('#mcSeed').fill('2026');
  await page.locator('#mcRun').click();await textHas(page,'mcResult','1.000 cenários');
  assert.equal(await page.locator('#mcResult > div table tbody tr').count(),1);
  assert.equal(await page.locator('#mcResult svg').count(),1);
  const firstMC=await page.locator('#mcResult').innerHTML();
  await page.locator('#mcRun').click();assert.equal(await page.locator('#mcResult').innerHTML(),firstMC);
  await page.locator('#mcMode').selectOption('club');assert.equal(await page.locator('#mcResult').textContent(),'');
  await page.locator('#mcCount').selectOption('10000');
  await page.locator('#mcCompare').click();await textHas(page,'mcResult','10.000 cenários');
  assert.equal(await page.locator('#mcResult > div table tbody tr').count(),4);
  assert.equal(await page.locator('#mcResult svg').count(),4);
  await textHas(page,'mcResult','Bônus médio');await textHas(page,'mcResult','Blocos conjuntos');
  await page.locator('#mcSeed').fill('-1');await page.locator('#mcRun').click();await textHas(page,'mcResult','semente inteira');
  await page.locator('#mcSeed').fill('2026');await page.locator('#mcMode').selectOption('independent');
  console.log('PASS: Monte Carlo, 10 mil cenários, quatro estratégias, sementes, histogramas e parâmetros');
  await page.locator('#captainRun').click();await textHas(page,'captainResult','Recomendação:');
  assert.equal(await page.locator('#captainResult tbody tr').count(),11);
  assert.equal(await page.locator('#captainManual option').count(),11);
  await textHas(page,'captainDetail','Diferença média');
  const originalCaptain=await page.evaluate(()=>captainState.ans.captain);
  await page.locator('#captainManual').selectOption(originalCaptain);
  await textHas(page,'captainDetail','Empata: 100,00%');
  await page.locator('#captainObjective').selectOption('target');
  assert.equal(await page.locator('#captainManual').isDisabled(),true);
  await page.locator('#captainTarget').selectOption('80');
  await page.locator('#captainRun').click();await textHas(page,'captainResult','Maior chance de superar meta 80');
  await textHas(page,'captainDetail','Chance de superar 80');
  await page.locator('#captainObjective').selectOption('strategy');
  assert.equal(await page.locator('#captainResult').textContent(),'');
  console.log('PASS: Smart Captain, onze candidatos, cenários pareados, objetivos e comparação manual');


  await page.locator('#teamBudget').fill('59');await page.locator('#teamGenerate').click();await textHas(page,'teamResult','Nenhuma escalação completa');
  console.log('PASS: importação, IDs, projeções, ranking, backtest, sete formações e orçamento');
  await page.reload();await textHas(page,'cacheSummary','Mercado: salvo neste navegador');await textHas(page,'identitySummary','220/220');
  await page.close();page=await context.newPage();watch(page);await page.goto(url);
  await textHas(page,'cacheSummary','Histórico: salvo neste navegador');await textHas(page,'cacheSummary','Mercado: salvo neste navegador');
  const invalid=page.waitForEvent('dialog').then(async d=>{assert.match(d.message(),/inválido/);await d.accept()});
  await upload(page,'file',[]);await invalid;assert.equal(await page.locator('#hist').textContent(),'1320');
  console.log('PASS: IndexedDB após reload e nova aba; arquivo inválido preserva base');
  await page.getByText('Sincronização automática — fonte autorizada',{exact:true}).click();
  await page.locator('#feedHistory').fill(origin+'/historico.json');await page.locator('#feedMarket').fill(origin+'/mercado.json');
  await page.locator('#feedSave').click();await textHas(page,'feedState','mercado: atualizado');
  assert.equal(await page.evaluate(()=>MARKET.atletas[0].preco),6);
  const calls=marketCalls;await page.reload();await textHas(page,'feedState','mercado: atualizado');assert.ok(marketCalls>calls&&historyCalls>=2);
  await page.getByText('Sincronização automática — fonte autorizada',{exact:true}).click();
  for(const [m,expected] of [['error','HTTP 503'],['old','Snapshot mais antigo'],['wrong','Rodada incompatível']]){
   mode=m;await page.locator('#feedRefresh').click();await textHas(page,'feedState',expected);
   assert.equal(await page.evaluate(()=>MARKET.atletas[0].preco),6);
   assert.equal(await page.evaluate(()=>MARKET.rodada),37);
  }
  // Trigger the same callback used by the periodic visible-page timer.
  mode='ok';const beforeTick=marketCalls;
  await page.evaluate(()=>{lastAttempt=Date.now()-FEED_INTERVAL;feedTick()});
  await textHas(page,'feedState','mercado: atualizado');assert.ok(marketCalls>beforeTick);
  await textHas(page,'feedHealth','último sucesso');
  const restoreConfirm=page.waitForEvent('dialog').then(d=>d.accept());
  await page.locator('#backupRestore').click();await restoreConfirm;
  await textHas(page,'feedState','Versão anterior recuperada');
  assert.equal(await page.evaluate(()=>MARKET.atletas[0].preco),5);
  const afterRestore=marketCalls;await page.reload();
  await textHas(page,'feedState','Nenhuma fonte autorizada configurada');
  assert.equal(marketCalls,afterRestore);assert.equal(await page.evaluate(()=>MARKET.atletas[0].preco),5);
  await page.getByText('Sincronização automática — fonte autorizada',{exact:true}).click();
  await page.locator('#feedHistory').fill(origin+'/historico.json');await page.locator('#feedMarket').fill(origin+'/mercado.json');
  await page.locator('#feedSave').click();await textHas(page,'feedState','mercado: atualizado');
  console.log('PASS: atualização periódica, auditoria e restauração persistente da versão anterior');
  await page.locator('#feedRemove').click();await textHas(page,'feedState','Sincronização desativada');
  const last=marketCalls;await page.reload();await textHas(page,'feedState','Nenhuma fonte autorizada configurada');assert.equal(marketCalls,last);
  console.log('PASS: sincronização simulada, restauração e rejeição de 503, snapshot antigo e rodada incompatível');
  const confirm=page.waitForEvent('dialog').then(d=>d.accept());
  await page.locator('#clearCache').click();await confirm;await textHas(page,'cacheSummary','Bases locais removidas');
  await page.reload();await textHas(page,'cacheSummary','Mercado: não carregado');assert.equal(await page.locator('#hist').textContent(),'0');
  assert.equal(await page.locator('#teamGenerate').isDisabled(),true);
  // Round engine: synthetic calendar for two rounds in 2027 and same player IDs.
  const matches=await page.evaluate(()=>structuredClone(initialGames));
  const r7={temporada:2027,rodada:7,coletado_em:'2027-03-01T10:00:00Z',jogos:matches};
  const r8={temporada:2027,rodada:8,coletado_em:'2027-03-02T10:00:00Z',jogos:matches.slice(3)};
  calendarFixture={atual:{temporada:2027,rodada:7},rodadas:[r7,r8]};
  const legacy=fixture.history;
  const next=legacy.map(x=>({...x,temporada:2027,pontos:2}));
  fixture.history=[...legacy,...next,{...next[0],rodada:7,pontos:999}];
  fixture.market={...fixture.market,temporada:2027,rodada:7,coletado_em:'2027-03-01T12:00:00Z'};
  await page.getByText('Sincronização automática — fonte autorizada',{exact:true}).click();
  await page.locator('#feedCalendar').fill(origin+'/calendario.json');
  await page.locator('#feedHistory').fill(origin+'/historico.json');
  await page.locator('#feedMarket').fill(origin+'/mercado.json');
  await page.locator('#feedSave').click();await textHas(page,'feedState','mercado: atualizado');
  await textHas(page,'seasonTitle','2027');await textHas(page,'roundTitle','Rodada 7');
  await page.locator('#mode').selectOption('calibrated');
  assert.equal(await page.evaluate(()=>calc(M[0].a,M[0].x[0],roles[0],M[0].b)),2);
  assert.equal(await page.evaluate(()=>currentHistory().length),1320);
  assert.equal(await page.locator('#teamGenerate').isDisabled(),false);
  await page.locator('#seasonSelect').selectOption('2026');await textHas(page,'roundTitle','Rodada 37');
  assert.equal(await page.locator('#teamGenerate').isDisabled(),true);
  assert.equal(await page.evaluate(()=>calc(M[0].a,M[0].x[0],roles[0],M[0].b)),3);
  await page.locator('#followRound').click();await textHas(page,'feedState','mercado: atualizado');
  await textHas(page,'roundTitle','Rodada 7');
  calendarFixture={...calendarFixture,atual:{temporada:2027,rodada:8}};
  fixture.market={...fixture.market,rodada:8};
  await page.locator('#feedRefresh').click();await textHas(page,'feedState','mercado: atualizado');
  await textHas(page,'roundTitle','Rodada 8');assert.equal(await page.locator('#grid .pitch').count(),7);
  await page.locator('#roundSelect').selectOption('7');await textHas(page,'roundState','Navegação manual');
  assert.equal(await page.locator('#grid .pitch').count(),10);
  assert.equal(await page.locator('#teamGenerate').isDisabled(),true);
  await page.reload();await textHas(page,'feedState','mercado: atualizado');await textHas(page,'roundTitle','Rodada 8');
  assert.equal(await page.locator('#grid .pitch').count(),7);
  const invalidCalendar=page.waitForEvent('dialog').then(async d=>{assert.match(d.message(),/duplicada/);await d.accept()});
  await upload(page,'calendarFile',{...calendarFixture,rodadas:[r7,r7,r8]});await invalidCalendar;
  await textHas(page,'roundTitle','Rodada 8');
  console.log('PASS: calendário sincronizado, transição entre rodadas e temporadas, isolamento temporal e restauração');
  await textHas(page,'predictiveState','M01 Média histórica');
  await page.getByText('Sincronização automática — fonte autorizada',{exact:true}).click();
  await page.locator('#feedRemove').click();await textHas(page,'feedState','Sincronização desativada');
  const full=legacy.filter(x=>x.rodada===1&&[matches[3].a,matches[3].b,matches[4].a,matches[4].b].includes(x.clube));
  assert.equal(full.length,44);
  const learning=Array.from({length:36},(_,i)=>i+1).flatMap(rd=>full.map((x,i)=>({...x,temporada:2027,rodada:rd,pontos:i/20+rd/2})));
  const r37={temporada:2027,rodada:37,coletado_em:'2027-11-27T10:00:00Z',jogos:matches};
  await upload(page,'calendarFile',{atual:{temporada:2027,rodada:37},rodadas:[r7,r8,r37]});
  await textHas(page,'roundTitle','Rodada 37');
  await upload(page,'file',learning);await textHas(page,'predictiveState','Alternativo aprovado');
  await textHas(page,'predictiveCoverage','verificação 264/264');
  assert.equal(await page.locator('#predictiveRows tr').count(),6);
  await upload(page,'marketFile',{...fixture.market,rodada:37,coletado_em:'2027-11-27T12:00:00Z'});
  await textHas(page,'teamCoverage','Candidatos elegíveis');
  await page.locator('#mode').selectOption('predictive');
  const check=await page.evaluate(()=>{const candidate=teamPool().find(p=>p.pos!=='TEC'),rows=byId.get(candidate.id),m=M.find(x=>x.a===candidate.club||x.b===candidate.club),mando=m.a===candidate.club?'casa':'fora',o=mando==='casa'?m.b:m.a;return {active:modelState.active,p:candidate.pe,base:pointsMean(rows),expected:operationalPrediction(rows,candidate.pos,o,mando)}});
  assert.notEqual(check.active,0);assert.notEqual(check.p,check.base);assert.equal(check.p,check.expected);
  await page.locator('#teamBudget').fill('150');await page.locator('#teamFormation').selectOption('4-3-3');await page.locator('#teamGenerate').click();await textHas(page,'teamResult','pontos estimados');assert.equal(await page.locator('#teamResult table tr').count(),13);
  await page.locator('#roundSelect').selectOption('7');await textHas(page,'predictiveState','M01 Média histórica');
  console.log('PASS: seis modelos, promoção temporal, integração do modelo ao Smart Team e fallback em rodada anterior');
  assert.deepEqual(errors,[]);
  console.log('PASS: limpeza persistente e ausência de erros JavaScript');
 }catch(e){fs.mkdirSync('qa-results',{recursive:true});await page.screenshot({path:'qa-results/failure.png',fullPage:true}).catch(()=>{});throw e}
 finally{await browser.close();server.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1;server.close()});
