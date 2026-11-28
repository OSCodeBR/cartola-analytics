// Experimental season transition; never inserts previous-season records into currentHistory.
const {seasonTransition}=((avg,broad)=>{
const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const mean=a=>a.length?avg(a.map(r=>r.pontos)):null;
function seasonTransition(data,market,season,round,clubs){
 if(!Number.isInteger(season)||season<2027||season>2100||!Number.isInteger(round)||round<1||round>38)throw Error('Temporada/rodada de transição inválida');
 if(!market||(market.temporada??2026)!==season||market.rodada!==round)return {compatible:false,rows:[],previousSeason:season-1};
 const allowed=new Set(clubs),prior=new Map(),current=new Map(),priorClubs=new Set();
 for(const r of data){const y=r.temporada??2026;if(y!==season-1&&(y!==season||r.rodada>=round))continue;if(y===season-1)priorClubs.add(r.clube);if(r.atleta_id==null||!String(r.atleta_id).trim())continue;const m=y===season-1?prior:current,id=String(r.atleta_id);if(!m.has(id))m.set(id,[]);m.get(id).push(r)}
 const rows=market.atletas.filter(a=>a.posicao!=='TEC'&&allowed.has(a.clube)).map(a=>{
  const aliases=new Set([a.nome,a.nome_completo].map(normalize).filter(Boolean)),nameOK=r=>aliases.has(normalize(r.jogador)),roleOK=r=>broad(r.posicao)===a.posicao;
  const p=[...(prior.get(String(a.id))||[])].sort((a,b)=>a.rodada-b.rodada),c=[...(current.get(String(a.id))||[])].sort((a,b)=>a.rodada-b.rodada),last=p.at(-1),lastCurrent=c.at(-1),currentOK=!lastCurrent||nameOK(lastCurrent),now=currentOK?c.filter(r=>roleOK(r)&&r.clube===a.clube):[];
  const old=last&&nameOK(last)&&roleOK(last)?p.filter(r=>roleOK(r)&&r.clube===last.clube).slice(-10):[];
  const n=now.length,oldN=old.length,changed=!!last&&last.clube!==a.clube,previousMean=oldN>=5?mean(old):null,currentMean=mean(now);
  let weight=previousMean===null?0:Math.min(oldN,changed?4:8)*Math.max(0,1-n/10);
  if(!currentOK)weight=0;
  const score=!currentOK?null:weight>0?(previousMean*weight+(currentMean??0)*n)/(weight+n):n>=5?currentMean:null;
  let reason=!currentOK?'Conflito de nome na temporada atual':!last?'Sem ID na temporada anterior':!nameOK(last)?'Nome anterior divergente':!roleOK(last)?'Mudança de posição':oldN<5?'Histórico anterior insuficiente':changed?'Mudança de clube':'Mesmo clube e posição';
  if(n>=10&&weight===0&&score!==null)reason='Somente temporada atual';
  return {id:String(a.id),name:a.nome,club:a.clube,pos:a.posicao,price:a.preco,status:Number(a.status),previousClub:last?.clube??null,previousRole:last?broad(last.posicao):null,priorN:oldN,currentN:n,priorMean:previousMean,currentMean,priorWeight:weight,priorShare:weight+n>0?weight/(weight+n):null,score,reason,clubWithoutPrior:!priorClubs.has(a.clube)}
 });
 return {compatible:true,previousSeason:season-1,rows};
}
return {seasonTransition};
})(avg,broad);
