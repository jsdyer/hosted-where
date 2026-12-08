export const types=Object.freeze({A:1,AAAA:28,CNAME:5,MX:15,NS:2});
export function hostname(input){
 const s=String(input).trim().toLowerCase().replace(/\.$/,'');
 if(s.length>253||!s.includes('.')||!/[a-z]/.test(s.split('.').at(-1))||!s.split('.').every(x=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(x))||/\.(localhost|local|internal|lan|home|invalid|test|example|onion|arpa)$/.test(s))throw new Error('Enter a public hostname only, without a URL, port, email address or path.');
 return s;
}
export function normalizeDNS(type,data){
 if(!data||!Number.isInteger(data.Status))throw new Error('Unexpected DNS response');
 if(data.Status===3)return {status:'NXDOMAIN',answers:[]};
 if(data.Status!==0)return {status:'unavailable',answers:[]};
 const answers=[...new Set((Array.isArray(data.Answer)?data.Answer:[]).filter(r=>r.type===types[type]&&typeof r.data==='string').map(r=>r.data.trim().toLowerCase().replace(/\.$/,m=>m)))].sort();
 return {status:answers.length?'ok':'NODATA',answers};
}
const suffix=(host,root)=>host===root||host.endsWith('.'+root);
export function hints(type,answers){
 const known=[];
 for(const v of answers){
  const host=v.trim().split(/\s+/).at(-1).replace(/\.$/,'').toLowerCase();
  if(type==='MX'){
   if(suffix(host,'mail.protection.outlook.com'))known.push('Microsoft Exchange Online Protection · mail gateway');
   if(suffix(host,'google.com')||suffix(host,'googlemail.com'))known.push('Google · mail gateway');
   if(suffix(host,'pphosted.com'))known.push('Proofpoint · mail gateway');
   if(suffix(host,'mimecast.com'))known.push('Mimecast · mail gateway');
  }
  if(type==='NS'&&suffix(host,'ns.cloudflare.com'))known.push('Cloudflare · authoritative DNS (not proof of CDN use)');
  if(type==='NS'&&/^ns-\d+\.awsdns-\d+\./.test(host))known.push('Amazon Route 53 · authoritative DNS');
  if(type==='CNAME'){
   if(suffix(host,'cloudfront.net'))known.push('Amazon CloudFront · CDN hostname');
   if(suffix(host,'azureedge.net')||suffix(host,'azurefd.net'))known.push('Microsoft Azure · edge hostname');
   if(suffix(host,'fastly.net'))known.push('Fastly · edge hostname');
   if(suffix(host,'akamai.net')||suffix(host,'akamaiedge.net')||suffix(host,'edgekey.net')||suffix(host,'edgesuite.net'))known.push('Akamai · edge hostname');
   if(suffix(host,'pages.dev')||suffix(host,'workers.dev'))known.push('Cloudflare · service hostname');
   if(suffix(host,'github.io'))known.push('GitHub Pages · service hostname');
  }
 }
 return [...new Set(known)];
}
export function compareSnapshots(old,current){
 const changes=[];
 for(const t of Object.keys(types)){
  const a=old?.records?.[t],b=current?.records?.[t];
  if(!a||!b||a.status==='unavailable'||b.status==='unavailable')continue;
  const x=new Set(a.answers),y=new Set(b.answers);
  const added=[...y].filter(v=>!x.has(v)),removed=[...x].filter(v=>!y.has(v));
  if(added.length||removed.length||a.status!==b.status)changes.push({type:t,added,removed,before:a.status,after:b.status});
 }
 return changes;
}
export function routingHint(holder){
 if(/cloudflare/i.test(holder))return 'Cloudflare routing network; a proxy or edge is possible, not established.';
 if(/fastly|akamai/i.test(holder))return 'An edge/CDN network is possible; the origin location is unknown.';
 return '';
}
