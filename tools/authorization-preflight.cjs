// Offline validation of declared scope, not authentication of legal permission.
const KEYS=['calendario','historico','mercado'];
function deny(message){throw Error(message)}
function safeURL(raw){if(typeof raw!=='string'||raw.length>2048)deny('URL ausente ou inválida');let u;try{u=new URL(raw)}catch{deny('URL inválida')}if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash||u.port)deny('Exige HTTPS sem credenciais, porta, query ou fragmento');return u.href}
function validateAuthorization(env,now=Date.now()){
 if(env.CARTOLA_DATA_AUTHORIZED!=='true'||env.CARTOLA_STORAGE_AUTHORIZED!=='true')deny('Autorizações de fonte e armazenamento obrigatórias');
 if(!Number.isFinite(now))deny('Relógio inválido');
 let r;try{if(typeof env.CARTOLA_AUTHORIZATION_RECORD!=='string'||env.CARTOLA_AUTHORIZATION_RECORD.length>24000)deny('Registro ausente');r=JSON.parse(env.CARTOLA_AUTHORIZATION_RECORD)}catch{deny('Registro privado de autorização ausente ou inválido')}
 if(!r||r.schema!=='cartola-authorization-v1'||typeof r.reference!=='string'||!r.reference.trim()||r.reference.length>200||typeof r.issuer!=='string'||!r.issuer.trim()||r.issuer.length>200)deny('Identificação da autorização inválida');
 const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString()===x.replace('Z','.000Z')?Date.parse(x):NaN;
 const start=date(r.validFrom),end=date(r.validUntil);if(!Number.isFinite(start)||!Number.isFinite(end)||start>=end||now<start||now>=end)deny('Autorização fora da vigência');
 for(const k of ['automatedRead','storage','analytics','anonymousDistribution'])if(r.permissions?.[k]!==true)deny('Escopo insuficiente: '+k);
 if(r.unrestrictedRunFrequency!==true)deny('Frequência limitada: quota durável ainda não implementada');
 const urls={calendario:env.CARTOLA_CALENDAR_URL,historico:env.CARTOLA_HISTORY_URL,mercado:env.CARTOLA_MARKET_URL};
 for(const k of KEYS){if(safeURL(urls[k])!==safeURL(r.sources?.[k]))deny('Fonte fora do escopo: '+k);urls[k]=safeURL(urls[k])}
 const destination={bucket:env.CARTOLA_S3_BUCKET,prefix:env.CARTOLA_S3_PREFIX,region:env.AWS_REGION};
 if(!/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/.test(destination.bucket||'')||!/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/.test(destination.prefix||'')||!/^[a-z0-9-]+$/.test(destination.region||''))deny('Destino inválido');
 for(const k of Object.keys(destination))if(r.destination?.[k]!==destination[k])deny('Destino fora do escopo: '+k);
 if(typeof env.CARTOLA_AWS_ROLE_ARN!=='string'||!/^arn:aws:iam::\d{12}:role\/[\w+=,.@/-]+$/.test(env.CARTOLA_AWS_ROLE_ARN)||r.destination.roleArn!==env.CARTOLA_AWS_ROLE_ARN)deny('Identidade AWS fora do escopo');
 return {urls,destination,validUntil:r.validUntil};
}
module.exports={validateAuthorization};
if(require.main===module){try{validateAuthorization(process.env);console.log('PASS: escopo declarado consistente; autorização documental não autenticada; nenhuma rede.')}catch(e){console.error('Preflight bloqueado: '+e.message);process.exitCode=1}}
