const json = (res, status, body) => {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 's-maxage=300, stale-while-revalidate=900');
  res.end(JSON.stringify(body));
};

async function getJson(url, timeout = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { 'user-agent': 'Palantir-Knockoff/1.0 public-data-demo' } });
    if (!response.ok) throw new Error(`Upstream ${response.status}`);
    return await response.json();
  } finally { clearTimeout(timer); }
}

export default async function handler(req, res) {
  const type = String(req.query?.type || 'neo');
  const key = process.env.NASA_API_KEY || 'DEMO_KEY';
  try {
    if (type === 'neo') {
      const start = new Date();
      const end = new Date(start.getTime() + 6 * 86400000);
      const iso = d => d.toISOString().slice(0, 10);
      const data = await getJson(`https://api.nasa.gov/neo/rest/v1/feed?start_date=${iso(start)}&end_date=${iso(end)}&detailed=false&api_key=${encodeURIComponent(key)}`);
      const rows = Object.values(data.near_earth_objects || {}).flat().slice(0, 180).map((n, i) => {
        const a = n.close_approach_data?.[0] || {};
        const missKm = Number(a.miss_distance?.kilometers || 0);
        const speed = Number(a.relative_velocity?.kilometers_per_hour || 0);
        return { id:`neo-${n.id}`, type:'asteroid', label:n.name, nasaId:n.id, hazardous:!!n.is_potentially_hazardous_asteroid, diameterMinKm:n.estimated_diameter?.kilometers?.estimated_diameter_min, diameterMaxKm:n.estimated_diameter?.kilometers?.estimated_diameter_max, approach:a.close_approach_date_full || a.close_approach_date, missKm, speed, orbitingBody:a.orbiting_body || 'Earth', risk:n.is_potentially_hazardous_asteroid?92:Math.max(18, 70-Math.log10(Math.max(1,missKm))*7), source:'NASA NeoWs (public API)' };
      });
      return json(res, 200, { source:'NASA NeoWs', rows });
    }
    if (type === 'donki') {
      const end = new Date(); const start = new Date(end.getTime() - 14 * 86400000); const iso=d=>d.toISOString().slice(0,10);
      const [cme, flr, gst] = await Promise.all([
        getJson(`https://api.nasa.gov/DONKI/CME?startDate=${iso(start)}&endDate=${iso(end)}&api_key=${encodeURIComponent(key)}`).catch(()=>[]),
        getJson(`https://api.nasa.gov/DONKI/FLR?startDate=${iso(start)}&endDate=${iso(end)}&api_key=${encodeURIComponent(key)}`).catch(()=>[]),
        getJson(`https://api.nasa.gov/DONKI/GST?startDate=${iso(start)}&endDate=${iso(end)}&api_key=${encodeURIComponent(key)}`).catch(()=>[])
      ]);
      const rows = [];
      [...cme].slice(0,50).forEach((x,i)=>rows.push({id:`cme-${i}-${x.activityID}`,type:'spaceweather',label:`CME ${x.activityID}`,category:'Coronal Mass Ejection',reported:x.startTime,risk:Math.min(100,45+Number(x.cmeAnalyses?.[0]?.speed||0)/25),speed:x.cmeAnalyses?.[0]?.speed,source:'NASA DONKI',url:x.link,note:x.note}));
      [...flr].slice(0,50).forEach((x,i)=>rows.push({id:`flr-${i}-${x.flrID}`,type:'spaceweather',label:`Solar Flare ${x.classType||''}`,category:'Solar Flare',reported:x.beginTime,risk:x.classType?.startsWith('X')?95:x.classType?.startsWith('M')?75:45,source:'NASA DONKI',url:x.link}));
      [...gst].slice(0,30).forEach((x,i)=>rows.push({id:`gst-${i}-${x.gstID}`,type:'spaceweather',label:'Geomagnetic Storm',category:'Geomagnetic Storm',reported:x.startTime,risk:80,source:'NASA DONKI',url:x.link}));
      return json(res,200,{source:'NASA DONKI',rows});
    }
    if (type === 'cad') {
      const data = await getJson('https://ssd-api.jpl.nasa.gov/cad.api?dist-max=0.1&date-min=now&date-max=%2B90&sort=date&limit=150');
      const fields = data.fields || [];
      const rows = (data.data || []).map((r,i)=>Object.fromEntries(fields.map((f,j)=>[f,r[j]]))).map((x,i)=>({id:`cad-${i}-${x.des}`,type:'asteroid',label:x.des,approach:x.cd,missAu:Number(x.dist),missKm:Number(x.dist)*149597870.7,speed:Number(x.v_rel)*3600,hMag:Number(x.h),risk:Math.max(20,95-Number(x.dist)*700),source:'JPL SBDB Close-Approach API'}));
      return json(res,200,{source:'JPL SBDB CAD',rows});
    }
    if (type === 'horizons') {
      const command = String(req.query?.command || '499');
      const url = `https://ssd.jpl.nasa.gov/api/horizons.api?format=json&COMMAND=${encodeURIComponent(command)}&EPHEM_TYPE=VECTORS&CENTER=500@0&START_TIME=2026-07-15&STOP_TIME=2026-07-17&STEP_SIZE=12%20h&VEC_TABLE=1&CSV_FORMAT=YES`;
      const data = await getJson(url);
      return json(res,200,{source:'JPL Horizons',command,result:data.result || '',signature:data.signature || {}});
    }
    return json(res,400,{error:'Unknown space data type'});
  } catch (error) {
    return json(res,502,{error:error?.name==='AbortError'?'NASA/JPL request timed out':String(error?.message||error)});
  }
}
