// Readiness report contains only aggregate counts/status; no source URL or athlete data.
function currentReadiness(){
 const rows=currentHistory(),keys=['manifest','calendario','historico','mercado'];
 return assessReadiness({season:activeRound.temporada,round:activeRound.rodada,current:roundKey(activeRound)===roundKey(CALENDAR.atual),storage:dbReady,integrityError,hashes:Object.fromEntries(BASE_KEYS.map(k=>[k,integrityMeta[k]?.sha256||null])),historyRows:rows.length,historyRounds:new Set(rows.map(r=>r.rodada)).size,validGames:M.filter(m=>m.v).length,market:MARKET?{compatible:marketCompatible(),collectedAt:MARKET.coletado_em}:null,feeds:keys.filter(k=>feedConfig[k]),feedErrors:[...keys,'lote'].filter(k=>feedAudit[k]?.error),managedMatches:!!feedConfig.manifest&&managedRelease?.url===feedConfig.manifest,now:Date.now()});
}
function renderReadiness(){
 const r=currentReadiness(),labels={ok:'Disponível',attention:'Atenção',pending:'Pendente'};
 $('readinessStatus').textContent='Operação oficial de 2027 não verificada. '+(r.localStatus==='local-checks-passed'?'Verificações locais satisfeitas; isso não libera operação oficial.':'Há verificações locais pendentes.');
 const list=rows=>'<ul class="portal-list">'+rows.map(x=>'<li><span class="portal-dot '+(x.status==='ok'?'ok':'warn')+'" aria-hidden="true"></span><div><strong>'+esc(x.label)+' · '+labels[x.status]+'</strong><small>'+esc(x.detail)+'</small></div></li>').join('')+'</ul>';
 $('readinessChecks').innerHTML=list(r.checks);$('readinessExternal').innerHTML=list(r.external);
}
$('readinessExport').onclick=()=>downloadProbabilityJSON({...currentReadiness(),appVersion:APP_VERSION,generatedAt:new Date().toISOString(),clock:'local-unverified'},'cartola-prontidao-'+activeRound.temporada+'-r'+activeRound.rodada);
