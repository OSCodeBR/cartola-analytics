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
 let mode='ok', marketCalls=0, historyCalls=0, fixture;
 await context.route('**/*',async route=>{
  const u=route.request().url();
  if(u.startsWith(url))return route.continue();
  if(u===origin+'/historico.json'){historyCalls++;return route.fulfill({json:fixture.history,headers:{'Access-Control-Allow-Origin':'*'}})}
  if(u===origin+'/mercado.json'){marketCalls++;
   if(mode==='error')return route.fulfill({status:503,body:'indisponivel',headers:{'Access-Control-Allow-Origin':'*'}});
   const data=structuredClone(fixture.market);data.coletado_em='2026-11-27T14:00:00Z';data.atletas[0].preco=6;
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
  await page.locator('#rankbtn').click();assert.equal(await page.locator('#ranking tr').count(),155);
  await page.locator('#backtest').click();await textHas(page,'validation','220 previsões');
  for(const formation of ['4-3-3','3-4-3','3-5-2','4-4-2','4-5-1','5-3-2','5-4-1']){
   await page.locator('#teamFormation').selectOption(formation);
   await page.locator('#teamGenerate').click();
   assert.equal(await page.locator('#teamResult table tr').count(),13,formation);
   assert.equal(await page.locator('#teamResult table').getByText('★',{exact:false}).count(),1,formation);
   await textHas(page,'teamResult','C$ 60,00');
  }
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
  assert.deepEqual(errors,[]);
  console.log('PASS: limpeza persistente e ausência de erros JavaScript');
 }catch(e){fs.mkdirSync('qa-results',{recursive:true});await page.screenshot({path:'qa-results/failure.png',fullPage:true}).catch(()=>{});throw e}
 finally{await browser.close();server.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1;server.close()});
