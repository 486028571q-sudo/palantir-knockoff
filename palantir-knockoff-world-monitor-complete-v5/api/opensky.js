const HUBS = [[40.64,-73.78],[51.47,-0.46],[25.25,55.36],[35.55,139.78],[1.36,103.99],[33.94,-118.4],[49.01,2.55],[13.44,-89.06],[19.44,-99.07],[52.31,4.76],[41.30,2.08],[-33.94,151.18]];
async function getJson(url, timeout=8500){const c=new AbortController();const t=setTimeout(()=>c.abort(),timeout);try{const r=await fetch(url,{signal:c.signal,headers:{"User-Agent":"Palantir-World-Monitor/4.0"}});if(!r.ok)throw new Error(`${r.status}`);return await r.json();}finally{clearTimeout(t)}}
function fromOpenSky(s){return {id:`AIR-${s[0]}`,type:'plane',label:(s[1]||s[0]).trim(),country:s[2],lon:s[5],lat:s[6],alt:s[7]||s[13]||0,speed:s[9]?Math.round(s[9]*3.6):0,heading:s[10]||0,icao24:s[0],squawk:s[14]||undefined,verticalRate:Number.isFinite(s[11])?+s[11].toFixed(1):undefined,onGround:Boolean(s[8]),lastContact:s[4],source:'OpenSky Network live',risk:5};}
function fromAdsb(a){const altFeet=Number(a.alt_geom ?? a.alt_baro);return {id:`AIR-${a.hex}`,type:'plane',label:String(a.flight||a.r||a.hex).trim(),registration:a.r||undefined,aircraftType:a.t||undefined,lon:Number(a.lon),lat:Number(a.lat),alt:Number.isFinite(altFeet)?Math.round(altFeet*0.3048):0,speed:Number.isFinite(Number(a.gs))?Math.round(Number(a.gs)*1.852):0,heading:Number(a.true_heading ?? a.track ?? 0),icao24:a.hex,squawk:a.squawk||undefined,verticalRate:Number.isFinite(Number(a.geom_rate??a.baro_rate))?Math.round(Number(a.geom_rate??a.baro_rate)*0.00508*10)/10:undefined,onGround:a.alt_baro==='ground',source:'ADSB.lol open live data',risk:a.emergency&&a.emergency!=='none'?75:5};}
export default async function handler(req,res){
  const all=new Map(), warnings=[];
  try{const d=await getJson('https://opensky-network.org/api/states/all',10000);for(const s of (d.states||[])){if(Number.isFinite(s[5])&&Number.isFinite(s[6])){const x=fromOpenSky(s);all.set(x.icao24,x);}}}catch(e){warnings.push(`OpenSky: ${e.message}`)}
  const results=await Promise.allSettled(HUBS.map(([lat,lon])=>getJson(`https://api.adsb.lol/v2/lat/${lat}/lon/${lon}/dist/250`,6500)));
  for(const result of results){if(result.status!=='fulfilled')continue;for(const a of (result.value.ac||[])){if(!Number.isFinite(a.lat)||!Number.isFinite(a.lon)||!a.hex)continue;const x=fromAdsb(a),old=all.get(x.icao24);all.set(x.icao24,{...old,...x,source:old?'OpenSky + ADSB.lol live':'ADSB.lol open live data'});}}
  const points=[...all.values()].slice(0,1800);
  res.setHeader('Cache-Control','s-maxage=15, stale-while-revalidate=45');
  res.status(points.length?200:503).json({points,mode:'live-only',sources:['OpenSky Network','ADSB.lol'],warnings});
}
