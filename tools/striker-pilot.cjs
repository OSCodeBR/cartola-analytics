// Manual, bounded benchmark. No provider payloads, odds, or secrets are logged or saved.
const plan=require('../research/benchmark-round27.json');
const {auditStriker}=require('./source-benchmark.cjs');
const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const names={
 'Coritiba FBC':['Coritiba','Coritiba FBC','Coritiba FC'],
 'CA Paranaense':['Athletico-PR','Athletico Paranaense','Atlético Paranaense','CA Paranaense','Club Athletico Paranaense'],
 'CA Mineiro':['Atlético-MG','Atlético Mineiro','CA Mineiro','Clube Atlético Mineiro'],
 'Fluminense FC':['Fluminense','Fluminense FC'],
 'Grêmio FBPA':['Grêmio','Grêmio FBPA','Grêmio RS'],
 'CR Vasco da Gama':['Vasco','Vasco da Gama','CR Vasco da Gama'],
 'Chapecoense AF':['Chapecoense','Chapecoense AF'],
 'SC Internacional':['Internacional','SC Internacional','Internacional RS'],
 'SE Palmeiras':['Palmeiras','SE Palmeiras'],
 'São Paulo FC':['São Paulo','São Paulo FC'],
 'Botafogo FR':['Botafogo','Botafogo FR','Botafogo RJ'],
 'RB Bragantino':['Red Bull Bragantino','RB Bragantino','Bragantino'],
 'Santos FC':['Santos','Santos FC'],
 'Cruzeiro EC':['Cruzeiro','Cruzeiro EC'],
 'Mirassol FC':['Mirassol','Mirassol FC'],
 'EC Vitória':['Vitória','EC Vitória','Vitória BA'],
 'CR Flamengo':['Flamengo','CR Flamengo'],
 'SC Corinthians Paulista':['Corinthians','SC Corinthians Paulista'],
 'EC Bahia':['Bahia','EC Bahia'],
 'Clube do Remo':['Remo','Clube do Remo']
};
const date=g=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(g.starts_at));
const matchName=(target,provider)=>names[target]?.some(n=>normalize(n)===normalize(provider));
function mapGames(list){
 if(!Array.isArray(list?.games))throw Error('Listagem incompatível');
 if(list.next_offset!==null&&list.next_offset!==undefined)throw Error('Listagem paginada: interrompido antes de get_game');
 const found=[],missing=[];const seen=new Set();
 for(const m of plan.matches){
  const candidates=list.games.filter(g=>g.season===2026&&g.status==='final'&&date(g)===m.date&&matchName(m.home,g.home?.name)&&matchName(m.away,g.away?.name));
  if(candidates.length!==1){missing.push(m.key);continue}
  const g=candidates[0];if(typeof g.game_id!=='string'||!g.game_id||seen.has(g.game_id)||typeof g.home.team_id!=='string'||typeof g.away.team_id!=='string'||g.home.team_id===g.away.team_id)throw Error('Identificação de jogo incompatível');
  seen.add(g.game_id);found.push({m,g});
 }
 return {found,missing};
}
async function runPilot({apiKey,confirmed,fetcher=fetch,delay=ms=>new Promise(r=>setTimeout(r,ms))}){
 if(confirmed!==true)throw Error('Confirmação de uso autorizado e consumo necessária');
 if(typeof apiKey!=='string'||!apiKey.trim()||apiKey.length>4096||/[\r\n]/.test(apiKey))throw Error('Secret STRIKER_API_KEY ausente ou inválido');
 let credits=0,calls=0;
 async function request(tool,body,cost){
  if(credits+cost>52)throw Error('Teto de créditos atingido');
  if(calls)await delay(6500);
  credits+=cost;calls++;
  let response;try{response=await fetcher('https://mcp.strikerapi.com/v1/'+tool,{method:'POST',headers:{'Content-Type':'application/json','x-api-key':apiKey},body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(20000)})}catch{throw Error('Falha de conexão no endpoint '+tool+'; sem repetição automática')}
  if(!response.ok)throw Error('HTTP '+response.status+' em '+tool+'; sem repetição automática');
  const max=8*1024*1024;if(Number(response.headers.get('content-length')||0)>max||!response.body)throw Error('Resposta excede limite ou está ausente');
  const reader=response.body.getReader(),chunks=[];let bytes=0;try{for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>max){await reader.cancel();throw Error('Resposta excede limite')}chunks.push(Buffer.from(value))}}finally{reader.releaseLock()}
  let decoded;try{decoded=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw Error('Resposta JSON inválida')}if(!decoded?.data||typeof decoded.data!=='object')throw Error('Envelope REST incompatível');return decoded.data;
 }
 const list=await request('list_games',{league:'brazil',season:2026,stage:'league',from:'2026-09-11',to:'2026-09-14',timezone:'America/Sao_Paulo',status:'final',limit:50},2);
 const {found,missing}=mapGames(list);
 if(missing.length)return {status:'mapping-incomplete',matched:found.length,missing,estimatedMaxCredits:credits,calls,note:'Sem consultas individuais; revisar correspondência de clubes/data.'};
 const rows=[];
 for(const {m,g} of found){
  const response=await request('get_game',{league:'brazil',game_id:g.game_id},5);
  const actual=response.game;
  if(actual?.game_id!==g.game_id||actual.home?.team_id!==g.home.team_id||actual.away?.team_id!==g.away.team_id)throw Error('Identidade da partida divergente entre endpoints');
  // Keep only data required by aggregate audit, in memory; odds and events discarded.
  rows.push({key:m.key,confirmedHome:m.home,confirmedAway:m.away,confirmedDate:m.date,providerHomeId:g.home.team_id,providerAwayId:g.away.team_id,response:{game:actual,players:response.players}});
 }
 const report=auditStriker(rows);
 return {status:'completed',estimatedMaxCredits:credits,calls,report};
}
module.exports={mapGames,runPilot};
if(require.main===module)runPilot({apiKey:process.env.STRIKER_API_KEY,confirmed:process.env.STRIKER_BENCHMARK_CONFIRMED==='true'}).then(r=>{console.log(JSON.stringify(r,null,2));if(r.status!=='completed')process.exitCode=1}).catch(e=>{console.error('Piloto interrompido: '+e.message);process.exitCode=1});
