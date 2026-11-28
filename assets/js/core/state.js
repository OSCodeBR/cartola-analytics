// Estado e utilitários compartilhados.
const APP_VERSION='V1.1.1';
let H=[]; const broad=r=>({LD:"LAT",LE:"LAT","Z D":"ZAG","Z E":"ZAG",VOL:"MEI",MC:"MEI",PD:"ATA",PE:"ATA",CA:"ATA"}[r]||r); 
const $=x=>document.getElementById(x);const avg=a=>a.reduce((s,v)=>s+v,0)/a.length;const fmt=x=>x==null?'—':x.toFixed(2).replace('.',',');const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let CALENDAR=defaultCalendar, activeRound=baseRound, followCurrent=true;
const seasonOf=x=>x.temporada===undefined?2026:x.temporada;
const validSeason=s=>Number.isInteger(s)&&s>=2026&&s<=2100;
const roundKey=x=>keyRound(seasonOf(x),x.rodada);
let historyCache={base:null,key:null,rows:[]};const currentHistory=()=>{const key=roundKey(activeRound);if(historyCache.base!==H||historyCache.key!==key)historyCache={base:H,key,rows:H.filter(x=>seasonOf(x)===activeRound.temporada&&x.rodada<activeRound.rodada)};return historyCache.rows};
const seasonHistory=()=>H.filter(x=>seasonOf(x)===activeRound.temporada);
const marketCompatible=()=>!!MARKET&&seasonOf(MARKET)===activeRound.temporada&&MARKET.rodada===activeRound.rodada;
let byId=new Map(), identityMap=new Map(),tacticalIndex=new Map(),tacticalProfiles=new Map();
let modelState={active:0,selected:0,reason:'Histórico insuficiente.',ridge:null},modelCacheH=null,modelCacheRound='';
let MARKET=null;
const marketStatuses={2:'Dúvida',3:'Suspenso',5:'Contundido',6:'Nulo',7:'Provável'};
let captainState=null;
const portalResults={team:null,mc:null,captain:null,reserve:null};
let visualTeam=null,visualBank=null,visualCaptain=null;
let feedConfig={},syncBusy=false,feedAudit={},lastAttempt=0,localBusy=false;const FEED_INTERVAL=15*60*1000;
