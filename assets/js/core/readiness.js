// Operational readiness: local observations do not confer authorization or official approval.
const {assessReadiness}=(()=>{
function assessReadiness(input){
 const {season,round,current,storage,integrityError,hashes,historyRows,historyRounds,validGames,market,feeds,feedErrors,managedMatches,now}=input;
 if(!Number.isInteger(season)||season<2026||!Number.isInteger(round)||round<1||round>38||!Number.isFinite(now))throw Error('Contexto de prontidão inválido');
 const allHashes=['calendario','historico','mercado'].every(k=>/^[a-f0-9]{64}$/.test(hashes[k]||''));
 const verified=!!storage&&!integrityError&&allHashes;
 const age=market?.compatible?now-Date.parse(market.collectedAt):null;
 const fresh=Number.isFinite(age)&&age>=0&&age<86400000;
 const keys=['manifest','calendario','historico','mercado'].filter(k=>feeds.includes(k)),configured=keys.length>0;
 const complete=keys.includes('manifest')?keys.length===1:keys.length===3;
 const checks=[
  {id:'context',label:'Rodada da fonte',status:current?'ok':'attention',detail:current?'Rodada ativa coincide com a referência da fonte.':'Navegação histórica/manual; não é a rodada corrente da fonte.'},
  {id:'integrity',label:'Integridade das três bases locais',status:verified?'ok':'pending',detail:integrityError?'Falha de integridade; recupere um backup verificado.':verified?'Três hashes presentes na última verificação local.':'Importe ou sincronize as três bases; referência embutida não conta como base persistida.'},
  {id:'calendar',label:'Calendário da rodada',status:hashes.calendario&&validGames>0?'ok':'pending',detail:validGames+' partidas válidas no calendário selecionado; não confirma fonte oficial.'},
  {id:'history',label:'Histórico anterior da temporada',status:(historyRows||round===1&&hashes.historico)&&historyRounds===round-1?'ok':historyRows?'attention':'pending',detail:historyRows+' registros · '+historyRounds+'/'+(round-1)+' rodadas anteriores com registros. Não comprova cobertura de todos os atletas.'},
  {id:'market',label:'Mercado compatível e recente',status:fresh?'ok':market?.compatible?'attention':'pending',detail:!market?.compatible?'Mercado ausente ou de outra rodada.':!Number.isFinite(age)||age<0?'Data da coleta inválida ou futura em relação ao relógio local.':Math.floor(age/3600000)+' h desde a coleta; compatibilidade não confirma mercado aberto.'},
  {id:'feeds',label:'Sincronização configurada',status:complete&&!feedErrors.length&&(!keys.includes('manifest')||managedMatches)?'ok':configured?'attention':'pending',detail:feedErrors.length?'Falha registrada na sincronização.':!configured?'Nenhuma fonte configurada.':!complete?'Configuração incompleta.':keys.includes('manifest')&&!managedMatches?'Manifesto ainda não confirmado para a configuração atual.':'Configuração local presente; não comprova autorização, operação agendada ou armazenamento externo.'}
 ];
 const external=[
  {id:'permission',label:'Autorização das fontes e distribuição',status:'pending',detail:'Permissões expressas ainda não verificadas nesta versão.'},
  {id:'storage',label:'Armazenamento externo e coleta real',status:'pending',detail:'Pipeline implementado; destino e execução real ainda não homologados.'},
  {id:'rules',label:'Regulamento oficial de 2027',status:'pending',detail:'Scouts, posições, orçamento, capitão, técnico, reservas e calendário precisam ser reconfirmados.'},
  {id:'prospective',label:'Validação prospectiva e calibração de equipe',status:'pending',detail:'Exige registros pré-fechamento com timestamp independente e resultados oficiais posteriores.'}
 ];
 return {protocol:'operational-readiness-v1',season,round,localStatus:checks.every(c=>c.status==='ok')?'local-checks-passed':'local-checks-pending',officialStatus:'not-verified',checks,external};
}
return {assessReadiness};
})();
