// No real data or network; independent checks of causal evaluation.
const fs=require('node:fs'),assert=require('node:assert/strict');
const source=['tactical','predictive','monte-carlo','validation'].map(n=>fs.readFileSync('assets/js/engines/'+n+'.js','utf8')).join('\n');
const report=new Function('assert',`
const avg=a=>a.reduce((s,v)=>s+v,0)/a.length;
const broad=r=>({LD:'LAT',LE:'LAT',PD:'ATA',PE:'ATA',CA:'ATA'}[r]||r);
`+source+`
const rows=Array.from({length:38},(_,i)=>i+1).flatMap(rd=>Array.from({length:40},(_,i)=>({temporada:2027,rodada:rd,atleta_id:String(i),clube:'C'+i%10,adversario:'C'+(i+rd)%10,mando:(rd+i)%2?'casa':'fora',posicao:['GOL','ATA','MEI','LAT'][i%4],pontos:i/20+rd*.4+(i%3-1)*Math.sin(rd),scouts:{}})));
const a=walkForwardValidation(rows,2027,37);
assert.equal(a.folds.length,23);assert.equal(a.evaluated,920);assert.equal(a.coverage,1);assert.equal(a.policyReady,17);assert.equal(a.models.length,7);assert.ok(a.adequate);assert.equal(a.folds[0].rd,14);assert.equal(a.folds[0].trainRounds,8);assert.equal(a.folds[5].selectionReady,false);assert.equal(a.folds[6].selectionReady,true);
assert.ok(a.folds.every(f=>f.metrics.every(m=>m.n===f.n)));
assert.ok(a.models.slice(1).every(m=>m.interval.lower<=m.interval.upper&&m.interval.draws===2000));
assert.deepEqual(a,walkForwardValidation(rows,2027,37));
const modified=rows.map(r=>r.rodada>=30?{...r,pontos:r.pontos+1000}:r);
const b=walkForwardValidation(modified,2027,37);
assert.deepEqual(a.folds.filter(f=>f.rd<30),b.folds.filter(f=>f.rd<30));
assert.equal(a.folds.find(f=>f.rd===30).chosen,b.folds.find(f=>f.rd===30).chosen);
assert.equal(a.folds.find(f=>f.rd===30).trainN,b.folds.find(f=>f.rd===30).trainN);
assert.deepEqual(a,walkForwardValidation(rows.map(r=>r.rodada>=37?{...r,pontos:-9999}:r),2027,37));
assert.deepEqual(a,walkForwardValidation([...rows,...rows.map(r=>({...r,temporada:2026,pontos:9999}))],2027,37));
const gap=walkForwardValidation(rows.filter(r=>r.rodada!==20),2027,37);assert.equal(gap.folds.find(f=>f.rd===21).selectionReady,false);
const small=walkForwardValidation(rows,2027,10);assert.equal(small.adequate,false);assert.ok(small.models.every(m=>m.metrics===null));
const masked=walkForwardValidation(rows.map(r=>r.rodada===15&&Number(r.atleta_id)<20?{...r,atleta_id:null}:r),2027,37);assert.equal(masked.folds.find(f=>f.rd===15).n,20);assert.ok(masked.coverage<1);
return {protocol:a.protocol,fixture:'sintética',folds:a.folds.length,evaluated:a.evaluated,policyReady:a.policyReady,models:a.models,checks:['amostra comum','treino estritamente anterior','seleção anterior','isolamento por temporada e corte','lacunas','insuficiência','cobertura','bootstrap reprodutível']};
`)(assert);
fs.mkdirSync('qa-results',{recursive:true});fs.writeFileSync('qa-results/quality-statistical-validation.json',JSON.stringify(report,null,2));console.log('PASS: Statistical Validation, 23 folds, 920 observações sintéticas e oito grupos de verificações');
