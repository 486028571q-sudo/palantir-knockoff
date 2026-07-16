export default async function handler(req,res){
  const key=process.env.WINDY_WEBCAMS_API_KEY;
  const lat=Number(req.query?.lat), lon=Number(req.query?.lon);
  const global=String(req.query?.global||'')==='1';
  if(!key)return res.status(200).json({items:[],error:'WINDY_WEBCAMS_API_KEY is not configured'});
  try{
    const endpoint=global
      ? 'https://api.windy.com/webcams/api/v3/webcams?limit=100&include=images,location,player,urls'
      : `https://api.windy.com/webcams/api/v3/webcams?nearby=${lat},${lon},75&limit=12&include=images,location,player,urls`;
    if(!global&&(!Number.isFinite(lat)||!Number.isFinite(lon)))return res.status(400).json({items:[]});
    const c=new AbortController();const t=setTimeout(()=>c.abort(),12000);
    const r=await fetch(endpoint,{headers:{'x-windy-api-key':key},signal:c.signal});clearTimeout(t);
    if(!r.ok)throw new Error(`Windy Webcams returned ${r.status}`);
    const d=await r.json();const webcams=d.webcams||d.result?.webcams||[];
    const items=webcams.map(w=>{
      const live=w.player?.live;
      const liveUrl=typeof live==='string'?live:(live?.embed||live?.url||'');
      const timelapse=w.player?.day?.embed||w.player?.month?.embed||'';
      const loc=w.location||{};
      return {id:String(w.webcamId||w.id||''),title:w.title||loc.city||'Public webcam',provider:'Windy Webcams',image:w.images?.current?.full||w.images?.current?.preview||w.images?.current?.thumbnail||'',liveUrl,timelapseUrl:timelapse,url:liveUrl||timelapse||w.urls?.detail||`https://www.windy.com/webcams/${w.webcamId||''}`,isLive:Boolean(liveUrl),lat:Number(loc.latitude??loc.lat),lon:Number(loc.longitude??loc.lon),distanceKm:Number(w.distance||0)};
    }).filter(x=>Number.isFinite(x.lat)&&Number.isFinite(x.lon));
    res.setHeader('Cache-Control','s-maxage=120, stale-while-revalidate=600');res.status(200).json({items});
  }catch(e){res.status(200).json({items:[],error:e?.message||'Webcam source unavailable'});}
}
