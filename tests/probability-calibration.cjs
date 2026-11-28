const fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('assets/js/engines/calibration.js','utf8');
const report=new Function('assert',`const avg=a=>a.reduce((s,v)=>s+v,0)/a.length;`+source+`
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10);
const m=probabilityMetrics([{p:.8,y:1},{p:.2,y:0}]);near(m.brier,.04);near(m.logLoss,-Math.log(.8));near(m.ece,.2);near(m.mean,.5);near(m.rate,.5);assert.equal(m.bins.reduce((n,b)=>n+b.n,0),2);near(probabilityMetrics([{p:1,y:1}]).brier,0);assert.ok(Number.isFinite(probabilityMetrics([{p:0,y:1}]).logLoss));assert.equal(probabilityMetrics([]),null);
const rows=Array.from({length:38},(_,i)=>i+1).flatMap(rd=>Array.from({length:40},(_,i)=>({temporada:2027,rodada:rd,atleta_id:String(i),pontos:(i%11)-3+Math.sin(rd*1.7+i)*4+rd*.1})));
const a=probabilityCalibration(rows,2027,37,'gt5');assert.equal(a.folds.length,25);assert.equal(a.n,1000);assert.equal(a.coverage,1);assert.equal(a.folds[0].rd,12);assert.equal(a.folds[0].priorRounds,6);assert.equal(a.models.length,3);assert.ok(a.adequate);assert.ok(a.folds.every(f=>f.metrics.every(m=>m.n===f.n)));assert.ok(a.models.every(m=>m.metrics.bins.reduce((n,b)=>n+b.n,0)===1000));assert.deepEqual(a,probabilityCalibration(rows,2027,37,'gt5'));
const b=probabilityCalibration(rows.map(r=>r.rodada>=25?{...r,pontos:999}:r),2027,37,'gt5');assert.deepEqual(a.folds.filter(f=>f.rd<25),b.folds.filter(f=>f.rd<25));assert.deepEqual(a.folds.find(f=>f.rd===25).metrics.map(m=>m.mean),b.folds.find(f=>f.rd===25).metrics.map(m=>m.mean));
assert.deepEqual(a,probabilityCalibration(rows.map(r=>r.rodada>=37?{...r,pontos:999}:r),2027,37,'gt5'));assert.deepEqual(a,probabilityCalibration([...rows,...rows.map(r=>({...r,temporada:2026,pontos:999}))],2027,37,'gt5'));
const small=probabilityCalibration(rows,2027,10,'gt5');assert.equal(small.adequate,false);assert.ok(small.models.every(m=>m.metrics===null));for(const e of Object.keys(CAL_EVENTS))assert.ok(probabilityCalibration(rows,2027,37,e).adequate);
const missing=probabilityCalibration(rows.map(r=>r.rodada===20&&Number(r.atleta_id)<20?{...r,atleta_id:null}:r),2027,37,'gt5');assert.equal(missing.folds.find(f=>f.rd===20).n,20);assert.ok(missing.coverage<1);
const team=scoreTeamForecast([.9,.8,.5,.1],100);assert.deepEqual(team.map(r=>r.observed),[1,1,0,0]);near(team[2].brier,.25);assert.throws(()=>scoreTeamForecast([.1,.9,.4,.1],100));assert.throws(()=>probabilityCalibration(rows,2027,37,'wrong'));
return {fixture:'sintética',protocol:a.protocol,folds:a.folds.length,n:a.n,models:a.models,checks:['métricas analíticas','faixas','corte temporal','temporada','amostra comum','amostra insuficiente','quatro eventos','metas estritas de equipe']};
`)(assert);
fs.mkdirSync('qa-results',{recursive:true});fs.writeFileSync('qa-results/quality-probability-calibration.json',JSON.stringify(report,null,2));console.log('PASS: Probability Calibration, 25 folds, 1000 observações sintéticas e oito verificações');
