function json(res,status,body){res.status(status).setHeader("Content-Type","application/json; charset=utf-8");res.end(JSON.stringify(body));}
export default async function handler(req,res){
  const key=process.env.OPENWEATHER_API_KEY; const lat=Number(req.query?.lat); const lon=Number(req.query?.lon);
  if(!key) return json(res,503,{error:"OPENWEATHER_API_KEY is not configured."});
  if(!Number.isFinite(lat)||!Number.isFinite(lon)) return json(res,400,{error:"Valid lat and lon are required."});
  try{
    const c=new AbortController(); const t=setTimeout(()=>c.abort(),9000);
    const u=`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${encodeURIComponent(key)}`;
    const r=await fetch(u,{signal:c.signal}); clearTimeout(t); const raw=await r.text(); let d={}; try{d=JSON.parse(raw)}catch{}
    if(!r.ok) return json(res,r.status,{error:d?.message||`OpenWeather returned ${r.status}`});
    res.setHeader("Cache-Control","s-maxage=180, stale-while-revalidate=600");
    return json(res,200,{temperature:d.main?.temp,feelsLike:d.main?.feels_like,humidity:d.main?.humidity,pressure:d.main?.pressure,windSpeed:d.wind?.speed,windDirection:d.wind?.deg,clouds:d.clouds?.all,visibility:d.visibility,condition:d.weather?.[0]?.main||"",description:d.weather?.[0]?.description||"",icon:d.weather?.[0]?.icon||"",station:d.name||""});
  }catch(e){return json(res,500,{error:e?.name==="AbortError"?"OpenWeather request timed out.":(e?.message||"Weather request failed.")});}
}
