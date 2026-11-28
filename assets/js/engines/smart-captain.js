// Motor independente do DOM. Dependências explícitas.
const {captainObjective,CAPTAIN_OBJECTIVES,captainUtility,rankCaptains,pairedCaptain}=((avg,captainScenario)=>{
function captainObjective(strategy,objective){return objective==='strategy'?({balanced:'balanced',conservative:'floor',aggressive:'ceiling',value:'mean'}[strategy]||'mean'):objective}
const CAPTAIN_OBJECTIVES={mean:'Maior média',floor:'Maior P10',balanced:'Média − 0,25 × desvio',ceiling:'Maior P90',target:'Maior chance de superar meta'};
function captainUtility(s,objective,target){switch(objective){case 'mean':return s.mean;case 'floor':return s.quantiles[0];case 'balanced':return s.mean-.25*s.sd;case 'ceiling':return s.quantiles[4];case 'target':return s.probabilities[[60,80,100,120].indexOf(target)];default:throw Error('Objetivo inválido')}}
function rankCaptains(ans,draw,objective,target){if(!CAPTAIN_OBJECTIVES[objective]||![60,80,100,120].includes(target))throw Error('Objetivo ou meta inválidos');return ans.team.filter(p=>p.pos!=='TEC').map(p=>{const s=captainScenario(draw,p.id);return {p,s,utility:captainUtility(s,objective,target)}}).sort((a,b)=>b.utility-a.utility||b.s.mean-a.s.mean||String(a.p.id).localeCompare(String(b.p.id)))}
function pairedCaptain(a,b){if(a.totals.length!==b.totals.length)throw Error('Cenários incompatíveis');const d=a.totals.map((v,i)=>v-b.totals[i]),eps=1e-9;return {mean:avg(d),win:d.filter(v=>v>eps).length/d.length,tie:d.filter(v=>Math.abs(v)<=eps).length/d.length,loss:d.filter(v=>v< -eps).length/d.length}}

return Object.freeze({captainObjective,CAPTAIN_OBJECTIVES,captainUtility,rankCaptains,pairedCaptain});
})(avg,captainScenario);
