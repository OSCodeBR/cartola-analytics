// Release gate: verify exactly the expected public assets, version and bytes.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const version='V1.1.1';
const html=fs.readFileSync('index.html','utf8');
const scripts=[...html.matchAll(/<script src="([^"]+)" defer><\/script>/g)].map(x=>x[1]);
const styles=[...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map(x=>x[1]);
assert.equal(scripts.length,27);assert.equal(styles.length,3);
assert.equal((html.match(/<script\b/g)||[]).length,scripts.length);
assert.equal((html.match(/<style\b/g)||[]).length,0);
assert.equal((html.match(new RegExp(version.replaceAll('.','\\.'),'g'))||[]).length,3);
const expected=['index.html',...scripts,...styles].sort();
assert.equal(new Set(expected).size,expected.length);
assert.ok(expected.every(x=>x==='index.html'||/^assets\/(?:js|css)\/[a-z0-9/-]+\.(?:js|css)$/.test(x)));
const walk=(root,dir='')=>fs.readdirSync(path.join(root,dir),{withFileTypes:true}).flatMap(entry=>{const rel=path.posix.join(dir,entry.name);assert.ok(!entry.isSymbolicLink(),'Symlink: '+rel);if(entry.isDirectory())return walk(root,rel);assert.ok(entry.isFile(),'Unexpected file type: '+rel);return [rel]});
const actual=walk('_site').sort();assert.deepEqual(actual,expected,'Unexpected or missing public files');
const files=expected.map(p=>{const bytes=fs.readFileSync(p),built=fs.readFileSync(path.join('_site',p));assert.ok(bytes.equals(built),'Build bytes differ: '+p);return {path:p,bytes:built.length,sha256:createHash('sha256').update(built).digest('hex')}});
for(const p of ['.github/workflows/coletar.yml','.github/workflows/mercado.yml'])assert.ok(fs.readFileSync(p,'utf8').includes("if: ${{ vars.CARTOLA_DATA_AUTHORIZED == 'true' && vars.CARTOLA_LEGACY_API_AUTHORIZED == 'true' }}"),'Authorization guard absent: '+p);
assert.ok(fs.readFileSync('.github/workflows/data-automation.yml','utf8').includes("vars.CARTOLA_DATA_AUTHORIZED == 'true' && vars.CARTOLA_STORAGE_AUTHORIZED == 'true'"),'Automation authorization guard absent');
assert.equal('V'+JSON.parse(fs.readFileSync('package.json','utf8')).version,version,'Version mismatch: package');
assert.ok(fs.readFileSync('assets/js/core/state.js','utf8').includes("const APP_VERSION='"+version+"';"),'Version mismatch: runtime');
for(const workflow of ['static.yml','coletar.yml','mercado.yml','data-automation.yml','striker-benchmark.yml']){const content=fs.readFileSync('.github/workflows/'+workflow,'utf8');const actions=content.split('\n').filter(l=>/^\s*(?:- )?uses:/.test(l));assert.ok(actions.length>0);for(const action of actions)assert.match(action,/uses: [\w-]+\/[\w-]+@[a-f0-9]{40}(?:\s+#.*)?\s*$/,'Action sem SHA imutável em '+workflow+': '+action)}
const automation=fs.readFileSync('.github/workflows/data-automation.yml','utf8');assert.ok(automation.indexOf('run: node tools/authorization-preflight.cjs')>=0&&automation.indexOf('run: node tools/authorization-preflight.cjs')<automation.indexOf('uses: aws-actions/configure-aws-credentials@'),'Preflight deve preceder OIDC');
const pilot=fs.readFileSync('.github/workflows/striker-benchmark.yml','utf8');assert.ok(pilot.includes('workflow_dispatch:')&&!pilot.includes('schedule:')&&!pilot.includes('upload-artifact')&&pilot.includes('inputs.confirm == true'),'Piloto deve ser manual e sem artefatos brutos');
const report={version,commit:process.env.GITHUB_SHA||'local',files,publicFiles:files.length,totalBytes:files.reduce((n,f)=>n+f.bytes,0),authorizationGuards:'present (static check)',status:'passed'};
fs.mkdirSync('qa-results',{recursive:true});fs.writeFileSync('qa-results/quality-release.json',JSON.stringify(report,null,2));console.log('PASS: release package, '+files.length+' public files, matching hashes and authorization guards');
