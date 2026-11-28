// Motor independente do DOM. Dependências explícitas.
const {STRATEGIES,quantile,riskStats,strategyUtility,summarizeTeam,optimize,formations}=((avg)=>{
const STRATEGIES={balanced:{name:'Equilibrado',description:'PE − 0,15 × desvio-padrão − 0,50 × frequência negativa.'},conservative:{name:'Conservador',description:'PE − 0,45 × desvio-padrão − 1,50 × frequência negativa.'},aggressive:{name:'Agressivo',description:'PE + 0,50 × potencial superior (P80 histórico menos média, mínimo zero).'},value:{name:'Custo-benefício',description:'PE − 0,15 ponto por cartoleta gasta; preserva saldo sem prever valorização.'}};
function quantile(values,p){if(!values.length)return null;const a=[...values].sort((x,y)=>x-y),i=(a.length-1)*p,l=Math.floor(i),h=Math.ceil(i);return a[l]+(a[h]-a[l])*(i-l)}
function riskStats(rows){if(rows.length<5)return null;const pts=rows.map(x=>x.pontos),mean=avg(pts),sd=Math.sqrt(avg(pts.map(p=>(p-mean)**2))),p80=quantile(pts,.8);return {sd,negative:pts.filter(p=>p<0).length/pts.length,upside:Math.max(0,p80-mean),p80,mean,n:pts.length}}
function strategyUtility(p,strategy,mult=1){const r=p.risk;let s=p.pe;if(r){if(strategy==='balanced')s-=.15*r.sd+.5*r.negative;else if(strategy==='conservative')s-=.45*r.sd+1.5*r.negative;else if(strategy==='aggressive')s+=.5*r.upside}return mult*s-(strategy==='value'?.15*p.cost/100:0)}
function summarizeTeam(ans){const weighted=p=>p.id===ans.captain?1.5:1,players=ans.team.filter(p=>p.pos!=='TEC'),withRisk=players.filter(p=>p.risk);return {expected:ans.team.reduce((s,p)=>s+p.pe*weighted(p),0),sd:withRisk.length?avg(withRisk.map(p=>p.risk.sd)):null,negative:withRisk.length?avg(withRisk.map(p=>p.risk.negative)):null,upside:withRisk.length?avg(withRisk.map(p=>p.risk.upside)):null,riskN:withRisk.length,players:players.length}}
function optimize(pool, quotas, budget, strategy='expected') {
  const better=(a,b)=>!b||a.score>b.score+1e-9;
  function put(map,cost,node){if(cost<=budget&&better(node,map.get(cost)))map.set(cost,node)}
  function prune(map){let best=-Infinity;const out=new Map();for(const [cost,node] of [...map].sort((a,b)=>a[0]-b[0])){if(node.score>best+1e-9){out.set(cost,node);best=node.score}}return out}
  let total=[new Map([[0,{score:0,team:[],captain:null}]]),new Map()];
  for(const [pos,count] of Object.entries(quotas)){
    let dp=Array.from({length:count+1},()=>[new Map(),new Map()]);dp[0][0].set(0,{score:0,team:[],captain:null});
    for(const p of pool.filter(x=>x.pos===pos)){
      for(let k=count;k>=1;k--){
        for(let flag=0;flag<2;flag++)for(const [cost,node] of dp[k-1][flag]){
          const next=cost+p.cost;
          put(dp[k][flag],next,{score:node.score+strategyUtility(p,strategy),team:[...node.team,p],captain:node.captain});
          if(!flag&&pos!=='TEC')put(dp[k][1],next,{score:node.score+strategyUtility(p,strategy,1.5),team:[...node.team,p],captain:p.id});
        }
        dp[k]=dp[k].map(prune);
      }
    }
    const joined=[new Map(),new Map()];
    for(let f=0;f<2;f++)for(let g=0;g<2-f;g++)for(const [c1,n1] of total[f])for(const [c2,n2] of dp[count][g]){
      put(joined[f+g],c1+c2,{score:n1.score+n2.score,team:[...n1.team,...n2.team],captain:n1.captain||n2.captain})
    }
    total=joined.map(prune);
  }
  let answer=null;for(const [cost,node] of total[1])if(better(node,answer))answer={...node,cost};return answer
}
const formations={'4-3-3':[2,2,3,3],'3-4-3':[0,3,4,3],'3-5-2':[0,3,5,2],'4-4-2':[2,2,4,2],'4-5-1':[2,2,5,1],'5-3-2':[2,3,3,2],'5-4-1':[2,3,4,1]};

return Object.freeze({STRATEGIES,quantile,riskStats,strategyUtility,summarizeTeam,optimize,formations});
})(avg);
