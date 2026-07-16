import { createSignal, onCleanup, onMount, Show } from "solid-js";

type SearchMode = "regular" | "ai" | "exif";

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const script = document.createElement("script");
    script.src = src;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Unable to load ${src}`));
    document.head.appendChild(script);
  });
}

export default function Home() {
  const [leftCollapsed, setLeftCollapsed] = createSignal(localStorage.getItem("palantir.leftCollapsed") === "1");
  const [rightCollapsed, setRightCollapsed] = createSignal(localStorage.getItem("palantir.rightCollapsed") === "1");
  const [mode, setMode] = createSignal<SearchMode>("regular");
  const [menuOpen, setMenuOpen] = createSignal(false);
  const [query, setQuery] = createSignal("");
  const [aiBusy, setAiBusy] = createSignal(false);
  const [aiAnswer, setAiAnswer] = createSignal("");
  const [exifState, setExifState] = createSignal<"idle"|"loaded"|"shredding"|"printing"|"printed"|"destroying">("idle");
  const [imageUrl, setImageUrl] = createSignal("");
  const [coords, setCoords] = createSignal<{lat:number;lon:number}|null>(null);
  let fileInput!: HTMLInputElement;

  const toggleLeft = () => setLeftCollapsed(v => { const next=!v; localStorage.setItem("palantir.leftCollapsed", next?"1":"0"); requestAnimationFrame(()=>window.dispatchEvent(new Event("resize"))); return next; });
  const toggleRight = () => setRightCollapsed(v => { const next=!v; localStorage.setItem("palantir.rightCollapsed", next?"1":"0"); requestAnimationFrame(()=>window.dispatchEvent(new Event("resize"))); return next; });

  onMount(async () => {
    (window as any).__PALANTIR_UI__ = {
      askGemini: async (prompt: string) => {
        setMode("ai");
        setQuery(prompt);
        await runAi(prompt);
      }
    };
    await loadScript("https://cesium.com/downloads/cesiumjs/releases/1.143/Build/Cesium/Cesium.js");
    await loadScript("https://cdn.jsdelivr.net/npm/satellite.js@6.0.1/dist/satellite.min.js");
    await loadScript("https://cdn.jsdelivr.net/npm/hls.js@1.5.18/dist/hls.min.js");
    await loadScript("/legacy-app.js");
  });
  onCleanup(() => { const u=imageUrl(); if(u) URL.revokeObjectURL(u); delete (window as any).__PALANTIR_UI__; });

  const applyRegularSearch = () => {
    const input = document.getElementById("searchInput") as HTMLInputElement | null;
    if (!input) return;
    input.value = query();
    input.dispatchEvent(new Event("input", { bubbles:true }));
  };

  const runAi = async (promptOverride?: string) => {
    const promptText = (promptOverride ?? query()).trim();
    if (!promptText || aiBusy()) return;
    setAiBusy(true); setAiAnswer("Contacting Gemini 3.5 Flash…");
    try {
      const bridge = (window as any).__PALANTIR__;
      const context = bridge?.context?.() || { search: query(), note:"SolidStart unified AI search" };
      const r = await fetch("/api/gemini", { method:"POST", headers:{"content-type":"application/json"}, body:JSON.stringify({prompt:promptText,context,history:[]}) });
      const raw = await r.text(); let data:any = {}; try { data = JSON.parse(raw); } catch { data = { error: raw || `HTTP ${r.status}` }; }
      if (!r.ok) { const details = Array.isArray(data.details) ? data.details.map((x:any)=>`${x.model||"model"}: ${x.error||x.status||"failed"}`).join(" | ") : ""; throw new Error(`${data.error || "Gemini request failed"}${details?` — ${details}`:""}`); }
      setAiAnswer(`${data.answer || "No response."}${data.model?`

Model: ${data.model}`:""}`);
      if (data.searchQuery) { setQuery(data.searchQuery); bridge?.search?.(data.searchQuery); }
      if (data.focusId) bridge?.focus?.(data.focusId);
    } catch (e:any) { setAiAnswer(`Agent unavailable: ${e.message}`); }
    finally { setAiBusy(false); }
  };

  const submit = () => mode()==="ai" ? runAi() : mode()==="regular" ? applyRegularSearch() : fileInput?.click();

  const readExif = async (file: File) => {
    if (!file) return;
    const old=imageUrl(); if(old) URL.revokeObjectURL(old);
    setImageUrl(URL.createObjectURL(file)); setCoords(null); setExifState("loaded");
    await new Promise(r=>setTimeout(r,350)); setExifState("shredding");
    try {
      const { default: ExifReader } = await import("exifreader");
      const tags:any = await ExifReader.load(file, { expanded:true });
      const gps = tags?.gps;
      const lat = Number(gps?.Latitude ?? tags?.GPSLatitude?.description);
      const lon = Number(gps?.Longitude ?? tags?.GPSLongitude?.description);
      await new Promise(r=>setTimeout(r,1700));
      if (Number.isFinite(lat) && Number.isFinite(lon)) setCoords({lat,lon});
      setImageUrl(""); setExifState("printing"); await new Promise(r=>setTimeout(r,900)); setExifState("printed");
    } catch {
      await new Promise(r=>setTimeout(r,1400)); setImageUrl(""); setExifState("printing"); await new Promise(r=>setTimeout(r,700)); setExifState("printed");
    }
  };

  const zoomToExif = () => { const c=coords(); if(!c) return; (window as any).__PALANTIR__?.flyTo?.(c.lat,c.lon); };
  const destroySlip = async () => { setExifState("destroying"); await new Promise(r=>setTimeout(r,700)); setCoords(null); setExifState("idle"); };

  return <>
    <link rel="stylesheet" href="/legacy.css" />
    <div id="cesiumContainer"></div><div class="scanlines" aria-hidden="true"></div>
    <main class="hud">
      <header class="panel topbar">
        <div class="brand-wrap"><div class="brand-line"><h1>Palantir Knockoff</h1><span id="saleTag" class="sale-tag">🔥 100% OFF!!</span></div><p>// WORLD MONITOR / FOUNDRY-INSPIRED OPERATIONAL VIEW</p></div>
        <div class="status-pill">STATE: GLOBAL OVERWATCH</div><nav class="world-modes" aria-label="World mode"><button id="modeEarth" class="active">EARTH</button><button id="modeOrbit">ORBIT</button><button id="modeMoon">MOON</button><button id="modeMars">MARS</button><button id="modeJupiter">JUPITER</button><button id="modeSaturn">SATURN</button><button id="modeUranus">URANUS</button><button id="modeNeptune">NEPTUNE</button><button id="modePluto">PLUTO</button><button id="modeMercury">MERCURY</button><button id="modeVenus">VENUS</button><button id="modeCeres">CERES</button><button id="modeVesta">VESTA</button><button id="modeTitan">TITAN</button><button id="modeEuropa">EUROPA</button><button id="modeGanymede">GANYMEDE</button><button id="modeCallisto">CALLISTO</button><button id="modeIo">IO</button><button id="modePhobos">PHOBOS</button><button id="modeBennu">BENNU</button><button id="modeRyugu">RYUGU</button></nav><div class="kpi-strip"><div><small>OBJECTS</small><b id="totalObjects">0</b></div><div><small>BUILDINGS</small><b id="buildingsStatus">LOADING</b></div></div>
        <div class="telemetry"><span>VECTOR: <b id="coords">LAT 00.0000 | LNG 00.0000</b></span><span>ZULU: <b id="clock">00:00:00Z</b></span></div>
      </header>
      <section class="workspace">
        <aside class={`panel sidebar left-panel collapsible ${leftCollapsed()?"collapsed":""}`}>
          <button class="edge-toggle left" onClick={toggleLeft} aria-label="Toggle layers panel">{leftCollapsed()?"›":"‹"}</button>
          <div class="panel-content">
          <h2>// OPERATIONAL DATA LAYERS</h2>
          {[
            ["layerPlanes","✈","AIRCRAFT / ADS-B","planeCount","0 tracks"],["layerShips","⚓","MARITIME / AIS","shipCount","0 vessels"],["layerCars","●","PUBLIC GROUND TRANSIT","carCount","0 live units"],["layerCctv","▣","LIVE / PUBLIC WEBCAMS","cctvCount","0 cameras"],["layerFlock","◉","PUBLIC CAMERA REGISTRIES","flockCount","0 verified nodes"],["layerSatellites","◈","ORBITAL OBJECTS","satelliteCount","0 objects"],["layerAsteroids","☄","NEAR-EARTH ASTEROIDS","asteroidCount","0 objects"],["layerSpaceWeather","☀","NASA SPACE WEATHER","spaceWeatherCount","0 events"],["layerWeather","☁","OPENWEATHER CONDITIONS","weatherCount","on-demand + radar"],["layerMissions","⌁","PLANETARY MISSIONS","missionCount","0 sites"],["layerInfrastructure","▲","AIRPORTS & PORTS","","reference nodes"],["layerQuakes","⚠","USGS EARTHQUAKES","quakeCount","0 events"],["layerEvents","◆","NASA EONET EVENTS","eventCount","0 events"],["layerSafety","✦","REAL NEWS INCIDENTS","safetyCount","0 reports"],["layerPoliceCams","◎","POLICE / PUBLIC CAMS","","verified public sources"]
          ].map(x=><label class="layer-row"><input id={x[0]} type="checkbox" checked/><span>{x[1]}</span><div><b>{x[2]}</b><small id={x[3]||undefined}>{x[4]}</small></div></label>)}
          <div class="layer-actions"><button id="layersAll">ALL</button><button id="layersNone">NONE</button><button id="layersLive">LIVE-FIRST</button></div>
          <h2>// MAP & CAMERA</h2><div class="button-grid"><button id="monoBtn" class="active">MONOCHROME</button><button id="naturalBtn">NATURAL</button><button id="satelliteBtn">SATELLITE</button><button id="streetsBtn">STREETS</button><button id="weatherRadarBtn">WEATHER RADAR</button><button id="nightLightsBtn">CITY NIGHT LIGHTS</button><button id="photoBuildingsBtn">PHOTO 3D</button><button id="googleAerialBtn">GOOGLE AERIAL</button><button id="homeBtn">GLOBAL VIEW</button><button id="cityBtn">3D CITY</button><label class="map-toggle"><input id="layerBuildings" type="checkbox" checked/> OSM 3D BUILDINGS</label><button id="locateBtn">TRACK MY LOCATION</button><button id="returnLocationBtn">RETURN TO ME</button></div>
          <div id="weatherLegend" class="weather-legend" aria-hidden="true"><div class="legend-head"><b>PRECIPITATION RADAR</b><span>OpenWeather · approximate intensity</span></div><div class="legend-gradient"></div><div class="legend-labels"><span>LIGHT</span><span>MODERATE</span><span>HEAVY</span><span>EXTREME</span></div></div><h2>// LIVE SOURCE STATUS</h2><div class="source-list">{[["CESIUM / OSM","cesiumStatus","CONNECTING"],["OPENSKY","openskyStatus","CONNECTING"],["AISSTREAM","aisStatus","WAITING"],["USGS","usgsStatus","CONNECTING"],["NASA EONET","eonetStatus","CONNECTING"],["NASA NEO / DONKI","spaceStatus","CONNECTING"],["MAPTILER","mapTilerStatus","CONNECTING"],["OPENWEATHER","weatherStatus","CONNECTING"],["NEWS AGGREGATOR","newsStatus","CONNECTING"],["JPL SSD / HORIZONS","jplStatus","CONNECTING"],["PUBLIC SAFETY","safetyStatus","DELAYED"],["DEVICE LOCATION","locationStatus","OFF"]].map(x=><div><span>{x[0]}</span><b id={x[1]}>{x[2]}</b></div>)}</div>
          <div class="notice">Only public-source records are shown. Real news incidents come from GNews, NewsAPI, and public GDELT reporting; map positions are labeled approximate whenever a named place centroid is used. Aircraft, vessels, satellites, asteroids, webcams, and planetary sites remain empty when their source is unavailable. Windy cameras marked LIVE use the provider live player when available; otherwise the card is explicitly a snapshot or timelapse. Publisher iframe restrictions cannot be bypassed, so blocked pages use the server-side reader and alternate-source viewer.</div>
          </div>
        </aside>
        <div class="center-reticle" aria-hidden="true"><span></span><span></span><span></span><span></span></div><aside id="planetWiki" class="planet-wiki panel" aria-hidden="true"><button id="planetWikiClose" type="button">×</button><small>NASA MINI WIKI</small><h3 id="planetWikiTitle">PLANET</h3><p id="planetWikiSummary"></p><div id="planetWikiFacts" class="planet-wiki-facts"></div><div class="planet-wiki-actions"><button id="planetWikiSource" type="button">OPEN NASA SOURCE</button><button id="planetWikiTrek" type="button">OPEN NASA TREK</button></div></aside>
        <aside class={`panel sidebar right-panel collapsible ${rightCollapsed()?"collapsed":""}`}>
          <button class="edge-toggle right" onClick={toggleRight} aria-label="Toggle intelligence panel">{rightCollapsed()?"‹":"›"}</button>
          <div class="panel-content"><h2>// ACTIVE OBJECT</h2><div id="trackCard" class="track-card"><p>Select any marker to inspect and follow it.</p></div><h2>// CCTV PREVIEW GRID</h2><div id="cctvGrid" class="cctv-grid"></div><h2>// OBJECT ONTOLOGY / PRIORITY</h2><div id="trackList" class="track-list"></div></div>
        </aside>
      </section>
      <footer class={`panel commandbar unified-command mode-${mode()}`}>
        <div class="mode-picker"><button class="mode-button" onClick={()=>setMenuOpen(v=>!v)}>{mode()==="regular"?"⌕":mode()==="ai"?"✦":"▦"}</button>
          <Show when={menuOpen()}><div class="mode-menu"><button onClick={()=>{setMode("regular");setMenuOpen(false)}}><b>⌕ REGULAR</b><small>Fast ontology query</small></button><button onClick={()=>{setMode("ai");setMenuOpen(false)}}><b>✦ GEMINI 3.5 FLASH</b><small>Agentic semantic search</small></button><button onClick={()=>{setMode("exif");setMenuOpen(false)}}><b>▦ EXIFREADER</b><small>Extract image coordinates</small></button></div></Show>
        </div>
        <Show when={mode()!=="exif"} fallback={<div class={`exif-machine ${exifState()}`}>
          <div class="metal left-sheet"></div><div class="metal right-sheet"></div><div class="shredder"><div class="shredder-top"><i></i><i></i><i></i></div><div class="shredder-slot"></div><div class="teeth"></div><div class="shred-bin"><span>EXIF INGEST</span></div></div>
          <input ref={fileInput} type="file" accept="image/*" hidden onChange={e=>{const f=e.currentTarget.files?.[0];if(f)readExif(f)}}/>
          <button class="upload-plate" onClick={()=>fileInput.click()}>{exifState()==="idle"?"INSERT IMAGE":exifState()==="loaded"?"LOCKING MEDIA":exifState()==="shredding"?"SHREDDING / READING":exifState()==="printing"?"PRINTING COORDINATES":"INSERT ANOTHER"}</button>
          <Show when={imageUrl()}><div class="image-feed"><img class="shredded-image" src={imageUrl()} alt="Uploaded image being analyzed"/><div class="paper-strips"></div></div></Show>
          <Show when={exifState()==="printed" || exifState()==="destroying"}><div class={`coord-printer ${exifState()}`}><div class="printer-shell"><div class="printer-lid"></div><div class="printer-controls"><i></i><i></i><i></i></div><div class="printer-mouth"></div><div class="paper-tray"></div></div><article class="coord-slip" onClick={zoomToExif}><button class="paper-x" onClick={e=>{e.stopPropagation();destroySlip()}}>×</button><h3>GEOSPATIAL RECEIPT</h3><p>{coords()?`${coords()!.lat.toFixed(6)}, ${coords()!.lon.toFixed(6)}`:"NO GPS METADATA FOUND"}</p><small>{coords()?"CLICK PAPER TO FLY TO LOCATION":"Try the original camera file; social apps often strip EXIF."}</small><button class="copy-coords" disabled={!coords()} onClick={e=>{e.stopPropagation();if(coords())navigator.clipboard.writeText(`${coords()!.lat}, ${coords()!.lon}`)}}>COPY</button></article></div></Show>
        </div>}>
          <span class="query-prefix">{mode()==="ai"?"AI_QUERY:~$":"OBJECT_QUERY:~$"}</span><input id="searchInput" type="search" value={query()} onInput={e=>setQuery(e.currentTarget.value)} onKeyDown={e=>{if(e.key==="Enter")submit()}} placeholder={mode()==="ai"?"Ask Gemini to analyze, search, compare, or focus map objects…":"Search callsign, MMSI, plate, agency, source, risk>60…"}/><button onClick={submit} disabled={aiBusy()}>{mode()==="ai"?(aiBusy()?"THINKING":"ASK AI"):"SEARCH"}</button><button id="searchHelp">HELP</button><button id="resetSearch" onClick={()=>{setQuery("");setAiAnswer("")}}>RESET</button>
        </Show>
      </footer>
      <Show when={aiAnswer()}><div class="ai-result-toast"><b>GEMINI 3.5 FLASH</b><button onClick={()=>setAiAnswer("")}>×</button><p>{aiAnswer()}</p></div></Show>
    </main>
    <section id="mediaViewer" class="media-viewer" aria-hidden="true"><div class="media-shell panel"><header class="media-header"><div><b id="mediaTitle">EXTERNAL SOURCE PREVIEW</b><small id="mediaSource">Loading public content…</small></div><div class="media-actions"><a id="mediaOpen" href="#" target="_blank" rel="noopener noreferrer">OPEN SOURCE</a><button id="mediaClose" type="button">CLOSE</button></div></header><div id="mediaNotice" class="media-notice">Reader preview is attempted first. Compatible sources can also be embedded, and alternate public coverage can be searched inside the viewer.</div><div id="mediaStage" class="media-stage"></div></div></section>
    <div class="legacy-agent-hooks" aria-hidden="true"><div id="agentStatus"></div><div id="agentMessages"></div><input id="agentInput"/><button id="agentSend"></button></div>
  </>;
}
