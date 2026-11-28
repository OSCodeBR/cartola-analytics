// Offline benchmark of a private StrikerAPI response file. No network, no raw exports.
const fs=require('node:fs');
const catalog=require('../research/source-catalog.json'),plan=require('../research/benchmark-round27.json');
const countable=x=>Number.isInteger(x)&&x>=0;
function auditStriker(input,benchmark=plan){
 if(!Array.isArray(input)||input.length!==benchmark.matches.length)throw Error('Forneça exatamente os dez jogos mapeados');
 const expected=new Map(benchmark.matches.map(m=>[m.key,m])),keys=new Set(),ids=new Set();
 const fields=Object.fromEntries(catalog.fields.filter(x=>x.striker).map(x=>[x.scout,{field:x.striker,valid:0,missing:0,invalid:0,zero:0}]));
 let players=0,scoreAgreements=0;const games=[];
 for(const row of input){const target=expected.get(row.key),r=row.response,g=r?.game;if(!target||keys.has(row.key)||typeof g?.game_id!=='string'||!g.game_id||ids.has(g.game_id)||g.league!=='brazil'||g.season!==benchmark.season||g.status!=='final'||!Array.isArray(r.players)||!r.players.length)throw Error('Jogo ausente, repetido ou incompatível');
 // Explicit manual crosswalk required: no fuzzy automatic matching or same-score matching.
 if(row.confirmedHome!==target.home||row.confirmedAway!==target.away||row.confirmedDate!==target.date||row.providerHomeId!==g.home?.team_id||row.providerAwayId!==g.away?.team_id||row.providerHomeId===row.providerAwayId||typeof row.providerHomeId!=='string'||typeof row.providerAwayId!=='string')throw Error('Vínculo de partida não confirmado');
 let date;try{date=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(g.starts_at))}catch{throw Error('Data da partida inválida')}if(date!==target.date)throw Error('Data divergente do calendário de referência');
 if(!countable(g.home.score)||!countable(g.away.score))throw Error('Placar inválido');const scoreMatch=g.home.score===target.score[0]&&g.away.score===target.score[1];if(scoreMatch)scoreAgreements++;
 keys.add(row.key);ids.add(g.game_id);const playerIds=new Set();let eligible=0;
 for(const p of r.players){if(typeof p.player_id!=='string'||!p.player_id||playerIds.has(p.player_id)||![g.home.team_id,g.away.team_id].includes(p.team_id))throw Error('Atleta duplicado ou clube inválido');playerIds.add(p.player_id);
 // Only explicit starters or substitutions with recorded entry. Unknown participation excluded.
 if(p.starter!==true&&!(Number.isInteger(p.minute_on)&&p.minute_on>=0))continue;
 players++;eligible++;for(const x of Object.values(fields)){const v=p[x.field];if(v===null||v===undefined)x.missing++;else if(!countable(v))x.invalid++;else{x.valid++;if(v===0)x.zero++}}
 }games.push({key:row.key,scoreMatch,eligible});
 }
 return {schema:'source-benchmark-report-v1',source:'strikerapi',scope:'aggregate coverage only; no scout equivalence',games:games.length,scoreAgreements,eligiblePlayerMatches:players,fields:Object.fromEntries(Object.entries(fields).map(([k,x])=>[k,{...x,coverage:players?x.valid/players:null}])),perGame:games,notMapped:catalog.fields.filter(x=>!x.striker).map(x=>x.scout)};
}
module.exports={auditStriker};
if(require.main===module){try{if(process.argv.length!==3)throw Error('Uso: node tools/source-benchmark.cjs <arquivo-privado.json>');const p=process.argv[2];if(fs.statSync(p).size>32*1024*1024)throw Error('Arquivo acima do limite');console.log(JSON.stringify(auditStriker(JSON.parse(fs.readFileSync(p,'utf8'))),null,2))}catch(e){console.error(e.message);process.exitCode=1}}
