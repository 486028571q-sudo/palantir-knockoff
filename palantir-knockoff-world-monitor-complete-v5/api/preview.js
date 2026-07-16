import dns from 'node:dns/promises';
import net from 'node:net';

function decodeHtml(value=''){
  return value.replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&').replace(/&quot;/gi,'"').replace(/&#39;/gi,"'").replace(/&lt;/gi,'<').replace(/&gt;/gi,'>').replace(/&#(\d+);/g,(_,n)=>String.fromCharCode(Number(n))).replace(/\s+/g,' ').trim();
}
function meta(html,key){
  const patterns=[new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]+content=["']([^"']+)["'][^>]*>`,'i'),new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${key}["'][^>]*>`,'i')];
  for(const p of patterns){const m=html.match(p);if(m)return decodeHtml(m[1]);}return'';
}
function titleOf(html){const m=html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);return m?decodeHtml(m[1].replace(/<[^>]+>/g,' ')):'';}
function textOf(html){
  const cleaned=html.replace(/<script[\s\S]*?<\/script>/gi,' ').replace(/<style[\s\S]*?<\/style>/gi,' ').replace(/<noscript[\s\S]*?<\/noscript>/gi,' ');
  const paras=[...cleaned.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map(m=>decodeHtml(m[1].replace(/<[^>]+>/g,' '))).filter(t=>t.length>55);
  return paras.slice(0,40).join('\n\n').slice(0,24000);
}
function privateIp(ip){
  if(net.isIPv4(ip)){const p=ip.split('.').map(Number);return p[0]===10||p[0]===127||p[0]===0||p[0]===169&&p[1]===254||p[0]===172&&p[1]>=16&&p[1]<=31||p[0]===192&&p[1]===168;}
  return ip==='::1'||ip.startsWith('fc')||ip.startsWith('fd')||ip.startsWith('fe80:');
}
async function assertPublic(url){
  if(!['http:','https:'].includes(url.protocol))throw new Error('Unsupported URL protocol');
  if(['localhost','0.0.0.0'].includes(url.hostname))throw new Error('Private hosts are not allowed');
  const rows=await dns.lookup(url.hostname,{all:true});if(!rows.length||rows.some(x=>privateIp(x.address)))throw new Error('Private network destinations are not allowed');
}
export default async function handler(req,res){
  try{
    const raw=String(req.query?.url||'');if(!raw)throw new Error('Missing URL');const url=new URL(raw);await assertPublic(url);
    const c=new AbortController();const timer=setTimeout(()=>c.abort(),8000);
    const r=await fetch(url,{signal:c.signal,redirect:'follow',headers:{'user-agent':'Mozilla/5.0 (compatible; PalantirPublicPreview/1.0)','accept':'text/html,application/xhtml+xml'}});clearTimeout(timer);
    if(!r.ok)throw new Error(`Source returned HTTP ${r.status}`);const type=r.headers.get('content-type')||'';if(!type.includes('text/html'))throw new Error('Source is not an HTML page');
    const reader=r.body?.getReader();let chunks=[],total=0;if(reader){while(total<2_500_000){const {done,value}=await reader.read();if(done)break;chunks.push(value);total+=value.byteLength;}reader.cancel().catch(()=>{});}const html=new TextDecoder().decode(Buffer.concat(chunks.map(x=>Buffer.from(x))));
    const imageRaw=meta(html,'og:image')||meta(html,'twitter:image');let image='';if(imageRaw){try{image=new URL(imageRaw,url).href;}catch{}}
    res.setHeader('Cache-Control','s-maxage=900, stale-while-revalidate=3600');res.status(200).json({title:meta(html,'og:title')||meta(html,'twitter:title')||titleOf(html),description:meta(html,'og:description')||meta(html,'description')||meta(html,'twitter:description'),image,text:textOf(html),source:new URL(r.url).hostname,url:r.url});
  }catch(error){res.status(422).json({error:error?.name==='AbortError'?'Preview timed out':String(error?.message||'Preview unavailable')});}
}
