import {el,node,link} from './dom.mjs';
import {types,hostname,normalizeDNS,hints,compareSnapshots,routingHint} from './network-model.mjs';
const lookup=(host,type)=>'https://dns.google/resolve?'+new URLSearchParams({name:host,type});
const ripe=(endpoint,resource)=>'https://stat.ripe.net/data/'+endpoint+'/data.json?'+new URLSearchParams({resource,sourceapp:'coolcode-hosted-where'});
async function get(url){
 const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw new Error('HTTP '+response.status);
 return response.json();
}
function table(head,rows){
 const outer=node('div',undefined,'scroll'),t=node('table'),th=node('thead'),header=node('tr'),body=node('tbody');
 for(const col of head)header.append(node('th',col));
 th.append(header);t.append(th,body);
 for(const row of rows){const tr=node('tr');for(const cell of row){const td=node('td');td.append(typeof cell==='string'?document.createTextNode(cell):cell);tr.append(td);}body.append(tr);}
 outer.append(t);return outer;
}
function statusText(record){return record?.status==='ok'?record.answers.join(', '):record?.status==='NODATA'?'No record of this type':record?.status==='NXDOMAIN'?'Name not found':record?'Query unavailable':'Not collected';}
function publicAddress(v){
 // Only use DNS-answer IP literals, not input or a URL; avoid private/loopback
 // addresses returned by a public resolver.
 if(/^\d{1,3}(\.\d{1,3}){3}$/.test(v)){
  const n=v.split('.').map(Number);
  return n.every(x=>x<=255)&&!(n[0]===0||n[0]===10||n[0]===127||n[0]>=224||n[0]===169&&n[1]===254||n[0]===172&&n[1]>=16&&n[1]<=31||n[0]===192&&n[1]===168||n[0]===100&&n[1]>=64&&n[1]<=127);
 }
 return /^[0-9a-f:]+$/i.test(v)&&v.includes(':')&&/^[23]/i.test(v);
}
async function run(e){
 e.preventDefault();const status=el('network-status'),output=el('network-results'),button=el('network-go');let host;
 try{host=hostname(el('network-host').value);}catch(err){status.textContent=err.message;return;}
 button.disabled=true;output.replaceChildren();status.textContent='Querying public DNS for '+host+'…';
 try{
  const records=Object.fromEntries(await Promise.all(Object.keys(types).map(async t=>{
   try{return [t,normalizeDNS(t,await get(lookup(host,t)))];}catch{return [t,{status:'unavailable',answers:[]}];}
  })));
  output.append(node('h3','DNS answers · '+host),table(['Type','Observed records','Source'],Object.entries(records).map(([t,r])=>[t,statusText(r),link('DNS JSON',lookup(host,t))])));
  const signals=Object.entries(records).flatMap(([t,r])=>hints(t,r.answers));
  if(signals.length){const list=node('ul',undefined,'network-hints');for(const s of [...new Set(signals)])list.append(node('li',s));output.append(node('p','Recognizable DNS infrastructure hints','network-label'),list);}
  const ips=[...new Set([...(records.A?.answers||[]),...(records.AAAA?.answers||[])])].filter(publicAddress);
  status.textContent='DNS returned '+ips.length+' public address(es). Looking up up to four routing networks…';
  const routes=[],holders=new Map();
  // Sequential lookups respect RIPEstat concurrency guidance. Bound to four IPs and eight ASNs total.
  let holderBudget=8;
  for(const ip of ips.slice(0,4)){
   try{
    const info=(await get(ripe('network-info',ip))).data;
    const asns=[...new Set((info?.asns||[]).map(String).filter(x=>/^\d+$/.test(x)))];
    const descriptions=[];
    for(const asn of asns.slice(0,4)){
     if(!holders.has(asn)&&holderBudget>0){holderBudget--;try{const a=(await get(ripe('as-overview','AS'+asn))).data;holders.set(asn,a?.holder||'Holder unavailable');}catch{holders.set(asn,'Holder unavailable');}}
     const holder=holders.get(asn)||'Holder not queried';
     descriptions.push('AS'+asn+' · '+holder+(routingHint(holder)?' · '+routingHint(holder):''));
    }
    routes.push([ip,info?.prefix||'No prefix reported',descriptions.join(' | ')||'No origin ASN reported',link('RIPEstat',ripe('network-info',ip))]);
   }catch{routes.push([ip,'Lookup unavailable','Could not retrieve routing data',link('RIPEstat',ripe('network-info',ip))]);}
  }
  if(routes.length)output.append(node('h3','Announced IP networks (RIPEstat)'),table(['DNS address','Routing prefix','Origin ASN / AS holder','Source'],routes));
  output.append(node('p','These are routing observations, not verified hosting locations. An ASN holder may be a transit provider, CDN or reverse proxy. NS indicates authoritative DNS; MX indicates mail delivery. Neither establishes data residency.','network-note'));
  status.textContent='Lookup finished · '+new Date().toISOString()+(ips.length>4?' · IP routing lookup capped at four addresses.':'')+(Object.values(records).some(r=>r.status==='unavailable')?' · Some DNS queries were unavailable.':'');
 }catch(err){status.textContent='Lookup could not be completed: '+err.message;}finally{button.disabled=false;}
}
async function history(){
 const status=el('history-status'),select=el('history-domain'),out=el('history-results');
 try{
  const [response,catalog]=await Promise.all([fetch('./network-history.json'),fetch('./data.json')]);
  if(!response.ok||!catalog.ok)throw new Error('Missing published history');
  const data=await response.json(),services=await catalog.json();
  const names=[...new Set([...Object.keys(data.domains||{}),...services.rows.map(r=>r.network_domain).filter(Boolean)])].sort();
  for(const name of names)select.add(new Option(name,name));
  if(names.includes('dal.ca'))select.value='dal.ca';
  function draw(){
   out.replaceChildren();
   const d=data.domains?.[select.value],observations=d?.observations||[];
   status.textContent=observations.length+' dated observations for '+select.value+(d?.last_attempt?' · Last attempted '+d.last_attempt:'')+'.';
   if(!observations.length){out.append(node('p','No observation has been collected for this domain yet. The first scheduled collection establishes a baseline.','empty'));return;}
   const ordered=[...observations].sort((a,b)=>a.date.localeCompare(b.date)).reverse();
   out.append(table(['Observed (UTC)','A','AAAA','CNAME','MX','NS'],ordered.map(o=>[o.date,...Object.keys(types).map(t=>statusText(o.records[t]))])));
   const latest=ordered[0],previous=ordered[1];
   if(previous){
    const changes=compareSnapshots(previous,latest);
    if(changes.length){const list=node('ul');for(const c of changes)list.append(node('li',c.type+' · '+c.before+' → '+c.after+(c.added.length?' · Added: '+c.added.join(', '):'')+(c.removed.length?' · Removed: '+c.removed.join(', '):'')));out.append(node('h3','Changes between latest two observations'),list);}
    else out.append(node('p','No difference detected in record types successfully observed on both dates.','fine'));
   }else out.append(node('p','This is the baseline. A second observation is required to detect changes.','fine'));
   if(d?.failed_types?.length)out.append(node('p','Last attempt unavailable for: '+d.failed_types.join(', ')+'. Previous observations retained.','network-note'));
  }
  select.onchange=draw;draw();
 }catch{status.textContent='Published observation history unavailable. Live DNS lookup is still available.';}
}
el('network-form').addEventListener('submit',run);
history();
