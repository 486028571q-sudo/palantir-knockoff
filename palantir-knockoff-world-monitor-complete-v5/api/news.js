function normalize(items,provider){return (items||[]).filter(x=>x?.url&&x?.title).map(x=>({title:x.title,url:x.url,source:x.source?.name||x.source||provider,date:x.publishedAt||x.published_at||x.seendate||"",description:x.description||x.content||"Public-source coverage related to this item.",image:x.image||x.urlToImage||x.socialimage||"",provider}));}
async function fetchJson(url,opts={},timeout=9000){const c=new AbortController();const t=setTimeout(()=>c.abort(),timeout);try{const r=await fetch(url,{...opts,signal:c.signal});const raw=await r.text();let d={};try{d=JSON.parse(raw)}catch{}if(!r.ok)throw new Error(d?.message||d?.errors?.join?.(", ")||`HTTP ${r.status}`);return d;}finally{clearTimeout(t)}}
export default async function handler(req,res){
  const q=String(req.query?.q||"world event").slice(0,300); const merged=[]; const seen=new Set();
  const push=rows=>{for(const x of rows){const k=(x.url||x.title).toLowerCase();if(!seen.has(k)){seen.add(k);merged.push(x)}}};
  const tasks=[];
  if(process.env.GNEWS_API_KEY) tasks.push(fetchJson(`https://gnews.io/api/v4/search?q=${encodeURIComponent(q)}&lang=en&max=10&sortby=publishedAt&apikey=${encodeURIComponent(process.env.GNEWS_API_KEY)}`).then(d=>push(normalize(d.articles,"GNews"))).catch(()=>{}));
  if(process.env.NEWS_API_KEY) tasks.push(fetchJson(`https://newsapi.org/v2/everything?q=${encodeURIComponent(q)}&language=en&pageSize=10&sortBy=publishedAt`,{headers:{"X-Api-Key":process.env.NEWS_API_KEY}}).then(d=>push(normalize(d.articles,"NewsAPI"))).catch(()=>{}));
  tasks.push(fetchJson(`https://api.gdeltproject.org/api/v2/doc/doc?query=${encodeURIComponent(q)}&mode=artlist&maxrecords=12&format=json&sort=hybridrel`).then(d=>push(normalize(d.articles,"GDELT"))).catch(()=>{}));
  await Promise.allSettled(tasks);
  res.setHeader("Cache-Control","s-maxage=180, stale-while-revalidate=900");
  res.status(200).json({items:merged.slice(0,20)});
}
