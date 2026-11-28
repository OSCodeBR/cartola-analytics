// Isolated mathematical checks; no DOM, browser, network or production datasets.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks');
const names=['tactical','predictive','smart-team','monte-carlo','smart-captain','smart-reserve'];
const source=names.map(n=>fs.readFileSync('assets/js/engines/'+n+'.js','utf8')).join('\n');
const run=new Function('assert','performance',`
const avg=a=>a.reduce((s,v)=>s+v,0)/a.length;
const broad=r=>({LD:'LAT',LE:'LAT','Z D':'ZAG','Z E':'ZAG',VOL:'MEI',MC:'MEI',PD:'ATA',PE:'ATA',CA:'ATA'}[r]||r);
`+source+`
const report={fixture:'sintética',groups:[],benchmark:[]};
const near=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<=tol, a+' != '+b);
const group=(name,fn)=>{fn();report.groups.push(name)};
const rows=(points,club='AAA',id='a')=>points.map((p,i)=>({rodada:i+1,atleta_id:id,clube:club,adversario:'BBB',mando:'casa',posicao:'ATA',pontos:p,scouts:{}}));
group('Tactical: known formula, sparse sample, no input mutation',()=>{
 const a=rows([1,2,3,4,5,6]);const ced=Array.from({length:10},(_,i)=>({...a[i%6],pontos:8})),league=Array.from({length:30},(_,i)=>({...a[i%6],clube:'CCC',adversario:'DDD',pontos:4})),p=tacticalProfile(a,buildTacticalIndex([...ced,...league]),'PD','BBB','casa');
 near(p.delta,4);near(p.score,3.5+.35*.5+.35*4);assert.equal(tacticalProfile(a.slice(0,4),buildTacticalIndex(ced),'PD','BBB','casa').score,null);
 const snapshot=JSON.stringify(a);forecast(a,[...ced,...league],'PD','BBB','casa',true);assert.equal(JSON.stringify(a),snapshot);
});
group('Predictive: rank ties, ridge, strict temporal features',()=>{
 near(rankCorrelation([1,2,3],[3,2,1]),-1);assert.equal(rankCorrelation([1,1,1],[1,2,3]),null);assert.deepEqual(tiedRanks([2,2,7]),[1.5,1.5,3]);
 const a=rows([1,2,3,4,5,999,8]);const before=temporalSamples(a),modified=temporalSamples(a.map(r=>r.rodada>=6?{...r,pontos:-999}:r));assert.equal(before[0].rd,6);assert.deepEqual(before[0].f,modified[0].f);near(before[0].f.mean,3);assert.equal(calibrateModels(a).active,0);
 const fit=ridgeFit([{f:{x:[0]},y:2},{f:{x:[1]},y:4},{f:{x:[2]},y:6}],3);near(fit.ym,4);near(fit.b[0],Math.sqrt(2/3));assert.ok(modelPredictions({mean:3,recent:4,weighted:5,tactical:6,x:[1]},fit).every(Number.isFinite));
});
const make=(id,pos,cost,pe,sd=0,negative=0,upside=0,club='AAA')=>({id,name:id,pos,cost,pe,club,risk:pos==='TEC'?null:{sd,negative,upside}});
function oracleUtility(p,strategy,mult){let u=p.pe;const r=p.risk;if(r){if(strategy==='balanced')u-=.15*r.sd+.5*r.negative;if(strategy==='conservative')u-=.45*r.sd+1.5*r.negative;if(strategy==='aggressive')u+=.5*r.upside}return u*mult-(strategy==='value'?p.cost*.0015:0)}
function brute(pool,q,budget,strategy){let best=null;for(let mask=1;mask<2**pool.length;mask++){const team=pool.filter((_,i)=>(mask>>i)&1);if(Object.entries(q).some(([pos,n])=>team.filter(p=>p.pos===pos).length!==n)||team.length!==Object.values(q).reduce((a,b)=>a+b,0))continue;const cost=team.reduce((s,p)=>s+p.cost,0);if(cost>budget)continue;for(const cap of team.filter(p=>p.pos!=='TEC')){const score=team.reduce((s,p)=>s+oracleUtility(p,strategy,p===cap?1.5:1),0);if(best===null||score>best)best=score}}return best}
group('Smart Team: exhaustive oracle across 180 cases',()=>{
 let count=0;const rng=seededRandom(314159);
 for(let i=0;i<12;i++){const pool=['GOL','ATA','ATA','MEI','TEC'].flatMap((pos,j)=>[make(i+'-'+j+'a',pos,Math.floor(rng()*450),Math.floor(rng()*16)-6,rng()*4,rng(),rng()*5),make(i+'-'+j+'b',pos,Math.floor(rng()*450),Math.floor(rng()*16)-6,rng()*4,rng(),rng()*5)]);const q={GOL:1,ATA:2,MEI:1,TEC:1};
 for(const budget of [0,600,1800])for(const strategy of ['expected','balanced','conservative','aggressive','value']){const exact=brute(pool,q,budget,strategy),ans=optimize(pool,q,budget,strategy);count++;if(exact===null){assert.equal(ans,null);continue}assert.ok(ans);near(ans.score,exact,1e-8);assert.equal(ans.team.length,5);assert.equal(new Set(ans.team.map(p=>p.id)).size,5);assert.ok(ans.cost<=budget);assert.equal(ans.cost,ans.team.reduce((s,p)=>s+p.cost,0));assert.ok(ans.team.some(p=>p.id===ans.captain&&p.pos!=='TEC'));for(const [pos,n] of Object.entries(q))assert.equal(ans.team.filter(p=>p.pos===pos).length,n)}
 }assert.equal(count,180);report.optimizerCases=count;near(quantile([0,10],.25),2.5);assert.equal(riskStats(rows([1,2,3,4])),null);
});
const a=make('a','ATA',500,8),b=make('b','ATA',600,6),coach=make('t','TEC',500,4),ans={team:[a,b,coach],captain:'a'},history=new Map([['a',rows([-2,-1,0,1,2],'AAA','a')],['b',rows([-2,-1,0,1,2],'AAA','b')]]);
group('Monte Carlo: analytic moments, reproducibility, bounds, dependence',()=>{
 const s=simulateTeam(ans,history,10000,2026,'independent'),again=simulateTeam(ans,history,10000,2026,'independent'),club=simulateTeam(ans,history,10000,2026,'club');
 assert.deepEqual(s,again);assert.notDeepEqual(s.totals,simulateTeam(ans,history,10000,2027,'independent').totals);
 near(s.mean,22,.15);near(s.sd,Math.sqrt(6.5),.12);near(club.sd,Math.sqrt(12.5),.15);
 assert.ok(s.quantiles.every((v,i)=>!i||v>=s.quantiles[i-1]));assert.ok(s.probabilities.every((v,i)=>v>=0&&v<=1&&(!i||v<=s.probabilities[i-1])));assert.equal(histogram(s.totals).counts.reduce((x,y)=>x+y,0),10000);assert.equal(club.blocks.length,1);
 const fallback=new Map(history);fallback.set('b',history.get('b').map(r=>({...r,adversario:'CCC'})));assert.deepEqual(simulateTeam(ans,fallback,100,42,'club').fallback,['AAA']);
 assert.throws(()=>simulateTeam(ans,history,10001,1,'club'));assert.throws(()=>simulateTeam(ans,history,1,-1,'club'));
 const errors=[1000,5000,10000].map(n=>({n,absoluteMeanError:Math.abs(simulateTeam(ans,history,n,2026,'independent').mean-22)}));report.convergence=errors;
});
group('Captain: paired outcomes and deterministic ranking',()=>{
 const draw=drawTeamScenarios(ans,history,1000,44,'independent'),rank=rankCaptains(ans,draw,'mean',60);assert.equal(rank.length,2);assert.equal(rank[0].p.id,'a');const aa=captainScenario(draw,'a'),bb=captainScenario(draw,'b'),pair=pairedCaptain(aa,bb);
 near(pair.win+pair.tie+pair.loss,1);near(pair.mean,aa.mean-bb.mean);assert.deepEqual(pairedCaptain(aa,aa),{mean:0,win:0,tie:1,loss:0});assert.throws(()=>captainScenario(draw,'t'));
});
group('Reserve: eligibility and negative scores, captain multiplier',()=>{
 const cheap=make('c','ATA',400,-1),dear=make('d','ATA',501,20),otherCoach=make('tt','TEC',200,20);
 assert.deepEqual(reserveOptions(ans,[...ans.team,cheap,dear,otherCoach])[0].candidates.map(p=>p.id),['c']);
 const worst=[{points:-2,mult:1.5},{points:0,mult:1}],candidate=reserveCandidate(cheap,worst,rows([0,0,0,0,0]),1);near(candidate.activation,.5);near(candidate.gain,.75);near(candidate.positive,0);
 const tied={base:[0],byPlayer:new Map([['a',[-3]],['b',[-3]]])};assert.deepEqual(luxuryWorst([b,a],tied,'a'),[{points:-3,mult:1.5}]);
});
const season=Array.from({length:36},(_,i)=>i+1).flatMap(rd=>Array.from({length:300},(_,i)=>({rodada:rd,atleta_id:String(i+1),clube:'C'+i%20,adversario:'C'+(i+rd)%20,mando:(rd+i)%2?'casa':'fora',posicao:['ATA','MEI','GOL','LAT','ZAG'][i%5],pontos:((i*17+rd*13)%41-15)/3,scouts:{}})));
function bench(name,fn,budget){fn();const times=[];let value;for(let i=0;i<3;i++){const start=performance.now();value=fn();times.push(performance.now()-start)}times.sort((a,b)=>a-b);assert.ok(times[1]<budget,name+' exceeded '+budget+' ms');report.benchmark.push({name,medianMs:Math.round(times[1]*100)/100,runs:3,ceilingMs:budget});return value}
const back=bench('Backtest: 10800 rows',()=>evaluateById(season),5000);assert.equal(back.n,9300);
const models=bench('Calibration: 10800 rows',()=>calibrateModels(season),15000);assert.equal(models.val.length,6);assert.equal(models.test.length,6);
bench('Monte Carlo: 10000 scenarios, 11 players',()=>{const team=Array.from({length:11},(_,i)=>make(String(i),'ATA',500,6,1,0,1,'C'+i%3));const map=new Map(team.map(p=>[p.id,rows([-3,-2,-1,0,1,2,3],p.club,p.id)]));return simulateTeam({team:[...team,coach],captain:'0'},map,10000,2026,'independent')},5000);
return report;
`);
const report=run(assert,performance);
report.runtime=process.version;
fs.mkdirSync('qa-results',{recursive:true});fs.writeFileSync('qa-results/quality-engines.json',JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));
