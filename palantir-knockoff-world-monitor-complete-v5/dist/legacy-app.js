const C = window.Cesium;

const state = {
  viewer: null,
  sources: {},
  records: new Map(),
  rawByType: {},
  selectedId: null,
  filter: '',
  aisSocket: null,
  aisReconnect: null,
  aisUpdates: 0,
  config: {},
  movementTimer: null,
  userLocation: null,
  geoWatchId: null,
  agentHistory: [],
  osmBuildings: null,
  cameraFlightActive: false,
  uiRefreshPending: false,
  aisRenderPending: false,
  searchCache: new WeakMap(),
  worldMode: 'earth',
  earthBaseLayer: null,
  nasaGibsLayer: null,
  mapTilerLayer: null,
  osmLayer: null,
  weatherLayer: null,
  nightLightsLayer: null,
  photoBuildings: null,
  currentBaseName: 'streets',
  googleMapInstance: null,
  entityById: new Map(),
  iconCache: new Map(),
  aisDirty: new Set(),
  hotspotUpdatePending: false,
  followTargetId: null,
  followRange: 80000,
  followHeading: 0,
  followPitch: -0.55,
};

const COLORS = {
  plane: C.Color.fromCssColorString('#7CFF6B'),
  ship: C.Color.fromCssColorString('#54E8FF'),
  car: C.Color.fromCssColorString('#FFD84A'),
  cctv: C.Color.fromCssColorString('#C29BFF'),
  quake: C.Color.fromCssColorString('#FF4D5E'),
  event: C.Color.fromCssColorString('#FF9F43'),
  satellite: C.Color.fromCssColorString('#FFFFFF'),
  airport: C.Color.fromCssColorString('#78A9FF'),
  port: C.Color.fromCssColorString('#5EE1B8'),
  flock: C.Color.fromCssColorString('#FF77D9'),
  user: C.Color.fromCssColorString('#00FFB7'),
  bodycam: C.Color.fromCssColorString('#FF8A5B'),
  safety: C.Color.fromCssColorString('#FF5C93'),
  asteroid: C.Color.fromCssColorString('#FFB347'),
  spaceweather: C.Color.fromCssColorString('#FF4FD8'),
  mission: C.Color.fromCssColorString('#8BE9FD'),
};
const ICONS = { plane:'✈', ship:'⚓', car:'●', cctv:'▣', quake:'⚠', event:'◆', satellite:'◈', airport:'▲', port:'⬟', flock:'◉', user:'⌖', bodycam:'◫', safety:'✦', asteroid:'☄', spaceweather:'☀', mission:'⌁' };

const PLANET_INFO={
 earth:{title:'Earth',summary:'Our home world is the only place presently known to support life. Its oceans, atmosphere, magnetic field, and active geology shape a dynamic planet.',facts:[['TYPE','Terrestrial planet'],['DAY','23.9 hours'],['YEAR','365.25 days'],['MOONS','1']],source:'https://science.nasa.gov/earth/',trek:'https://trek.nasa.gov/earth/'},
 moon:{title:'Moon',summary:'Earth’s Moon preserves a long record of impacts and volcanism. It is the only world beyond Earth visited by humans.',facts:[['TYPE','Rocky moon'],['DAY','27.3 Earth days'],['ORBIT','27.3 Earth days'],['GRAVITY','0.165 g']],source:'https://science.nasa.gov/moon/',trek:'https://trek.nasa.gov/moon/'},
 mercury:{title:'Mercury',summary:'Mercury is the smallest planet and the closest to the Sun. Its heavily cratered surface experiences extreme temperature swings.',facts:[['TYPE','Terrestrial planet'],['DAY','59 Earth days'],['YEAR','88 Earth days'],['MOONS','0']],source:'https://science.nasa.gov/mercury/',trek:'https://trek.nasa.gov/mercury/'},
 venus:{title:'Venus',summary:'Venus is similar in size to Earth but has a dense carbon-dioxide atmosphere and a runaway greenhouse climate.',facts:[['TYPE','Terrestrial planet'],['DAY','243 Earth days'],['YEAR','225 Earth days'],['MOONS','0']],source:'https://science.nasa.gov/venus/',trek:'https://trek.nasa.gov/venus/'},
 mars:{title:'Mars',summary:'Mars is a cold desert world with ancient river valleys, giant volcanoes, polar ice, and an extensive record of robotic exploration.',facts:[['TYPE','Terrestrial planet'],['DAY','24.6 hours'],['YEAR','687 Earth days'],['MOONS','2']],source:'https://science.nasa.gov/mars/',trek:'https://trek.nasa.gov/mars/'},
 jupiter:{title:'Jupiter',summary:'Jupiter is the largest planet. Its deep atmosphere, powerful magnetic field, Great Red Spot, rings, and many moons form a miniature planetary system.',facts:[['TYPE','Gas giant'],['DAY','9.9 hours'],['YEAR','11.86 Earth years'],['RINGS','Yes']],source:'https://science.nasa.gov/jupiter/',trek:''},
 saturn:{title:'Saturn',summary:'Saturn is a gas giant surrounded by the solar system’s most extensive and visually prominent ring system.',facts:[['TYPE','Gas giant'],['DAY','10.7 hours'],['YEAR','29.4 Earth years'],['RINGS','Extensive']],source:'https://science.nasa.gov/saturn/',trek:''},
 uranus:{title:'Uranus',summary:'Uranus is an ice giant that rotates on its side, likely because of a major collision early in its history.',facts:[['TYPE','Ice giant'],['DAY','17.2 hours'],['YEAR','84 Earth years'],['RINGS','Yes']],source:'https://science.nasa.gov/uranus/',trek:''},
 neptune:{title:'Neptune',summary:'Neptune is the farthest major planet from the Sun and has the fastest known planetary winds in the solar system.',facts:[['TYPE','Ice giant'],['DAY','16.1 hours'],['YEAR','164.8 Earth years'],['RINGS','Yes']],source:'https://science.nasa.gov/neptune/',trek:''},
 pluto:{title:'Pluto',summary:'Pluto is a complex dwarf planet in the Kuiper Belt with mountains, glaciers, a thin atmosphere, and five known moons.',facts:[['TYPE','Dwarf planet'],['DAY','6.4 Earth days'],['YEAR','248 Earth years'],['MOONS','5']],source:'https://science.nasa.gov/dwarf-planets/pluto/',trek:'https://trek.nasa.gov/pluto/'},
 ceres:{title:'Ceres',summary:'Ceres is the largest object in the asteroid belt and the only dwarf planet in the inner solar system.',facts:[['TYPE','Dwarf planet'],['DAY','9 hours'],['YEAR','4.6 Earth years'],['MISSION','Dawn']],source:'https://science.nasa.gov/dwarf-planets/ceres/',trek:'https://trek.nasa.gov/ceres/'},
 vesta:{title:'Vesta',summary:'Vesta is one of the largest bodies in the asteroid belt and was mapped in detail by NASA’s Dawn mission.',facts:[['TYPE','Large asteroid'],['DAY','5.3 hours'],['YEAR','3.6 Earth years'],['MISSION','Dawn']],source:'https://science.nasa.gov/solar-system/asteroids/4-vesta/',trek:'https://trek.nasa.gov/vesta/'},
 titan:{title:'Titan',summary:'Titan is Saturn’s largest moon, with a thick atmosphere and lakes and seas of liquid hydrocarbons.',facts:[['TYPE','Icy moon'],['PARENT','Saturn'],['ATMOSPHERE','Dense nitrogen'],['LANDER','Huygens']],source:'https://science.nasa.gov/saturn/moons/titan/',trek:'https://trek.nasa.gov/titan/'},
 europa:{title:'Europa',summary:'Europa is an icy moon of Jupiter that likely holds a global saltwater ocean beneath its crust.',facts:[['TYPE','Icy moon'],['PARENT','Jupiter'],['OCEAN','Likely global'],['MISSION','Europa Clipper']],source:'https://science.nasa.gov/jupiter/moons/europa/',trek:'https://trek.nasa.gov/europa/'},
 ganymede:{title:'Ganymede',summary:'Ganymede is the largest moon in the solar system and the only moon known to generate its own magnetic field.',facts:[['TYPE','Icy moon'],['PARENT','Jupiter'],['SIZE','Largest moon'],['FIELD','Intrinsic magnetic']],source:'https://science.nasa.gov/jupiter/moons/ganymede/',trek:'https://trek.nasa.gov/ganymede/'},
 callisto:{title:'Callisto',summary:'Callisto is a heavily cratered moon of Jupiter whose ancient surface records billions of years of impacts.',facts:[['TYPE','Icy moon'],['PARENT','Jupiter'],['SURFACE','Ancient/cratered'],['OCEAN','Possible']],source:'https://science.nasa.gov/jupiter/moons/callisto/',trek:'https://trek.nasa.gov/callisto/'},
 io:{title:'Io',summary:'Io is the most volcanically active world known, driven by intense tidal heating from Jupiter and neighboring moons.',facts:[['TYPE','Rocky moon'],['PARENT','Jupiter'],['ACTIVITY','Extreme volcanism'],['ATMOSPHERE','Very thin']],source:'https://science.nasa.gov/jupiter/moons/io/',trek:'https://trek.nasa.gov/io/'},
 phobos:{title:'Phobos',summary:'Phobos is the larger and innermost of Mars’ two small, irregularly shaped moons.',facts:[['TYPE','Small moon'],['PARENT','Mars'],['ORBIT','7.7 hours'],['FEATURE','Stickney crater']],source:'https://science.nasa.gov/mars/moons/phobos/',trek:'https://trek.nasa.gov/phobos/'},
 bennu:{title:'Bennu',summary:'Bennu is a carbon-rich near-Earth asteroid sampled by NASA’s OSIRIS-REx mission.',facts:[['TYPE','Near-Earth asteroid'],['MISSION','OSIRIS-REx'],['SAMPLE','Returned 2023'],['SHAPE','Rubble pile']],source:'https://science.nasa.gov/solar-system/asteroids/101955-bennu/',trek:'https://trek.nasa.gov/bennu/'},
 ryugu:{title:'Ryugu',summary:'Ryugu is a carbon-rich near-Earth asteroid explored and sampled by JAXA’s Hayabusa2 mission.',facts:[['TYPE','Near-Earth asteroid'],['MISSION','Hayabusa2'],['SAMPLE','Returned 2020'],['SHAPE','Rubble pile']],source:'https://science.nasa.gov/solar-system/asteroids/162173-ryugu/',trek:'https://trek.nasa.gov/ryugu/'}
};
const WORLD_MODES=['Earth','Orbit','Moon','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto','Mercury','Venus','Ceres','Vesta','Titan','Europa','Ganymede','Callisto','Io','Phobos','Bennu','Ryugu'];


function rng(seed){ let t=seed>>>0; return ()=>{t+=0x6D2B79F5;let x=t;x=Math.imul(x^x>>>15,x|1);x^=x+Math.imul(x^x>>>7,x|61);return((x^x>>>14)>>>0)/4294967296;}; }
const random=rng(87421);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrapLon=v=>((v+180)%360+360)%360-180;

function makeCars(){ return []; }
const cameras=[];
const airports=[['JFK',40.6413,-73.7781],['LHR',51.47,-.4543],['NRT',35.772,140.3929],['CDG',49.0097,2.5479],['LAX',33.9416,-118.4085],['SAL',13.4409,-89.0557],['SIN',1.3644,103.9915],['DXB',25.2532,55.3657]].map(x=>({id:`APT-${x[0]}`,type:'airport',label:`${x[0]} AIRPORT`,lat:x[1],lon:x[2],source:'Reference infrastructure'}));
const ports=[['ROTTERDAM',51.95,4.14],['SINGAPORE',1.26,103.84],['LOS ANGELES',33.74,-118.27],['BALBOA',8.95,-79.57],['SHANGHAI',31.23,121.49],['DUBAI',25.27,55.28]].map((x,i)=>({id:`PORT-${i+1}`,type:'port',label:`PORT OF ${x[0]}`,lat:x[1],lon:x[2],source:'Reference infrastructure'}));
const satellites=[];
const planetaryMissions=[
{id:'MOON-LUNA2',type:'mission',label:'LUNA 2 IMPACT SITE',lat:29.1,lon:0,body:'Moon',mission:'Luna 2',status:'First human-made object to reach the Moon',source:'NASA / public mission record',url:'https://science.nasa.gov/moon/exploration/moon-missions/'},
{id:'MOON-LUNA9',type:'mission',label:'LUNA 9 LANDING SITE',lat:7.08,lon:-64.37,body:'Moon',mission:'Luna 9',status:'First successful soft landing',source:'NASA / public mission record',url:'https://science.nasa.gov/moon/exploration/moon-missions/'},
{id:'MOON-SURVEYOR1',type:'mission',label:'SURVEYOR 1 LANDING SITE',lat:-2.47,lon:-43.34,body:'Moon',mission:'Surveyor 1',status:'Successful soft landing',source:'NASA mission record',url:'https://science.nasa.gov/mission/surveyor-1/'},
{id:'MOON-APOLLO11',type:'mission',label:'APOLLO 11 LANDING SITE',lat:0.6741,lon:23.4729,body:'Moon',mission:'Apollo 11',status:'Crewed landing',source:'NASA mission record',url:'https://moon.nasa.gov/resources/13/apollo-11-landing-site/'},
{id:'MOON-APOLLO12',type:'mission',label:'APOLLO 12 LANDING SITE',lat:-3.0128,lon:-23.4216,body:'Moon',mission:'Apollo 12',status:'Crewed landing',source:'NASA mission record',url:'https://science.nasa.gov/mission/apollo-12/'},
{id:'MOON-APOLLO14',type:'mission',label:'APOLLO 14 LANDING SITE',lat:-3.6453,lon:-17.4714,body:'Moon',mission:'Apollo 14',status:'Crewed landing',source:'NASA mission record',url:'https://science.nasa.gov/mission/apollo-14/'},
{id:'MOON-APOLLO15',type:'mission',label:'APOLLO 15 LANDING SITE',lat:26.1322,lon:3.6339,body:'Moon',mission:'Apollo 15',status:'Crewed landing',source:'NASA mission record',url:'https://science.nasa.gov/mission/apollo-15/'},
{id:'MOON-APOLLO16',type:'mission',label:'APOLLO 16 LANDING SITE',lat:-8.973,lon:15.501,body:'Moon',mission:'Apollo 16',status:'Crewed landing',source:'NASA mission record',url:'https://science.nasa.gov/mission/apollo-16/'},
{id:'MOON-APOLLO17',type:'mission',label:'APOLLO 17 LANDING SITE',lat:20.1908,lon:30.7717,body:'Moon',mission:'Apollo 17',status:'Crewed landing',source:'NASA mission record',url:'https://science.nasa.gov/mission/apollo-17/'},
{id:'MOON-CHANG3',type:'mission',label:'CHANG’E 3 / YUTU',lat:44.1214,lon:-19.5116,body:'Moon',mission:'Chang’e 3',status:'Lander and rover',source:'NASA Solar System Treks / public mission record',url:'https://trek.nasa.gov/moon/'},
{id:'MOON-CHANG4',type:'mission',label:'CHANG’E 4 / YUTU-2',lat:-45.457,lon:177.588,body:'Moon',mission:'Chang’e 4',status:'Far-side lander and rover',source:'NASA Solar System Treks / public mission record',url:'https://trek.nasa.gov/moon/'},
{id:'MOON-CHANDRAYAAN3',type:'mission',label:'CHANDRAYAAN-3 / SHIV SHAKTI',lat:-69.373,lon:32.319,body:'Moon',mission:'Chandrayaan-3',status:'Lander and rover',source:'NASA Solar System Treks / public mission record',url:'https://trek.nasa.gov/moon/'},
{id:'MOON-SLIM',type:'mission',label:'SLIM LANDING SITE',lat:-13.315,lon:25.251,body:'Moon',mission:'SLIM',status:'Precision lunar landing',source:'NASA Solar System Treks / public mission record',url:'https://trek.nasa.gov/moon/'},
{id:'MARS-VIKING1',type:'mission',label:'VIKING 1 LANDER',lat:22.697,lon:-48.222,body:'Mars',mission:'Viking 1',status:'Historic lander',source:'NASA mission record',url:'https://science.nasa.gov/mission/viking-1/'},
{id:'MARS-VIKING2',type:'mission',label:'VIKING 2 LANDER',lat:47.968,lon:134.281,body:'Mars',mission:'Viking 2',status:'Historic lander',source:'NASA mission record',url:'https://science.nasa.gov/mission/viking-2/'},
{id:'MARS-PATHFINDER',type:'mission',label:'MARS PATHFINDER / SOJOURNER',lat:19.13,lon:-33.22,body:'Mars',mission:'Mars Pathfinder',status:'Lander and rover',source:'NASA mission record',url:'https://science.nasa.gov/mission/mars-pathfinder/'},
{id:'MARS-SPIRIT',type:'mission',label:'SPIRIT / GUSEV CRATER',lat:-14.5684,lon:175.4726,body:'Mars',mission:'Spirit',status:'Rover landing site',source:'NASA mission record',url:'https://science.nasa.gov/mission/mer-spirit/'},
{id:'MARS-OPPORTUNITY',type:'mission',label:'OPPORTUNITY / MERIDIANI PLANUM',lat:-1.9462,lon:-5.5266,body:'Mars',mission:'Opportunity',status:'Rover landing site',source:'NASA mission record',url:'https://science.nasa.gov/mission/mer-opportunity/'},
{id:'MARS-PHOENIX',type:'mission',label:'PHOENIX LANDER',lat:68.22,lon:-125.75,body:'Mars',mission:'Phoenix',status:'Polar lander',source:'NASA mission record',url:'https://science.nasa.gov/mission/phoenix/'},
{id:'MARS-CURIOSITY',type:'mission',label:'CURIOSITY / GALE CRATER',lat:-4.5895,lon:137.4417,body:'Mars',mission:'MSL Curiosity',status:'Active rover',source:'NASA mission record',url:'https://science.nasa.gov/mission/msl-curiosity/'},
{id:'MARS-INSIGHT',type:'mission',label:'INSIGHT / ELYSIUM PLANITIA',lat:4.5024,lon:135.6234,body:'Mars',mission:'InSight',status:'Completed lander mission',source:'NASA mission record',url:'https://science.nasa.gov/mission/insight/'},
{id:'MARS-PERSEVERANCE',type:'mission',label:'PERSEVERANCE / JEZERO CRATER',lat:18.4447,lon:77.4508,body:'Mars',mission:'Mars 2020',status:'Active rover',source:'NASA mission record',url:'https://science.nasa.gov/mission/mars-2020-perseverance/'},
{id:'VENUS-VENERA7',type:'mission',label:'VENERA 7 LANDING SITE',lat:-5,lon:-9,body:'Venus',mission:'Venera 7',status:'First successful Venus landing',source:'NASA Solar System exploration record',url:'https://science.nasa.gov/venus/'},
{id:'VENUS-VENERA9',type:'mission',label:'VENERA 9 LANDING SITE',lat:31.01,lon:-68.36,body:'Venus',mission:'Venera 9',status:'First surface images from Venus',source:'NASA Solar System exploration record',url:'https://science.nasa.gov/venus/'},
{id:'VENUS-VENERA13',type:'mission',label:'VENERA 13 LANDING SITE',lat:-7.5,lon:-57,body:'Venus',mission:'Venera 13',status:'Surface lander',source:'NASA Solar System exploration record',url:'https://science.nasa.gov/venus/'},
{id:'TITAN-HUYGENS',type:'mission',label:'HUYGENS LANDING SITE',lat:-10.3,lon:-167.7,body:'Titan',mission:'Cassini-Huygens',status:'Successful Titan landing',source:'NASA mission record',url:'https://science.nasa.gov/mission/cassini/'},
{id:'MERCURY-MESSENGER',type:'mission',label:'MESSENGER IMPACT SITE',lat:54.44,lon:-149.9,body:'Mercury',mission:'MESSENGER',status:'End-of-mission impact site',source:'NASA mission record',url:'https://science.nasa.gov/mission/messenger/'},
{id:'VESTA-DAWN',type:'mission',label:'DAWN VESTA GLOBAL SURVEY',lat:-20,lon:150,body:'Vesta',mission:'Dawn',status:'Orbital survey reference',source:'NASA Dawn mission record',url:'https://science.nasa.gov/mission/dawn/'},
{id:'CERES-DAWN',type:'mission',label:'DAWN CERES GLOBAL SURVEY',lat:19.82,lon:239.3-360,body:'Ceres',mission:'Dawn',status:'Orbital survey / Occator region',source:'NASA Dawn mission record',url:'https://science.nasa.gov/mission/dawn/'},
{id:'BENNU-NIGHTINGALE',type:'mission',label:'OSIRIS-REx NIGHTINGALE TAG SITE',lat:56,lon:42,body:'Bennu',mission:'OSIRIS-REx',status:'Sample collection site',source:'NASA mission record',url:'https://science.nasa.gov/mission/osiris-rex/'},
{id:'RYUGU-TD2',type:'mission',label:'HAYABUSA2 SECOND TOUCHDOWN SITE',lat:5.1,lon:-42.6,body:'Ryugu',mission:'Hayabusa2',status:'Sample collection site',source:'NASA Trek / public mission record',url:'https://trek.nasa.gov/ryugu/'},
{id:'PHOBOS-PHOBOS2',type:'mission',label:'PHOBOS 2 FINAL CONTACT REGION',lat:0,lon:0,body:'Phobos',mission:'Phobos 2',status:'Orbital mission reference; no landing',source:'NASA Solar System Treks',url:'https://trek.nasa.gov/phobos/'},
{id:'EUROPA-GALILEO',type:'mission',label:'GALILEO EUROPA FLYBY REFERENCE',lat:0,lon:0,body:'Europa',mission:'Galileo',status:'Flyby data reference; no landing',source:'NASA Solar System Treks',url:'https://trek.nasa.gov/europa/'},
{id:'GANYMEDE-GALILEO',type:'mission',label:'GALILEO GANYMEDE FLYBY REFERENCE',lat:0,lon:0,body:'Ganymede',mission:'Galileo',status:'Flyby data reference; no landing',source:'NASA Solar System Treks',url:'https://trek.nasa.gov/ganymede/'},
{id:'CALLISTO-GALILEO',type:'mission',label:'GALILEO CALLISTO FLYBY REFERENCE',lat:0,lon:0,body:'Callisto',mission:'Galileo',status:'Flyby data reference; no landing',source:'NASA Solar System Treks',url:'https://trek.nasa.gov/callisto/'},
{id:'IO-GALILEO',type:'mission',label:'GALILEO IO FLYBY REFERENCE',lat:0,lon:0,body:'Io',mission:'Galileo',status:'Flyby data reference; no landing',source:'NASA Solar System Treks',url:'https://trek.nasa.gov/io/'}
];
const flockCameras=[];
const bodycamReleases=[
  {id:'BWC-CBP-01',type:'bodycam',label:'CBP BODY-WORN CAMERA RELEASES',lat:32.7157,lon:-117.1611,agency:'U.S. Customs and Border Protection',released:'PUBLIC RELEASE INDEX',status:'ARCHIVAL / NOT LIVE',source:'Official public release portal',url:'https://www.cbp.gov/newsroom/accountability-and-transparency/body-worn-camera-video-releases',risk:35},
  {id:'BWC-STL-02',type:'bodycam',label:'ST. LOUIS BODYCAM RELEASE',lat:38.6270,lon:-90.1994,agency:'St. Louis-area public reporting',released:'APR 2026',status:'RELEASED FOOTAGE / NOT LIVE',source:'Public reporting index',url:'https://news.google.com/search?q=St.%20Louis%20bodycam%20video%20released',risk:68},
  {id:'BWC-DC-03',type:'bodycam',label:'WASHINGTON DC PUBLIC BWC RELEASES',lat:38.9072,lon:-77.0369,agency:'District / federal public-release reporting',released:'PUBLIC RECORDS',status:'ARCHIVAL / NOT LIVE',source:'Public news and agency releases',url:'https://news.google.com/search?q=Washington%20DC%20bodycam%20footage%20released',risk:52},
  {id:'BWC-LA-04',type:'bodycam',label:'LOS ANGELES CRITICAL INCIDENT VIDEO',lat:34.0522,lon:-118.2437,agency:'Los Angeles-area agencies',released:'PUBLIC CRITICAL INCIDENT VIDEO',status:'RELEASED / NOT LIVE',source:'Public agency and news releases',url:'https://news.google.com/search?q=Los%20Angeles%20police%20bodycam%20footage%20released',risk:48},
  {id:'BWC-PHX-05',type:'bodycam',label:'PHOENIX CRITICAL INCIDENT BRIEFING',lat:33.4484,lon:-112.0740,agency:'Phoenix-area agencies',released:'PUBLIC RELEASE',status:'ARCHIVAL / NOT LIVE',source:'Public agency and news releases',url:'https://news.google.com/search?q=Phoenix%20police%20bodycam%20released',risk:45}
];

function makePublicSafetyActivity(){ return []; }
const publicSafetyActivity=[];
const cars=makeCars();

function status(id,text,error=false){const el=document.getElementById(id);if(!el)return;el.textContent=text;el.classList.toggle('error',error);}

// Keep incident hotspot rings useful at every zoom level. The radius is expressed
// in meters, so a fixed value becomes enormous when the camera approaches the
// ground. This callback scales each ring with camera height, while preserving a
// small readable footprint around its node.
function hotspotRadius(record){
  const magnitude=Math.max(1,Number(record.mag||record.risk/20||2));
  const maximum=Math.max(30000,magnitude*42000);
  const height=Math.max(1,state.viewer?.camera?.positionCartographic?.height||12000000);
  const minimum=record.type==='quake'?450:300;
  const magnitudeScale=clamp(.75+magnitude*.12,.9,1.65);
  return clamp(height*.018*magnitudeScale,minimum,maximum);
}
function updateHotspotRadii(){
  if(state.hotspotUpdatePending)return;
  state.hotspotUpdatePending=true;
  requestAnimationFrame(()=>{
    state.hotspotUpdatePending=false;
    for(const type of ['quake','event','safety']){
      const ds=sourceFor(type); if(!ds)continue;
      for(const r of state.rawByType[type]||[]){
        const e=ds.entities.getById(r.id); if(!e?.ellipse)continue;
        const radius=hotspotRadius(r);
        e.ellipse.semiMajorAxis=radius;e.ellipse.semiMinorAxis=radius;
      }
    }
    state.viewer?.scene.requestRender();
  });
}
function configureClustering(ds,name){
  if(!['plane','ship','car','quake','event','flock','safety','asteroid','spaceweather'].includes(name))return;
  ds.clustering.enabled=true;
  ds.clustering.pixelRange=name==='car'||name==='flock'?38:30;
  ds.clustering.minimumClusterSize=4;
  ds.clustering.clusterEvent.addEventListener((entities,cluster)=>{
    cluster.label.show=true;cluster.billboard.show=false;cluster.point.show=true;
    cluster.label.text=String(entities.length);cluster.label.font='12px monospace';
    cluster.label.fillColor=COLORS[name]||C.Color.WHITE;cluster.label.showBackground=true;
    cluster.label.backgroundColor=new C.Color(0,0,0,.82);cluster.label.pixelOffset=new C.Cartesian2(0,-18);
    cluster.point.pixelSize=Math.min(30,12+Math.log2(entities.length)*3);
    cluster.point.color=(COLORS[name]||C.Color.WHITE).withAlpha(.9);cluster.point.outlineColor=C.Color.BLACK;cluster.point.outlineWidth=2;
  });
}
function makeSource(name){const ds=new C.CustomDataSource(name);state.viewer.dataSources.add(ds);state.sources[name]=ds;configureClustering(ds,name);return ds;}

function sourceFor(type){return state.sources[type];}
function searchableText(r){const cached=state.searchCache.get(r);if(cached)return cached;const text=Object.entries(r).filter(([,v])=>['string','number','boolean'].includes(typeof v)).map(([k,v])=>`${k}:${v} ${v}`).join(' ').toLowerCase();state.searchCache.set(r,text);return text;}
function shouldShow(r){
  const q=(state.filter||'').trim().toLowerCase(); if(!q)return true;
  const terms=q.match(/(?:[^\s"]+|"[^"]*")+/g)||[]; const text=searchableText(r);
  return terms.every(raw=>{const term=raw.replace(/^"|"$/g,'');
    let m=term.match(/^(risk|speed|alt|mag)(>=|<=|>|<|=)(-?\d+(?:\.\d+)?)$/); if(m){const v=Number(r[m[1]]);const n=Number(m[3]);if(!Number.isFinite(v))return false;return m[2]==='>'?v>n:m[2]==='<'?v<n:m[2]==='>='?v>=n:m[2]==='<='?v<=n:v===n;}
    m=term.match(/^(type|source|agency|status|country|flag|plate|mmsi|icao24|category):(.+)$/); if(m)return String(r[m[1]]||'').toLowerCase().includes(m[2]);
    if(term.startsWith('-'))return !text.includes(term.slice(1)); return text.includes(term);
  });
}
function svgIcon(type,color){const key=`${type}|${color}`;if(state.iconCache.has(key))return state.iconCache.get(key);const ch={plane:'✈',ship:'◆',car:'●',cctv:'▣',satellite:'◈',airport:'▲',port:'⬟',flock:'◉',user:'⌖',bodycam:'◫',safety:'✦'}[type]||'●';const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="44" height="44"><circle cx="22" cy="22" r="18" fill="rgba(0,0,0,.72)" stroke="${color}" stroke-width="2"/><text x="22" y="29" text-anchor="middle" font-size="22" fill="${color}" font-family="Arial">${ch}</text></svg>`;const uri=`data:image/svg+xml,${encodeURIComponent(svg)}`;state.iconCache.set(key,uri);return uri;}
function upsertEntity(r){
  if(!Number.isFinite(r.lat)||!Number.isFinite(r.lon))return;
  const ds=sourceFor(r.type);if(!ds)return;
  const color=COLORS[r.type]||C.Color.WHITE,colorCss=color.toCssColorString();
  const groundTypes=new Set(['car','cctv','flock','user','bodycam','safety','airport','port','quake','event']);
  const isGround=groundTypes.has(r.type);
  const altitude=isGround?Math.max(Number(r.alt)||0,70):Math.max(Number(r.alt)||0,r.type==='ship'?35:120);
  const heightReference=isGround?C.HeightReference.RELATIVE_TO_GROUND:C.HeightReference.NONE;
  const isPulse=r.type==='quake'||r.type==='event'||r.type==='safety';
  let entity=ds.entities.getById(r.id);
  if(!entity){
    entity=ds.entities.add({id:r.id,position:C.Cartesian3.fromDegrees(r.lon,r.lat,altitude),
      billboard:!isPulse?{image:svgIcon(r.type,colorCss),width:r.type==='plane'?34:30,height:r.type==='plane'?34:30,verticalOrigin:C.VerticalOrigin.BOTTOM,heightReference,disableDepthTestDistance:25000,distanceDisplayCondition:new C.DistanceDisplayCondition(0,22000000),scaleByDistance:new C.NearFarScalar(2e5,1.2,1.8e7,.55)}:undefined,
      point:isPulse?{pixelSize:r.type==='quake'?Math.min(20,7+(r.mag||0)*1.5):10,color,outlineColor:C.Color.BLACK,outlineWidth:2,heightReference,disableDepthTestDistance:25000}:undefined,
      label:{text:`${ICONS[r.type]||'•'} ${r.label||r.id}`,font:'11px monospace',fillColor:color,showBackground:true,backgroundColor:new C.Color(0,0,0,.82),pixelOffset:new C.Cartesian2(18,-14),distanceDisplayCondition:new C.DistanceDisplayCondition(0,5500000),heightReference,disableDepthTestDistance:25000,scaleByDistance:new C.NearFarScalar(2e5,1,5.5e6,.65)},
      ellipse:isPulse?{semiMajorAxis:hotspotRadius(r),semiMinorAxis:hotspotRadius(r),height:35,heightReference:C.HeightReference.RELATIVE_TO_GROUND,material:color.withAlpha(.12),outline:true,outlineColor:color.withAlpha(.82),classificationType:C.ClassificationType.BOTH}:undefined
    });entity.trackId=r.id;state.entityById.set(r.id,entity);
  }else{
    entity.position=C.Cartesian3.fromDegrees(r.lon,r.lat,altitude);
    if(entity.label)entity.label.text=`${ICONS[r.type]||'•'} ${r.label||r.id}`;
    if(entity.point&&r.type==='quake')entity.point.pixelSize=Math.min(20,7+(r.mag||0)*1.5);
  }
  entity.show=shouldShow(r);
  state.records.set(r.id,r);state.searchCache.delete(r);
}
function scheduleUiRefresh(){if(state.uiRefreshPending)return;state.uiRefreshPending=true;requestAnimationFrame(()=>{state.uiRefreshPending=false;updateCounts();refreshList();});}
function setType(type,rows){
  const old=state.rawByType[type]||[];const nextIds=new Set(rows.map(r=>r.id));const ds=sourceFor(type);
  if(ds){ds.entities.suspendEvents();try{for(const r of old){if(!nextIds.has(r.id)){ds.entities.removeById(r.id);state.records.delete(r.id);state.entityById.delete(r.id);}}for(const r of rows)upsertEntity(r);}finally{ds.entities.resumeEvents();}}
  state.rawByType[type]=rows;scheduleUiRefresh();state.viewer?.scene.requestRender();
}
function renderType(type){const ds=sourceFor(type);if(!ds)return;ds.entities.suspendEvents();try{for(const r of state.rawByType[type]||[]){const e=ds.entities.getById(r.id);if(e)e.show=shouldShow(r);else upsertEntity(r);}}finally{ds.entities.resumeEvents();}scheduleUiRefresh();state.viewer?.scene.requestRender();}
function updateCounts(){const count=t=>(state.rawByType[t]||[]).filter(shouldShow).length;const ids={plane:'planeCount',ship:'shipCount',car:'carCount',cctv:'cctvCount',flock:'flockCount',quake:'quakeCount',event:'eventCount',satellite:'satelliteCount',bodycam:'bodycamCount',safety:'safetyCount',asteroid:'asteroidCount',spaceweather:'spaceWeatherCount',mission:'missionCount'};Object.entries(ids).forEach(([t,id])=>{const el=document.getElementById(id);if(el)el.textContent=`${count(t)} ${t==='plane'?'tracks':t==='ship'?'vessels':t==='car'?'units':t==='cctv'?'cameras':t==='flock'?'nodes':t==='satellite'?'objects':t==='bodycam'?'releases':'events'}`;});document.getElementById('totalObjects').textContent=Object.values(state.rawByType).reduce((n,a)=>n+a.filter(shouldShow).length,0).toLocaleString();}
function escapeHtml(s){return String(s).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));}
function normalizePreviewUrl(url){
  try{
    const u=new URL(url,location.href);
    if(u.hostname.includes('youtube.com')){
      const id=u.searchParams.get('v')||u.pathname.split('/').filter(Boolean).pop();
      return id?{kind:'iframe',url:`https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0`,provider:'YouTube video'}:null;
    }
    if(u.hostname==='youtu.be'){const id=u.pathname.slice(1);return id?{kind:'iframe',url:`https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?rel=0`,provider:'YouTube video'}:null;}
    if(/\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(u.pathname))return{kind:'image',url:u.href,provider:'Image preview'};
    if(/\.m3u8(\?|$)/i.test(u.pathname))return{kind:'hls',url:u.href,provider:'Live HLS stream'};
    if(/\.(mp4|webm|ogg)(\?|$)/i.test(u.pathname))return{kind:'video',url:u.href,provider:'Video preview'};
    return{kind:'iframe',url:u.href,provider:u.hostname.replace(/^www\./,'')};
  }catch{return null;}
}
function closeMediaViewer(){const v=document.getElementById('mediaViewer');v.classList.remove('open');v.setAttribute('aria-hidden','true');document.getElementById('mediaStage').innerHTML='';state.googleMapInstance=null;const b=document.getElementById('googleAerialBtn');b?.classList.remove('active');if(b&&b.textContent.includes('LOADING'))b.textContent='GOOGLE AERIAL';}
function renderEmbed(stage,info,title){
  if(info.kind==='image')stage.innerHTML=`<img src="${escapeHtml(info.url)}" alt="${escapeHtml(title)}" referrerpolicy="no-referrer">`;
  else if(info.kind==='video')stage.innerHTML=`<video src="${escapeHtml(info.url)}" controls autoplay muted playsinline></video>`;
  else if(info.kind==='hls'){stage.innerHTML=`<video id="hlsMedia" controls autoplay muted playsinline></video>`;const video=stage.querySelector('#hlsMedia');if(window.Hls?.isSupported()){const h=new window.Hls({lowLatencyMode:true,enableWorker:true});h.loadSource(info.url);h.attachMedia(video);}else if(video.canPlayType('application/vnd.apple.mpegurl'))video.src=info.url;}
  else stage.innerHTML=`<iframe src="${escapeHtml(info.url)}" title="${escapeHtml(title)}" loading="eager" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen; geolocation"></iframe>`;
}
async function loadReaderPreview(url,title,stage){
  stage.innerHTML='<div class="media-fallback"><b>BUILDING SAFE READER PREVIEW…</b><span>Fetching public metadata and a short excerpt through the server.</span></div>';
  try{
    const r=await fetch(`/api/preview?url=${encodeURIComponent(url)}`);const d=await r.json();if(!r.ok)throw new Error(d.error||'Preview unavailable');
    const resolvedTitle=d.title||title,desc=d.description||'',text=d.text||'';
    const image=d.image?`<img class="reader-image" src="${escapeHtml(d.image)}" alt="${escapeHtml(resolvedTitle)}" referrerpolicy="no-referrer">`:'';
    stage.innerHTML=`<article class="reader-preview">${image}<div class="reader-copy"><span class="embed-badge">SERVER-SIDE PUBLIC PREVIEW</span><h2>${escapeHtml(resolvedTitle)}</h2>${desc?`<p class="reader-description">${escapeHtml(desc)}</p>`:''}${text?`<div class="reader-text">${escapeHtml(text)}</div>`:'<div class="reader-text">This publisher did not expose readable article text, but its title and public metadata were retrieved.</div>'}<div class="reader-tools"><button id="tryEmbedNow">TRY EMBED</button><button id="findAlternatesNow">FIND OTHER SOURCES</button></div><div id="alternateSources" class="alternate-sources"></div></div></article>`;
    document.getElementById('tryEmbedNow').onclick=()=>renderEmbed(stage,normalizePreviewUrl(url),resolvedTitle);
    document.getElementById('findAlternatesNow').onclick=()=>loadAlternateSources(resolvedTitle,document.getElementById('alternateSources'));
  }catch(err){stage.innerHTML=`<div class="media-fallback"><b>READER PREVIEW UNAVAILABLE</b><span>${escapeHtml(err.message||'The source could not be read.')}</span><div class="reader-tools"><button id="tryEmbedFallback">TRY EMBED</button><a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">OPEN SOURCE</a></div></div>`;document.getElementById('tryEmbedFallback').onclick=()=>renderEmbed(stage,normalizePreviewUrl(url),title);}
}
async function loadAlternateSources(query,container){
  container.innerHTML='<div class="alt-loading">Searching public coverage…</div>';
  try{const r=await fetch(`/api/news?q=${encodeURIComponent(query)}`);const d=await r.json();const rows=(d.items||[]).slice(0,8);container.innerHTML=rows.length?rows.map(x=>`<button class="alt-source" data-url="${escapeHtml(x.url)}" data-title="${escapeHtml(x.title)}"><b>${escapeHtml(x.title)}</b><span>${escapeHtml(x.source||'Public source')}</span></button>`).join(''):'<div class="alt-loading">No alternate public source was returned. Use OPEN SOURCE or web search.</div>';container.querySelectorAll('.alt-source').forEach(b=>b.onclick=()=>openMediaViewer(b.dataset.url,b.dataset.title,{source:'Alternate public coverage'}));}catch{container.innerHTML='<div class="alt-loading">Alternate-source search is temporarily unavailable.</div>';}
}
async function openMediaViewer(url,title='Public source',opts={}){
  const info=normalizePreviewUrl(url);if(!info)return;
  const viewer=document.getElementById('mediaViewer'),stage=document.getElementById('mediaStage');
  document.getElementById('mediaTitle').textContent=title;document.getElementById('mediaSource').textContent=opts.source||info.provider||'Public source';
  const open=document.getElementById('mediaOpen');open.href=url;
  document.getElementById('mediaNotice').innerHTML='IFRAME is attempted first. If the publisher blocks framing, use <b>READER VIEW</b>, <b>OTHER SOURCES</b>, or <b>OPEN SOURCE</b>.';
  viewer.classList.add('open');viewer.setAttribute('aria-hidden','false');
  if(opts.image){stage.innerHTML=`<img src="${escapeHtml(opts.image)}" alt="${escapeHtml(title)}" referrerpolicy="no-referrer">`;return;}
  if(info.kind==='image'||info.kind==='video'||info.provider==='YouTube video'){renderEmbed(stage,info,title);return;}
  stage.innerHTML=`<div class="embed-toolbar"><button id="readerModeNow">READER VIEW</button><button id="alternateModeNow">OTHER SOURCES</button></div><div id="embedFrameHost" class="embed-frame-host"></div>`;
  const host=document.getElementById('embedFrameHost');renderEmbed(host,info,title);
  document.getElementById('readerModeNow').onclick=()=>loadReaderPreview(url,title,stage);
  document.getElementById('alternateModeNow').onclick=()=>{stage.innerHTML='<div id="alternateSources" class="alternate-sources"></div>';loadAlternateSources(title,document.getElementById('alternateSources'));};
}
function sourceActionHtml(name,url){return `<div class="source-action-wrap"><a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(name)}</a><button type="button" class="inline-preview" data-preview-url="${escapeHtml(url)}" data-preview-title="${escapeHtml(name)}">VIEW</button></div>`;}
function bindPreviewButtons(root=document){root.querySelectorAll('[data-preview-url]').forEach(btn=>btn.onclick=e=>{e.preventDefault();e.stopPropagation();openMediaViewer(btn.dataset.previewUrl,btn.dataset.previewTitle||'Public source',{source:btn.dataset.previewSource||'',image:btn.dataset.previewImage||''});});}
function setupMediaViewer(){document.getElementById('mediaClose').onclick=closeMediaViewer;document.getElementById('mediaViewer').addEventListener('click',e=>{if(e.target.id==='mediaViewer')closeMediaViewer();});document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMediaViewer();});}

function publicLookupLinks(r){const q=encodeURIComponent(r.label||r.id);const links=[];if(r.type==='plane'){const hex=encodeURIComponent(r.icao24||String(r.id).replace('AIR-',''));links.push(['OpenSky aircraft profile',`https://opensky-network.org/aircraft-profile?icao24=${hex}`],['Flight search',`https://www.flightradar24.com/data/flights/${encodeURIComponent((r.label||'').toLowerCase())}`]);}else if(r.type==='ship'){links.push(['VesselFinder search',`https://www.vesselfinder.com/vessels?name=${encodeURIComponent(r.mmsi||r.label||'')}`],['MarineTraffic search',`https://www.marinetraffic.com/en/ais/index/search/all/keyword:${encodeURIComponent(r.mmsi||r.label||'')}`]);}else if(r.type==='quake'){links.push(['USGS event search',`https://earthquake.usgs.gov/earthquakes/map/?extent=${r.lat-2},${r.lon-2}&extent=${r.lat+2},${r.lon+2}`]);}else if(r.type==='event'){links.push(['NASA EONET',`https://eonet.gsfc.nasa.gov/`]);}else if(r.type==='airport'){links.push(['OpenStreetMap',`https://www.openstreetmap.org/?mlat=${r.lat}&mlon=${r.lon}#map=14/${r.lat}/${r.lon}`]);}else if(r.type==='port'){links.push(['OpenStreetMap',`https://www.openstreetmap.org/?mlat=${r.lat}&mlon=${r.lon}#map=13/${r.lat}/${r.lon}`]);}else if(r.type==='bodycam'||r.type==='safety'){if(r.url)links.push(['Open published report',r.url]);links.push(['Search corroborating coverage',`https://news.google.com/search?q=${encodeURIComponent(r.label||'world incident')}`]);}else if(r.type==='asteroid'){links.push(['NASA CNEOS',`https://cneos.jpl.nasa.gov/`],['JPL Small-Body Database',`https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=${encodeURIComponent(r.nasaId||r.label||'')}`]);}else if(r.type==='spaceweather'){if(r.url)links.push(['NASA DONKI event',r.url]);links.push(['NASA Space Weather',`https://www.nasa.gov/space-weather/`]);}else if(r.type==='mission'){if(r.url)links.push(['NASA mission page',r.url]);links.push(['NASA Trek viewer',`https://trek.nasa.gov/`]);}else if(r.type==='cctv'||r.type==='flock'||r.type==='car'){links.push(['Map location',`https://www.openstreetmap.org/?mlat=${r.lat}&mlon=${r.lon}#map=16/${r.lat}/${r.lon}`]);}links.push(['Search public web',`https://www.google.com/search?q=${q}`]);return links;}

function safeCameraFlyTo(options){
  if(!state.viewer)return;
  stopTracking();
  const controller=state.viewer.scene.screenSpaceCameraController;
  state.cameraFlightActive=true;
  controller.enableInputs=false;
  state.viewer.camera.cancelFlight();
  state.viewer.camera.flyTo({...options,complete:()=>{state.cameraFlightActive=false;controller.enableInputs=true;},cancel:()=>{state.cameraFlightActive=false;controller.enableInputs=true;}});
}
function configureCamera(){
  const viewer=state.viewer, controller=viewer.scene.screenSpaceCameraController;
  controller.enableInputs=true;controller.enableCollisionDetection=true;controller.enableRotate=true;controller.enableZoom=true;controller.enableTilt=true;controller.enableTranslate=false;controller.enableLook=false;
  controller.minimumZoomDistance=8;controller.maximumZoomDistance=50000000;controller.inertiaSpin=.62;controller.inertiaTranslate=.55;controller.inertiaZoom=.45;controller.maximumMovementRatio=.08;controller.bounceAnimationTime=.25;controller.minimumCollisionTerrainHeight=12000;controller.minimumPickingTerrainHeight=150000;controller.minimumTrackBallHeight=7500000;
  controller.rotateEventTypes=[C.CameraEventType.LEFT_DRAG];
  controller.zoomEventTypes=[C.CameraEventType.MIDDLE_DRAG,C.CameraEventType.WHEEL,C.CameraEventType.PINCH];
  controller.tiltEventTypes=[C.CameraEventType.RIGHT_DRAG,C.CameraEventType.PINCH];
  controller.lookEventTypes=[];
  viewer.scene.camera.percentageChanged=.01;viewer.scene.globe.showGroundAtmosphere=true;viewer.scene.globe.maximumScreenSpaceError=1.25;
}

function renderSelectedCard(r){if(!r)return;const rows=[['ID',r.id],['TYPE',r.type.toUpperCase()],['POSITION',Number.isFinite(r.lat)&&Number.isFinite(r.lon)?`${Number(r.lat).toFixed(5)}, ${Number(r.lon).toFixed(5)}`:'Not supplied by source'],['CALLSIGN / NAME',r.label],['ICAO24',r.icao24],['REGISTRATION',r.registration],['AIRCRAFT',r.aircraftType],['OPERATOR',r.operator],['SQUAWK',r.squawk],['VERTICAL RATE',r.verticalRate!==undefined?`${r.verticalRate} m/s`:null],['ON GROUND',r.onGround!==undefined?(r.onGround?'YES':'NO'):null],['COUNTRY / FLAG',r.country||r.flag],['MMSI',r.mmsi],['IMO',r.imo],['CALL SIGN',r.callSign],['VESSEL TYPE',r.vesselType],['LENGTH × BEAM',r.length?`${r.length} m × ${r.beam||'?'} m`:null],['DRAUGHT',r.draught!==undefined?`${r.draught} m`:null],['PLATE',r.plate],['MAKE / MODEL',r.make?`${r.make} ${r.model||''}`:null],['MODEL YEAR',r.year],['COLOR',r.color],['VEHICLE CLASS',r.vehicleClass],['VIN / DEMO ID',r.vin],['TELEMETRY ID',r.telemetryId],['DESTINATION',r.destination],['STATUS',r.status],['PLATE READS',r.plateReads],['SPEED',r.speed!==undefined?`${r.speed} ${r.type==='ship'?'kn':'km/h'}`:null],['ALTITUDE',r.alt!==undefined?`${Math.round(r.alt).toLocaleString()} m`:null],['HEADING',r.heading!==undefined?`${Math.round(r.heading)}°`:null],['RISK',r.risk!==undefined?`${r.risk}/100`:null],['MAGNITUDE',r.mag],['AGENCY',r.agency],['RELEASED',r.released],['REPORTED',r.reported],['CATEGORY',r.category],['BODY',r.body],['MISSION',r.mission],['NASA/JPL ID',r.nasaId],['CLOSE APPROACH',r.approach],['MISS DISTANCE',r.missKm?`${Math.round(r.missKm).toLocaleString()} km`:null],['HAZARDOUS',r.hazardous!==undefined?(r.hazardous?'YES':'NO'):null],['DIAMETER',r.diameterMaxKm?`${Number(r.diameterMinKm||0).toFixed(3)}–${Number(r.diameterMaxKm).toFixed(3)} km`:null],['CATEGORY',r.category],['NOTE',r.note],['SOURCE',r.source]];
 const isIncident=r.type==='quake'||r.type==='event'||r.type==='bodycam'||r.type==='safety';const isCamera=r.type==='cctv';const links=publicLookupLinks(r);const synthetic=/Synthetic|demo placeholder|demo data/i.test(r.source||'');const tracked=state.followTargetId===r.id;document.getElementById('trackCard').innerHTML=`<h3>${ICONS[r.type]||'•'} ${escapeHtml(r.label||r.id)}</h3>${synthetic?'<div class="data-banner">SIMULATED / DEMONSTRATION RECORD</div>':''}${rows.filter(x=>x[1]!==undefined&&x[1]!==null&&x[1]!=='').map(([k,v])=>`<div class="row"><span>${k}</span><b>${escapeHtml(v)}</b></div>`).join('')}<div class="source-actions">${links.map(([name,url])=>sourceActionHtml(name,url)).join('')}</div><button id="loadWeather" class="wide-action">LOCAL WEATHER</button><div id="weatherPreview" class="weather-preview"></div>${sourceFor(r.type)?.entities.getById(r.id)?`<button id="followTarget" class="wide-action ${tracked?'active':''}">${tracked?'UNFOLLOW TARGET':'FOLLOW TARGET'}</button>`:'<div class="data-banner">NO VERIFIED MAP POSITION AVAILABLE</div>'}<button id="analyzeTarget" class="wide-action">ASK GEMINI ABOUT THIS</button>${isCamera?'<button id="viewCameraNow" class="wide-action">VIEW CAMERA / PLAYER</button><button id="loadCamera" class="wide-action">FIND NEARBY PUBLIC CAMERAS</button><div id="cameraPreview" class="camera-preview"></div>':''}${isIncident?'<button id="loadNews" class="wide-action">LOAD PUBLIC COVERAGE</button><div id="newsPreview" class="news-preview"></div>':''}`;document.getElementById('loadWeather').onclick=()=>loadLocalWeather(r);document.getElementById('followTarget')?.addEventListener('click',()=>toggleFollowRecord(r));document.getElementById('analyzeTarget').onclick=async()=>{const button=document.getElementById('analyzeTarget');const prompt=`Analyze selected ${r.type}: ${r.label||r.id}. Distinguish live, delayed, archival, and approximate-location fields. Summarize notable metadata and recommend safe public-source verification.`;button.disabled=true;button.textContent='CONTACTING GEMINI…';try{if(window.__PALANTIR_UI__?.askGemini)await window.__PALANTIR_UI__.askGemini(prompt);else await askAgent(prompt);}catch(e){console.error('Gemini UI action failed',e);alert(`Gemini error: ${e?.message||e}`);}finally{button.disabled=false;button.textContent='ASK GEMINI ABOUT THIS';}};if(isCamera){const view=document.getElementById('viewCameraNow');if(view)view.onclick=()=>openMediaViewer(r.url,r.label,{source:r.provider||r.source,image:r.isLive?'':r.image});document.getElementById('loadCamera').onclick=()=>loadNearbyCamera(r);loadNearbyCamera(r);}if(isIncident){document.getElementById('loadNews').onclick=()=>loadIncidentNews(r);loadIncidentNews(r);}bindPreviewButtons(document.getElementById('trackCard'));
}
function followDistanceFor(r){return r.type==='satellite'?900000:r.type==='plane'?180000:r.type==='ship'?85000:r.type==='quake'||r.type==='event'?65000:30000;}
function stopTracking(){
  if(!state.viewer)return;
  state.followTargetId=null;
  state.viewer.trackedEntity=undefined;
  state.viewer.selectedEntity=undefined;
  state.viewer.camera.lookAtTransform(C.Matrix4.IDENTITY);
  state.viewer.scene.screenSpaceCameraController.enableInputs=true;
  state.viewer.scene.requestRender();
}
function startFollowing(r){
  const ent=sourceFor(r.type)?.entities.getById(r.id);if(!ent||!state.viewer)return false;
  state.viewer.camera.cancelFlight();
  state.viewer.trackedEntity=undefined;
  state.viewer.selectedEntity=ent;
  state.followTargetId=r.id;
  state.followRange=followDistanceFor(r);
  state.followHeading=state.viewer.camera.heading||0;
  state.followPitch=-0.55;
  state.selectedId=r.id;
  state.viewer.scene.screenSpaceCameraController.enableInputs=true;
  updateFollowCamera(true);
  state.viewer.scene.requestRender();
  return true;
}
function updateFollowCamera(force=false){
  if(!state.followTargetId||!state.viewer)return;
  const r=state.records.get(state.followTargetId);const ent=r?sourceFor(r.type)?.entities.getById(r.id):null;
  if(!r||!ent){stopTracking();return;}
  const now=state.viewer.clock.currentTime;const pos=ent.position?.getValue?ent.position.getValue(now):ent.position;
  if(!pos)return;
  try{
    const transform=C.Transforms.eastNorthUpToFixedFrame(pos);
    const offset=new C.HeadingPitchRange(state.followHeading,state.followPitch,state.followRange);
    state.viewer.camera.lookAtTransform(transform,offset);
    if(force)state.viewer.scene.requestRender();
  }catch(e){console.warn('Follow camera update failed',e);}
}
function selectRecord(id,{fly=true}={}){const r=state.records.get(id);if(!r)return;state.selectedId=id;renderSelectedCard(r);if(fly){const ent=sourceFor(r.type)?.entities.getById(id);if(ent){stopTracking();state.viewer.flyTo(ent,{duration:1.15,offset:new C.HeadingPitchRange(0,-.62,followDistanceFor(r))}).catch?.(()=>{});}}refreshList();}
function toggleFollowRecord(r){
  if(state.followTargetId===r.id)stopTracking();else startFollowing(r);
  state.selectedId=r.id;renderSelectedCard(r);refreshList();state.viewer?.scene.requestRender();
}
function followRecord(r){if(startFollowing(r)){renderSelectedCard(r);refreshList();}}
function refreshList(){const all=Object.values(state.rawByType).flat().filter(shouldShow).sort((a,b)=>(b.risk||0)-(a.risk||0)).slice(0,140);document.getElementById('trackList').innerHTML=all.map(r=>`<button class="track-item ${state.selectedId===r.id?'selected':''}" data-id="${escapeHtml(r.id)}"><span>${escapeHtml(r.label||r.id)}</span><span>${r.type.toUpperCase()}</span><span>${r.risk!==undefined?`R${r.risk}`:(r.speed!==undefined?`${r.speed}`:'LIVE')}</span></button>`).join('');document.querySelectorAll('.track-item').forEach(b=>b.onclick=()=>selectRecord(b.dataset.id));}

function removeLayerSafe(layer){if(layer&&state.viewer?.imageryLayers.contains(layer))state.viewer.imageryLayers.remove(layer,false);}
function ensureBaseImagery(name='satellite'){
  if(!state.viewer)return; const layers=state.viewer.imageryLayers;
  document.getElementById('satelliteBtn')?.classList.toggle('active',name==='satellite');
  document.getElementById('streetsBtn')?.classList.toggle('active',name==='streets');
  removeLayerSafe(state.mapTilerLayer); removeLayerSafe(state.osmLayer); state.mapTilerLayer=null; state.osmLayer=null;
  try{
    if(name==='satellite'&&state.config.mapTilerKey){state.mapTilerLayer=layers.addImageryProvider(new C.UrlTemplateImageryProvider({url:`https://api.maptiler.com/maps/satellite-v4/{z}/{x}/{y}.jpg?key=${encodeURIComponent(state.config.mapTilerKey)}`,credit:'© MapTiler © OpenStreetMap contributors',maximumLevel:20}));state.currentBaseName='satellite';status('mapTilerStatus','SATELLITE ONLINE');}
    else if(name==='streets'&&state.config.mapTilerKey){state.mapTilerLayer=layers.addImageryProvider(new C.UrlTemplateImageryProvider({url:`https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=${encodeURIComponent(state.config.mapTilerKey)}`,credit:'© MapTiler © OpenStreetMap contributors',maximumLevel:20}));state.currentBaseName='streets';status('mapTilerStatus','STREETS ONLINE');}
    else{state.osmLayer=layers.addImageryProvider(new C.OpenStreetMapImageryProvider({url:'https://tile.openstreetmap.org/'}));state.currentBaseName='streets';status('mapTilerStatus',state.config.mapTilerKey?'FALLBACK OSM':'ADD MAPTILER KEY',!state.config.mapTilerKey);}
    const layer=state.mapTilerLayer||state.osmLayer;if(layer)layers.lowerToBottom(layer);state.viewer.scene.requestRender();
  }catch(e){console.warn('Imagery switch failed',e);status('mapTilerStatus','IMAGERY ERROR',true);}
}
function toggleWeatherRadar(enabled){
  if(!state.viewer)return;
  if(!enabled){removeLayerSafe(state.weatherLayer);state.weatherLayer=null;document.getElementById('weatherRadarBtn')?.classList.remove('active');document.getElementById('weatherLegend')?.classList.remove('visible');document.getElementById('weatherLegend')?.setAttribute('aria-hidden','true');status('weatherStatus',state.config.weatherEnabled?'READY':'ADD KEY',!state.config.weatherEnabled);state.viewer.scene.requestRender();return;}
  if(!state.config.weatherEnabled){status('weatherStatus','ADD OPENWEATHER KEY',true);document.getElementById('layerWeather').checked=false;return;}
  if(!state.weatherLayer){state.weatherLayer=state.viewer.imageryLayers.addImageryProvider(new C.UrlTemplateImageryProvider({url:`https://tile.openweathermap.org/map/precipitation_new/{z}/{x}/{y}.png?appid=${encodeURIComponent(state.config.openWeatherKey||'')}`,maximumLevel:12,credit:'OpenWeather'}));state.weatherLayer.alpha=.86;state.weatherLayer.brightness=1.22;state.weatherLayer.contrast=1.25;}
  document.getElementById('weatherRadarBtn')?.classList.add('active');document.getElementById('weatherLegend')?.classList.add('visible');document.getElementById('weatherLegend')?.setAttribute('aria-hidden','false');status('weatherStatus','RADAR ONLINE');state.viewer.scene.requestRender();
}
async function loadConfig(){try{const r=await fetch('/api/config');if(!r.ok)throw new Error();return await r.json();}catch{return{cesiumToken:'',aisstreamKey:'',geminiEnabled:false};}}
async function init(){state.config=await loadConfig();C.Ion.defaultAccessToken=state.config.cesiumToken||'';let terrain;try{if(state.config.mapTilerKey){terrain=await C.CesiumTerrainProvider.fromUrl(`https://api.maptiler.com/tiles/terrain-quantized-mesh-v2/?key=${encodeURIComponent(state.config.mapTilerKey)}`,{requestVertexNormals:true,requestWaterMask:true});status('mapTilerStatus','TERRAIN V2 ONLINE');}else if(state.config.cesiumToken){terrain=await C.createWorldTerrainAsync();}else terrain=new C.EllipsoidTerrainProvider();}catch(e){console.warn('Primary terrain unavailable',e);try{terrain=state.config.cesiumToken?await C.createWorldTerrainAsync():new C.EllipsoidTerrainProvider();}catch{terrain=new C.EllipsoidTerrainProvider();}}
 const baseLayer=false;
 state.viewer=new C.Viewer('cesiumContainer',{terrainProvider:terrain,baseLayer,animation:false,timeline:false,baseLayerPicker:false,geocoder:false,homeButton:false,sceneModePicker:false,navigationHelpButton:false,selectionIndicator:false,infoBox:false,fullscreenButton:false,shouldAnimate:true,requestRenderMode:true,maximumRenderTimeChange:0.12});
 configureCamera();state.viewer.scene.preRender.addEventListener(()=>updateFollowCamera(false));state.viewer.camera.changed.addEventListener(updateHotspotRadii);state.viewer.camera.moveEnd.addEventListener(()=>{updateHotspotRadii();state.viewer.scene.requestRender();});state.viewer.scene.globe.enableLighting=true;state.viewer.scene.fog.enabled=true;state.viewer.scene.requestRenderMode=true;state.viewer.scene.maximumRenderTimeChange=0.12;state.viewer.scene.globe.depthTestAgainstTerrain=true;state.viewer.scene.postProcessStages.fxaa.enabled=true;state.viewer.resolutionScale=Math.min(1,window.devicePixelRatio>1.5?1/window.devicePixelRatio*1.5:1);state.viewer.targetFrameRate=60;state.viewer.camera.setView({destination:C.Cartesian3.fromDegrees(-35,24,19500000)});
 ensureBaseImagery(state.config.mapTilerKey?'satellite':'streets');
 ['plane','ship','car','cctv','flock','quake','event','satellite','airport','port','user','bodycam','safety','asteroid','spaceweather','mission'].forEach(makeSource);
 status('cesiumStatus',state.config.cesiumToken?'ION ONLINE':'ELLIPSOID FALLBACK');status('weatherStatus',state.config.weatherEnabled?'READY':'ADD KEY',!state.config.weatherEnabled);status('newsStatus',(state.config.gnewsEnabled||state.config.newsApiEnabled)?'MULTI-SOURCE':'GDELT FALLBACK',false);status('agentStatus',state.config.geminiEnabled?'GEMINI ONLINE':'ADD GEMINI_API_KEY',!state.config.geminiEnabled);
 if(state.config.cesiumToken){try{state.osmBuildings=await C.createOsmBuildingsAsync();state.osmBuildings.show=true;state.osmBuildings.maximumScreenSpaceError=1.5;state.osmBuildings.dynamicScreenSpaceError=true;state.osmBuildings.dynamicScreenSpaceErrorDensity=.00278;state.osmBuildings.dynamicScreenSpaceErrorFactor=2.5;state.osmBuildings.skipLevelOfDetail=true;state.osmBuildings.preloadWhenHidden=true;state.osmBuildings.maximumMemoryUsage=768;state.viewer.scene.primitives.add(state.osmBuildings);status('buildingsStatus','OSM 3D ONLINE');}catch{status('buildingsStatus','TERRAIN ONLY',true);}}
 const handler=new C.ScreenSpaceEventHandler(state.viewer.scene.canvas);handler.setInputAction(m=>{const p=state.viewer.scene.pick(m.position);if(p?.id?.trackId)selectRecord(p.id.trackId);},C.ScreenSpaceEventType.LEFT_CLICK);handler.setInputAction(m=>{const p=state.viewer.camera.pickEllipsoid(m.endPosition,state.viewer.scene.globe.ellipsoid);if(p){const g=C.Cartographic.fromCartesian(p);document.getElementById('coords').textContent=`LAT ${C.Math.toDegrees(g.latitude).toFixed(4)} | LNG ${C.Math.toDegrees(g.longitude).toFixed(4)}`;}},C.ScreenSpaceEventType.MOUSE_MOVE);
 setType('plane',[]);setType('ship',[]);setType('car',[]);setType('cctv',[]);setType('flock',[]);setType('satellite',[]);setType('airport',airports);setType('port',ports);setType('bodycam',[]);setType('safety',[]);setType('mission',planetaryMissions);status('safetyStatus','CONNECTING');renderCctv();
 await Promise.allSettled([loadPlanes(),loadSatellites(),loadQuakes(),loadEonet(),loadSpaceData(),loadGlobalWebcams(),loadNewsIncidents()]);if(state.config.aisstreamKey)connectAIS(state.config.aisstreamKey);else status('aisStatus','ADD AISSTREAM KEY',true);
 setInterval(loadPlanes,30000);setInterval(loadSatellites,120000);setInterval(loadQuakes,300000);setInterval(loadEonet,600000);setInterval(loadNewsIncidents,300000);setInterval(loadSpaceData,900000);state.movementTimer=null;document.addEventListener('visibilitychange',()=>{if(!document.hidden)state.viewer?.scene.requestRender();});setupControls();setupWorldModes();setupSaleTag();setupMediaViewer();window.addEventListener('resize',()=>{state.viewer?.resize();state.viewer?.scene.requestRender();},{passive:true});tick();}


async function loadGlobalWebcams(){
  try{const r=await fetch('/api/webcams?global=1');const d=await r.json();const rows=(d.items||[]).map((w,i)=>({id:`CAM-${w.id||i}`,type:'cctv',label:w.title||'Public webcam',lat:Number(w.lat),lon:Number(w.lon),status:w.isLive?'LIVE STREAM':'SNAPSHOT / TIMELAPSE',source:'Windy Webcams public API',url:w.liveUrl||w.timelapseUrl||w.url,image:w.image,isLive:!!w.isLive,provider:w.provider||'Windy Webcams',risk:0})).filter(x=>Number.isFinite(x.lat)&&Number.isFinite(x.lon));setType('cctv',rows);status('locationStatus',`${rows.length} PUBLIC CAMS`);renderCctv();}catch(e){setType('cctv',[]);}
}

async function loadPlanes(){try{const r=await fetch('/api/opensky');const d=await r.json();if(!r.ok||!d.points?.length)throw new Error(d.error||'No live tracks');setType('plane',d.points);status('openskyStatus',`${d.points.length} LIVE / MULTI-SOURCE`);}catch(e){setType('plane',[]);status('openskyStatus','LIVE SOURCES UNAVAILABLE',true);}}
async function loadSatellites(){
  try{
    const r=await fetch('/api/satellites');const d=await r.json();if(!r.ok||!Array.isArray(d.rows))throw new Error(d.error||'No orbital data');
    const satlib=window.satellite;if(!satlib)throw new Error('satellite.js unavailable');
    const now=new Date(),gmst=satlib.gstime(now),rows=[];
    for(const item of d.rows){
      try{const satrec=satlib.twoline2satrec(item.line1,item.line2),pv=satlib.propagate(satrec,now);if(!pv.position)continue;const g=satlib.eciToGeodetic(pv.position,gmst);const lat=satlib.degreesLat(g.latitude),lon=satlib.degreesLong(g.longitude),alt=g.height*1000;if(!Number.isFinite(lat)||!Number.isFinite(lon)||!Number.isFinite(alt))continue;rows.push({id:`SAT-${item.noradId||item.name}`,type:'satellite',label:item.name||`NORAD ${item.noradId}`,lat,lon,alt,noradId:item.noradId,classification:item.classification,source:'CelesTrak current GP / satellite.js propagation',risk:0});}catch{}
    }
    setType('satellite',rows);status('spaceStatus',`${rows.length} REAL ORBITS`);
  }catch(e){setType('satellite',[]);status('spaceStatus','ORBIT DATA UNAVAILABLE',true);}
}
async function loadQuakes(){try{const r=await fetch('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson');if(!r.ok)throw new Error();const d=await r.json();const rows=d.features.slice(0,500).map(f=>({id:`QUAKE-${f.id}`,type:'quake',label:f.properties.place||'Earthquake',lon:f.geometry.coordinates[0],lat:f.geometry.coordinates[1],alt:0,mag:f.properties.mag,source:'USGS',risk:Math.min(100,Math.round((f.properties.mag||0)*14))}));setType('quake',rows);status('usgsStatus',`${rows.length} LIVE`);}catch{status('usgsStatus','UNAVAILABLE',true);}}

async function loadNewsIncidents(){
  try{
    const r=await fetch('/api/incidents');const d=await r.json();if(!r.ok)throw new Error(d.error||'Incident feed unavailable');
    const rows=(d.items||[]).map((x,i)=>({id:`NEWS-${btoa(unescape(encodeURIComponent(x.url||x.title))).replace(/[^a-z0-9]/gi,'').slice(0,28)}-${i}`,type:'safety',label:x.title,lat:Number(x.lat),lon:Number(x.lon),source:`${x.provider||'Public news'} · ${x.source||'publisher'}`,provider:x.provider,publisher:x.source,url:x.url,image:x.image,description:x.description,category:x.category,place:x.place,date:x.date,ageMinutes:x.ageMinutes,locationPrecision:x.locationPrecision,risk:Number(x.risk)||45,status:'PUBLISHED NEWS REPORT'})).filter(x=>Number.isFinite(x.lat)&&Number.isFinite(x.lon));
    setType('safety',rows);status('safetyStatus',`${rows.length} REAL REPORTS`);
  }catch(e){setType('safety',[]);status('safetyStatus','NEWS FEED UNAVAILABLE',true);}
}

async function loadEonet(){try{const r=await fetch('https://eonet.gsfc.nasa.gov/api/v3/events?status=open&limit=250');if(!r.ok)throw new Error();const d=await r.json();const rows=(d.events||[]).map(e=>{const g=e.geometry?.at(-1);if(!g?.coordinates)return null;const[lon,lat]=g.coordinates;return{id:`EONET-${e.id}`,type:'event',label:e.title,lon,lat,source:'NASA EONET',risk:55};}).filter(Boolean);setType('event',rows);status('eonetStatus',`${rows.length} LIVE`);}catch{status('eonetStatus','UNAVAILABLE',true);}}
function scheduleAisRender(){if(state.aisRenderPending)return;state.aisRenderPending=true;setTimeout(()=>{state.aisRenderPending=false;const ds=sourceFor('ship');ds?.entities.suspendEvents();try{for(const id of state.aisDirty){const r=(state.rawByType.ship||[]).find(x=>x.id===id);if(r)upsertEntity(r);}state.aisDirty.clear();}finally{ds?.entities.resumeEvents();}scheduleUiRefresh();state.viewer?.scene.requestRender();status('aisStatus',`${state.aisUpdates} UPDATES`);},650);}
function connectAIS(key){clearTimeout(state.aisReconnect);status('aisStatus','CONNECTING');try{const ws=new WebSocket('wss://stream.aisstream.io/v0/stream');state.aisSocket=ws;ws.onopen=()=>{status('aisStatus','LIVE');ws.send(JSON.stringify({APIKey:key,BoundingBoxes:[[[-90,-180],[90,180]]],FilterMessageTypes:['PositionReport','StandardClassBPositionReport','ExtendedClassBPositionReport']}));};ws.onmessage=e=>{try{const m=JSON.parse(e.data),meta=m.MetaData||{},msg=m.Message||{},p=msg.PositionReport||msg.StandardClassBPositionReport||msg.ExtendedClassBPositionReport;if(!p)return;const lat=Number(p.Latitude),lon=Number(p.Longitude);if(!Number.isFinite(lat)||!Number.isFinite(lon))return;const mmsi=String(meta.MMSI||p.UserID||'UNKNOWN');const r={id:`AIS-${mmsi}`,type:'ship',label:meta.ShipName?.trim()||`MMSI ${mmsi}`,mmsi,imo:meta.IMO?`IMO${meta.IMO}`:undefined,callSign:meta.CallSign?.trim(),lat,lon,speed:Number(p.Sog||0),heading:Number(p.TrueHeading||p.Cog||0),navigationStatus:p.NavigationalStatus,source:'AISStream live',risk:10};const rows=state.rawByType.ship||[];const idx=rows.findIndex(x=>x.id===r.id);if(idx>=0)rows[idx]=r;else rows.unshift(r);if(rows.length>3000)rows.length=3000;state.records.set(r.id,r);state.searchCache.delete(r);state.aisDirty.add(r.id);state.aisUpdates++;scheduleAisRender();}catch{}};ws.onerror=()=>status('aisStatus','CONNECTION ERROR',true);ws.onclose=()=>{status('aisStatus','RECONNECTING',true);state.aisReconnect=setTimeout(()=>connectAIS(key),8000);};}catch{status('aisStatus','UNAVAILABLE',true);}}
function renderCctv(){
  const rows=(state.rawByType.cctv||[]).slice().sort((a,b)=>Number(b.isLive)-Number(a.isLive)).slice(0,12);
  const grid=document.getElementById('cctvGrid');
  grid.innerHTML=rows.length?rows.map((c,i)=>{
    const info=normalizePreviewUrl(c.url||'');
    let media='';
    if(c.isLive&&info?.kind==='hls') media=`<video class="cctv-media" data-hls="${escapeHtml(info.url)}" autoplay muted playsinline></video>`;
    else if(c.isLive&&info?.kind==='video') media=`<video class="cctv-media" src="${escapeHtml(info.url)}" autoplay muted loop playsinline preload="metadata"></video>`;
    else if(c.isLive&&info?.kind==='iframe'&&i<6) media=`<iframe class="cctv-media cctv-iframe" src="${escapeHtml(info.url)}" title="${escapeHtml(c.label)}" loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
    else if(c.image) media=`<img class="cctv-media" src="${escapeHtml(c.image)}" loading="lazy" alt="${escapeHtml(c.label)}" referrerpolicy="no-referrer">`;
    else media='<div class="cctv-no-feed">FEED UNAVAILABLE</div>';
    return `<article class="cctv-card ${c.isLive?'is-live':''}" data-id="${c.id}" style="--cam:${i}">${media}<button class="cctv-open" type="button" data-id="${c.id}" aria-label="Open ${escapeHtml(c.label)}"></button><span><b>${c.isLive?'● LIVE':'◷ SNAPSHOT'}</b> ${escapeHtml(c.label)}</span></article>`;
  }).join(''):'<div class="cctv-empty">No public webcam feed is currently available.</div>';
  grid.querySelectorAll('[data-hls]').forEach(video=>{const url=video.dataset.hls;if(window.Hls?.isSupported()){const h=new window.Hls({lowLatencyMode:true,enableWorker:true,maxBufferLength:8});h.loadSource(url);h.attachMedia(video);}else if(video.canPlayType('application/vnd.apple.mpegurl'))video.src=url;});
  grid.querySelectorAll('.cctv-open').forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();const c=state.records.get(b.dataset.id);if(!c)return;selectRecord(c.id,{fly:false});openMediaViewer(c.url,c.label,{source:c.provider||c.source,image:c.isLive?'':c.image});});
}

async function loadSpaceData(){
  status('spaceStatus','LOADING'); status('jplStatus','LOADING');
  try{
    const [neo,cad,donki]=await Promise.all([
      fetch('/api/space?type=neo').then(r=>r.ok?r.json():Promise.reject()),
      fetch('/api/space?type=cad').then(r=>r.ok?r.json():Promise.reject()).catch(()=>({rows:[]})),
      fetch('/api/space?type=donki').then(r=>r.ok?r.json():Promise.reject()).catch(()=>({rows:[]}))
    ]);
    const byId=new Map();[...(neo.rows||[]),...(cad.rows||[])].forEach(x=>byId.set(x.id,x));
    setType('asteroid',[...byId.values()].slice(0,240));
    setType('spaceweather',(donki.rows||[]).slice(0,160));
    status('spaceStatus',`${(neo.rows||[]).length} NEO / ${(donki.rows||[]).length} SW`);
    status('jplStatus',`${(cad.rows||[]).length} CLOSE APPROACHES`);
  }catch(e){status('spaceStatus','NASA API FALLBACK',true);status('jplStatus','JPL UNAVAILABLE',true);}
}
function clearPlanetBadge(){document.getElementById('planetModeBadge')?.remove();}
function setPlanetBadge(text){clearPlanetBadge();const d=document.createElement('div');d.id='planetModeBadge';d.className='planet-badge';d.textContent=text;document.body.appendChild(d);}
function setModeButtons(mode){WORLD_MODES.forEach(n=>document.getElementById('mode'+n)?.classList.toggle('active',mode===n.toLowerCase()));}
function restoreEarthLayers(){
  state.viewer.imageryLayers.removeAll();state.mapTilerLayer=null;state.osmLayer=null;state.weatherLayer=null;state.nightLightsLayer=null;
  ensureBaseImagery(state.currentBaseName||'satellite');setMapMode(document.getElementById('monoBtn')?.classList.contains('active')!==false);
  if(state.osmBuildings)state.osmBuildings.show=!!document.getElementById('layerBuildings')?.checked;
}
function addGibsLayer(){
  state.viewer.imageryLayers.removeAll();
  const date=new Date(Date.now()-86400000).toISOString().slice(0,10);
  const p=new C.UrlTemplateImageryProvider({url:`https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_SNPP_CorrectedReflectance_TrueColor/default/${date}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`,maximumLevel:9,credit:'NASA GIBS / EOSDIS'});
  state.viewer.imageryLayers.addImageryProvider(p);if(state.osmBuildings)state.osmBuildings.show=false;
}
function trekUrlFor(mode){const map={moon:'moon',mars:'mars',mercury:'mercury',venus:'venus',ceres:'ceres',vesta:'vesta',titan:'titan',europa:'europa',ganymede:'ganymede',callisto:'callisto',io:'io',phobos:'phobos',bennu:'bennu',ryugu:'ryugu',pluto:'pluto'};return map[mode]?`https://trek.nasa.gov/${map[mode]}/`:'';}
function filterMissionBody(mode){const rows=state.rawByType.mission||[],ds=state.sources.mission;for(const r of rows){const e=ds?.entities.getById(r.id);if(e)e.show=String(r.body||'').toLowerCase()===mode;}state.viewer.scene.requestRender();}
function renderPlanetWiki(mode){
 const panel=document.getElementById('planetWiki');if(!panel)return;
 if(mode==='earth'||mode==='orbit'){panel.classList.remove('open');panel.setAttribute('aria-hidden','true');return;}
 const info=PLANET_INFO[mode];if(!info)return;
 document.getElementById('planetWikiTitle').textContent=info.title.toUpperCase();
 document.getElementById('planetWikiSummary').textContent=info.summary;
 document.getElementById('planetWikiFacts').innerHTML=info.facts.map(([k,v])=>`<div><span>${escapeHtml(k)}</span><b>${escapeHtml(v)}</b></div>`).join('');
 const sourceBtn=document.getElementById('planetWikiSource');sourceBtn.onclick=()=>openMediaViewer(info.source,`${info.title} · NASA Science`,{source:'NASA Science'});
 const trekBtn=document.getElementById('planetWikiTrek');trekBtn.style.display=info.trek?'block':'none';trekBtn.onclick=()=>info.trek&&openMediaViewer(info.trek,`${info.title} · NASA Trek`,{source:'NASA Solar System Treks'});
 document.getElementById('planetWikiClose').onclick=()=>{panel.classList.remove('open');panel.setAttribute('aria-hidden','true');};
 panel.classList.add('open');panel.setAttribute('aria-hidden','false');
}
function switchWorldMode(mode){
  state.worldMode=mode;setModeButtons(mode);renderPlanetWiki(mode);stopTracking();
  state.viewer.scene.globe.baseColor=C.Color.BLACK;
  if(mode==='earth'){clearPlanetBadge();restoreEarthLayers();safeCameraFlyTo({destination:C.Cartesian3.fromDegrees(-35,24,19500000),orientation:{heading:0,pitch:C.Math.toRadians(-90),roll:0},duration:1.2});}
  else if(mode==='orbit'){setPlanetBadge('ORBITAL INTELLIGENCE · REAL CELESTRAK + NASA NEO + DONKI');addGibsLayer();if(state.osmBuildings)state.osmBuildings.show=false;safeCameraFlyTo({destination:C.Cartesian3.fromDegrees(-15,20,24000000),orientation:{heading:0,pitch:C.Math.toRadians(-90),roll:0},duration:1.2});}
  else {
    const colors={moon:'#777777',mars:'#7b2f18',jupiter:'#b98d65',saturn:'#cbb883',uranus:'#79c8d3',neptune:'#315ea8',pluto:'#8d8276',mercury:'#6c6965',venus:'#aa7040',ceres:'#595856',vesta:'#5d554d',titan:'#b48a45',europa:'#b9a783',ganymede:'#716756',callisto:'#4e4941',io:'#c7a43a',phobos:'#4b4641',bennu:'#34312e',ryugu:'#292826'};
    const trek=trekUrlFor(mode);setPlanetBadge(`${mode.toUpperCase()} · NASA SOLAR SYSTEM TREK PUBLIC DATA`);
    state.viewer.imageryLayers.removeAll();if(state.osmBuildings)state.osmBuildings.show=false;state.viewer.scene.globe.baseColor=C.Color.fromCssColorString(colors[mode]||'#333');state.viewer.scene.skyAtmosphere.show=false;
    const focus=(state.rawByType.mission||[]).find(r=>String(r.body||'').toLowerCase()===mode);safeCameraFlyTo({destination:C.Cartesian3.fromDegrees(focus?.lon||0,focus?.lat||0,5200000),orientation:{heading:0,pitch:C.Math.toRadians(-90),roll:0},duration:1.2});
    Object.values(state.sources).forEach(ds=>ds.show=false);state.sources.mission.show=true;filterMissionBody(mode);
    const badge=document.getElementById('planetModeBadge');if(badge&&trek){badge.innerHTML=`<span>${mode.toUpperCase()} · NASA TREK</span><button id="openTrekMode">OPEN DETAILED NASA TREK</button>`;document.getElementById('openTrekMode').onclick=()=>openMediaViewer(trek,`${mode.toUpperCase()} NASA Trek`,{source:'NASA Solar System Treks'});}
  }
  if(mode==='earth'||mode==='orbit'){state.viewer.scene.skyAtmosphere.show=true;Object.entries(state.sources).forEach(([t,ds])=>{const id={plane:'layerPlanes',ship:'layerShips',car:'layerCars',cctv:'layerCctv',flock:'layerFlock',satellite:'layerSatellites',asteroid:'layerAsteroids',spaceweather:'layerSpaceWeather',mission:'layerMissions',quake:'layerQuakes',event:'layerEvents',bodycam:'layerBodycam',safety:'layerSafety'}[t];ds.show=id?!!document.getElementById(id)?.checked:true;});}
  state.viewer.scene.requestRender();
}
function setupWorldModes(){WORLD_MODES.forEach(n=>document.getElementById('mode'+n)?.addEventListener('click',()=>switchWorldMode(n.toLowerCase())));}

function toggleNightLights(){
  if(state.nightLightsLayer){removeLayerSafe(state.nightLightsLayer);state.nightLightsLayer=null;document.getElementById('nightLightsBtn')?.classList.remove('active');state.viewer.scene.requestRender();return;}
  try{state.nightLightsLayer=state.viewer.imageryLayers.addImageryProvider(new C.UrlTemplateImageryProvider({url:'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_CityLights_2012/default/2012-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpg',maximumLevel:8,credit:'NASA GIBS Black Marble / VIIRS'}));state.nightLightsLayer.alpha=.62;state.nightLightsLayer.brightness=1.35;state.nightLightsLayer.contrast=1.18;document.getElementById('nightLightsBtn')?.classList.add('active');state.viewer.scene.requestRender();}catch(e){console.warn('Night lights unavailable',e);}
}
async function loadGoogleMapsJs(){
  if(window.google?.maps)return window.google.maps;
  if(!state.config.googleMapsKey)throw new Error('Add GOOGLE_MAPS_API_KEY in Vercel');
  await new Promise((resolve,reject)=>{const existing=document.querySelector('script[data-google-maps]');if(existing){existing.addEventListener('load',resolve,{once:true});existing.addEventListener('error',reject,{once:true});return;}const script=document.createElement('script');script.dataset.googleMaps='1';script.async=true;script.defer=true;script.src=`https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(state.config.googleMapsKey)}&v=weekly`;script.onload=resolve;script.onerror=()=>reject(new Error('Google Maps JavaScript API failed to load'));document.head.appendChild(script);});
  return window.google.maps;
}
function currentMapCenter(){
  try{const c=state.viewer.camera.positionCartographic;return{lat:C.Math.toDegrees(c.latitude),lon:C.Math.toDegrees(c.longitude),height:c.height};}catch{return{lat:40.7128,lon:-74.006,height:6000};}
}
async function openGoogleAerial(){
  const btn=document.getElementById('googleAerialBtn');
  if(!state.config.googleMapsKey){btn?.classList.add('error');if(btn)btn.textContent='GOOGLE AERIAL · ADD KEY';return;}
  try{
    btn?.classList.add('active');if(btn)btn.textContent='GOOGLE AERIAL · LOADING';
    await loadGoogleMapsJs();
    const viewer=document.getElementById('mediaViewer'),stage=document.getElementById('mediaStage');
    document.getElementById('mediaTitle').textContent='GOOGLE MAPS AERIAL PREVIEW';document.getElementById('mediaSource').textContent='Maps JavaScript API · satellite/45° imagery where available';
    document.getElementById('mediaOpen').href='https://maps.google.com/';document.getElementById('mediaNotice').textContent='This is an optional Google Maps JavaScript aerial preview. It does not replace Cesium or unlock Google Photorealistic 3D Tiles.';
    viewer.classList.add('open');viewer.setAttribute('aria-hidden','false');stage.innerHTML='<div id="googleMapStage" class="google-map-stage"></div><div class="google-map-note">Drag to pan, wheel to zoom, and use satellite tilt where Google provides 45° imagery. Closing this preview returns to the Cesium world monitor.</div>';
    const c=currentMapCenter();state.googleMapInstance=new google.maps.Map(document.getElementById('googleMapStage'),{center:{lat:c.lat,lng:c.lon},zoom:c.height<15000?17:c.height<100000?11:5,mapTypeId:'satellite',tilt:45,heading:0,streetViewControl:false,mapTypeControl:true,fullscreenControl:true,rotateControl:true,gestureHandling:'greedy'});
    if(btn)btn.textContent='GOOGLE AERIAL';
  }catch(e){console.error(e);btn?.classList.add('error');if(btn)btn.textContent='GOOGLE AERIAL · ERROR';}
}
async function togglePhotoBuildings(){
  const btn=document.getElementById('photoBuildingsBtn');
  if(state.photoBuildings){state.photoBuildings.show=!state.photoBuildings.show;btn?.classList.toggle('active',state.photoBuildings.show);if(state.osmBuildings)state.osmBuildings.show=!state.photoBuildings.show&&!!document.getElementById('layerBuildings')?.checked;state.viewer.scene.requestRender();return;}
  btn?.classList.add('error');if(btn)btn.textContent='PHOTO 3D · MAP TILES KEY';
  status('buildingsStatus','OSM 3D · PHOTO TILES UNAVAILABLE',true);
}
function setupControls(){const byId=id=>document.getElementById(id);const map={layerPlanes:'plane',layerShips:'ship',layerCars:'car',layerCctv:'cctv',layerFlock:'flock',layerPoliceCams:'cctv,flock',layerQuakes:'quake',layerEvents:'event',layerSatellites:'satellite',layerInfrastructure:'airport,port',layerBodycam:'bodycam',layerSafety:'safety',layerAsteroids:'asteroid',layerSpaceWeather:'spaceweather',layerWeather:'',layerMissions:'mission'};Object.entries(map).forEach(([id,types])=>document.getElementById(id)?.addEventListener('change',e=>types.split(',').filter(Boolean).forEach(t=>sourceFor(t).show=e.target.checked)));if(byId('monoBtn'))byId('monoBtn').onclick=()=>setMapMode(true);if(byId('naturalBtn'))byId('naturalBtn').onclick=()=>setMapMode(false);if(byId('satelliteBtn'))byId('satelliteBtn').onclick=()=>ensureBaseImagery('satellite');if(byId('streetsBtn'))byId('streetsBtn').onclick=()=>ensureBaseImagery('streets');if(byId('nightLightsBtn'))byId('nightLightsBtn').onclick=toggleNightLights;if(byId('photoBuildingsBtn'))byId('photoBuildingsBtn').onclick=togglePhotoBuildings;if(byId('googleAerialBtn'))byId('googleAerialBtn').onclick=openGoogleAerial;if(byId('weatherRadarBtn'))byId('weatherRadarBtn').onclick=()=>{const cb=document.getElementById('layerWeather');cb.checked=!cb.checked;toggleWeatherRadar(cb.checked);};document.getElementById('layerWeather')?.addEventListener('change',e=>toggleWeatherRadar(e.target.checked));if(byId('homeBtn'))byId('homeBtn').onclick=()=>safeCameraFlyTo({destination:C.Cartesian3.fromDegrees(-35,24,19500000),orientation:{heading:0,pitch:C.Math.toRadians(-90),roll:0},duration:1.4});if(byId('locateBtn'))byId('locateBtn').onclick=locateUser;if(byId('returnLocationBtn'))byId('returnLocationBtn').onclick=returnToUser;if(byId('cityBtn'))byId('cityBtn').onclick=()=>safeCameraFlyTo({destination:C.Cartesian3.fromDegrees(-74.006,40.7128,4200),orientation:{heading:C.Math.toRadians(20),pitch:C.Math.toRadians(-32),roll:0},duration:1.5});document.getElementById('layerBuildings')?.addEventListener('change',e=>{if(state.osmBuildings)state.osmBuildings.show=e.target.checked&&!state.photoBuildings?.show;});const input=document.getElementById('searchInput');let searchTimer;input.oninput=()=>{clearTimeout(searchTimer);searchTimer=setTimeout(()=>{state.filter=input.value.trim().toLowerCase();rerenderAll();},180);};if(byId('searchHelp'))byId('searchHelp').onclick=()=>{document.getElementById('trackCard').innerHTML='<h3>ADVANCED SEARCH</h3><div class="data-banner">SEARCH ALL OBJECT METADATA</div><p>Examples:</p><div class="row"><span>Aircraft</span><b>type:plane risk&gt;50</b></div><div class="row"><span>Maritime</span><b>type:ship mmsi:123</b></div><div class="row"><span>Incidents</span><b>type:quake mag&gt;4</b></div><div class="row"><span>Safety</span><b>type:safety agency:LAPD</b></div><div class="row"><span>Exclude</span><b>-synthetic</b></div><p>Use quoted phrases for exact multi-word searches.</p>';};if(byId('resetSearch'))byId('resetSearch').onclick=()=>{input.value='';state.filter='';rerenderAll();};
 const layerIds=Object.keys(map);const setLayers=(mode)=>{layerIds.forEach(id=>{const el=document.getElementById(id);if(!el)return;const liveTypes=new Set(['plane','ship','quake','event','airport,port']);const on=mode==='all'||(mode==='live'&&liveTypes.has(map[id]));el.checked=on;el.dispatchEvent(new Event('change'));});};
 document.getElementById('layersAll').onclick=()=>setLayers('all');document.getElementById('layersNone').onclick=()=>setLayers('none');document.getElementById('layersLive').onclick=()=>setLayers('live');
 setupAgent();}


async function loadNearbyCamera(r){
  const box=document.getElementById('cameraPreview');if(!box)return;
  box.innerHTML='<p class="loading">Searching public webcam indexes near this simulated node...</p>';
  try{
    const res=await fetch(`/api/webcams?lat=${encodeURIComponent(r.lat)}&lon=${encodeURIComponent(r.lon)}`);
    if(!res.ok)throw new Error();const data=await res.json();const items=(data.items||[]).slice(0,4);if(!items.length)throw new Error();
    box.innerHTML=items.map(x=>`<div class="camera-card previewable-card">${x.image?`<img src="${escapeHtml(x.image)}" alt="Public webcam preview" loading="lazy" referrerpolicy="no-referrer">`:''}<div><b>${escapeHtml(x.title||'Nearby public camera')}</b><span>${escapeHtml(x.provider||'Public webcam')} · ${Number(x.distanceKm||0).toFixed(1)} km away</span><p>Publicly listed camera near the selected location. Live player is used when Windy exposes player.live; otherwise this is a snapshot or timelapse.</p><div class="card-actions"><button type="button" data-preview-url="${escapeHtml(x.liveUrl||x.timelapseUrl||x.url)}" data-preview-title="${escapeHtml(x.title||'Public webcam')}" data-preview-source="${escapeHtml(x.provider||'Public webcam')}" data-preview-image="${escapeHtml(x.isLive?'':(x.image||''))}">VIEW HERE</button><a href="${escapeHtml(x.url)}" target="_blank" rel="noopener noreferrer">OPEN</a></div></div></div>`).join('');bindPreviewButtons(box);
  }catch{
    const q=encodeURIComponent(`public webcam near ${r.lat},${r.lon}`);
    box.innerHTML=`<a class="camera-card fallback" href="https://opencctv.org/" target="_blank" rel="noopener noreferrer"><div><b>Browse nearby public cameras</b><span>OpenCCTV public index</span><p>The preview API is unavailable or no key is configured. Open the worldwide public-camera map.</p></div></a><a class="camera-card fallback" href="https://www.google.com/search?q=${q}" target="_blank" rel="noopener noreferrer"><div><b>Search local traffic cameras</b><span>Public web search</span></div></a>`;
  }
}

async function loadLocalWeather(r){const box=document.getElementById('weatherPreview');if(!box)return;box.innerHTML='<p class="loading">Loading local weather...</p>';try{const res=await fetch(`/api/weather?lat=${encodeURIComponent(r.lat)}&lon=${encodeURIComponent(r.lon)}`);const d=await res.json();if(!res.ok)throw new Error(d.error||'Weather unavailable');box.innerHTML=`<div class="news-card"><b>${escapeHtml(d.station||'Nearest weather station')}</b><span>${escapeHtml(d.condition||'Conditions')} · ${escapeHtml(d.description||'')}</span><p>${Number.isFinite(d.temperature)?`${d.temperature.toFixed(1)} °C · feels ${Number(d.feelsLike).toFixed(1)} °C · `:''}${d.humidity!=null?`${d.humidity}% humidity · `:''}${d.windSpeed!=null?`${d.windSpeed} m/s wind`:''}</p></div>`;status('weatherStatus','ONLINE');}catch(e){box.innerHTML=`<div class="news-card"><b>Weather unavailable</b><p>${escapeHtml(e.message||'Configure OPENWEATHER_API_KEY.')}</p></div>`;status('weatherStatus','UNAVAILABLE',true);}}
async function loadIncidentNews(r){const box=document.getElementById('newsPreview');if(!box)return;box.innerHTML='<p class="loading">Resolving public news sources...</p>';try{const q=encodeURIComponent(r.label||'breaking news');const res=await fetch(`/api/news?q=${q}`);if(!res.ok)throw new Error();const data=await res.json();const items=(data.items||[]).slice(0,6);if(!items.length)throw new Error();box.innerHTML=items.map(x=>`<div class="news-card previewable-card"><b>${escapeHtml(x.title)}</b><span>${escapeHtml(x.source||'News source')} · ${escapeHtml(x.date||'')}</span><p>${escapeHtml(x.description||'Open source coverage related to this incident.')}</p><div class="card-actions"><button type="button" data-preview-url="${escapeHtml(x.liveUrl||x.timelapseUrl||x.url)}" data-preview-title="${escapeHtml(x.title)}" data-preview-source="${escapeHtml(x.source||'News source')}">READ HERE</button><a href="${escapeHtml(x.url)}" target="_blank" rel="noopener noreferrer">OPEN</a></div></div>`).join('');bindPreviewButtons(box);}catch{box.innerHTML=`<a class="news-card" href="https://news.google.com/search?q=${encodeURIComponent(r.label||'incident')}" target="_blank" rel="noopener noreferrer"><b>Search current coverage</b><span>Google News</span><p>Open a public search for this incident.</p></a>`;}}
function locateUser(){if(!navigator.geolocation){status('locationStatus','UNSUPPORTED',true);return;}status('locationStatus','REQUESTING');navigator.geolocation.getCurrentPosition(updateUserLocation,e=>status('locationStatus',e.code===1?'PERMISSION DENIED':'UNAVAILABLE',true),{enableHighAccuracy:true,timeout:12000,maximumAge:15000});if(state.geoWatchId===null)state.geoWatchId=navigator.geolocation.watchPosition(updateUserLocation,()=>{}, {enableHighAccuracy:true,maximumAge:10000,timeout:20000});}
function updateUserLocation(pos){const c=pos.coords;const r={id:'USER-LOCATION',type:'user',label:'MY LIVE LOCATION',lat:c.latitude,lon:c.longitude,alt:c.altitude||20,speed:c.speed?Math.round(c.speed*3.6):0,heading:Number.isFinite(c.heading)?c.heading:0,source:'Browser geolocation',status:`±${Math.round(c.accuracy)} m`,risk:0};state.userLocation=r;setType('user',[r]);status('locationStatus',`LIVE ±${Math.round(c.accuracy)}m`);returnToUser();}
function returnToUser(){const r=state.userLocation;if(!r){locateUser();return;}safeCameraFlyTo({destination:C.Cartesian3.fromDegrees(r.lon,r.lat,Math.max(1400,(Number(r.alt)||0)+2200)),orientation:{heading:0,pitch:C.Math.toRadians(-52),roll:0},duration:1.2});}

function rerenderAll(){Object.keys(state.rawByType).forEach(renderType);scheduleUiRefresh();state.viewer?.scene.requestRender();}
function setMapMode(mono){const layer=state.viewer.imageryLayers.get(0);if(layer){layer.saturation=mono?0:1;layer.contrast=mono?1.6:1;layer.brightness=mono?.58:1;layer.hue=mono?.31:0;}document.getElementById('monoBtn').classList.toggle('active',mono);document.getElementById('naturalBtn').classList.toggle('active',!mono);}
function tick(){document.getElementById('clock').textContent=new Date().toISOString().slice(11,19)+'Z';setTimeout(tick,1000);}

function visibleLayerState(){const pairs=[['plane','layerPlanes'],['ship','layerShips'],['car','layerCars'],['cctv','layerCctv'],['flock','layerFlock'],['satellite','layerSatellites'],['airport','layerInfrastructure'],['port','layerInfrastructure'],['quake','layerQuakes'],['event','layerEvents'],['bodycam','layerBodycam'],['safety','layerSafety'],['asteroid','layerAsteroids'],['spaceweather','layerSpaceWeather'],['weather','layerWeather'],['mission','layerMissions']];return Object.fromEntries(pairs.map(([t,id])=>[t,!!document.getElementById(id)?.checked]));}
function agentContext(){const selected=state.selectedId?state.records.get(state.selectedId):null;const visible=Object.values(state.rawByType).flat().filter(r=>shouldShow(r)&&sourceFor(r.type)?.show).slice(0,250);const counts={};for(const r of visible)counts[r.type]=(counts[r.type]||0)+1;return{selected,search:state.filter,layers:visibleLayerState(),counts,topRisk:visible.sort((a,b)=>(b.risk||0)-(a.risk||0)).slice(0,12).map(r=>({id:r.id,type:r.type,label:r.label,risk:r.risk,source:r.source,lat:r.lat,lon:r.lon})),note:'Only public-source records are shown. News incidents are sourced from published GNews, NewsAPI, or GDELT articles and use approximate place centroids only when a place is explicitly named. Aircraft, vessels, satellites, asteroids and webcams remain empty when providers are unavailable. Do not infer private officer locations, private camera feeds, or identities.'};}
function addAgentMessage(role,text){const box=document.getElementById('agentMessages');if(!box)return;const div=document.createElement('div');div.className=`agent-msg ${role}`;div.innerHTML=`<b>${role==='user'?'YOU':'GEMINI'}</b><p>${escapeHtml(text).replace(/\n/g,'<br>')}</p>`;box.appendChild(div);box.scrollTop=box.scrollHeight;}
async function askAgent(prompt){if(!prompt?.trim())return;addAgentMessage('user',prompt);const btn=document.getElementById('agentSend');btn.disabled=true;status('agentStatus','THINKING');try{const res=await fetch('/api/gemini',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt,context:agentContext(),history:state.agentHistory.slice(-6)})});const data=await res.json();if(!res.ok)throw new Error(data.error||'Gemini request failed');const answer=data.answer||'No response.';addAgentMessage('assistant',answer);state.agentHistory.push({role:'user',text:prompt},{role:'assistant',text:answer});if(data.searchQuery){const input=document.getElementById('searchInput');input.value=data.searchQuery;state.filter=data.searchQuery.toLowerCase();rerenderAll();addAgentMessage('assistant',`Applied search: ${data.searchQuery}`);}if(data.focusId&&state.records.has(data.focusId))selectRecord(data.focusId);status('agentStatus','GEMINI ONLINE');}catch(err){addAgentMessage('assistant',`Agent unavailable: ${err.message}`);status('agentStatus','ERROR',true);}finally{btn.disabled=false;}}
function setupAgent(){const input=document.getElementById('agentInput');document.getElementById('agentSend').onclick=()=>{const q=input.value.trim();input.value='';askAgent(q);};input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();document.getElementById('agentSend').click();}});document.querySelectorAll('[data-agent]').forEach(b=>b.onclick=()=>{const mode=b.dataset.agent;if(mode==='analyze')askAgent('Analyze the selected object and explain what is known, how fresh and precise it is, and which public sources can corroborate it.');else if(mode==='brief')askAgent('Give me a concise operational brief of the currently visible objects, highest-risk events, and source reliability.');else askAgent('Create the best advanced search query for the currently selected object or visible situation. Return a searchQuery that the app can apply.');});}

function setupSaleTag(){
 const tag=document.getElementById('saleTag');const anchor=document.querySelector('.brand-line');const offers=['🔥 100% OFF!!','⚡ 50% OFF','🎁 BOGO','💸 75% OFF','🛰 2-FOR-1 DATA FUSION','📡 FREE SENSOR UPGRADE','🧾 BUY 1 ONTOLOGY, GET 1 FREE','🚀 ZERO-DAY SHIPPING','🏷 ENTERPRISE CLEARANCE','🎯 3 MONTHS FREE','DOD CONTRACTS COMING SOON','YOUR DATA, NOW IN A GRAPH','ONTOLOGY SOLD SEPARATELY','NOW WITH 40% MORE SURVEILLANCE','ENTERPRISE PRICING: CLASSIFIED','FREE TRIAL — DEMOCRACY NOT INCLUDED','ASK YOUR PROCUREMENT OFFICER','WE FOUND YOUR DATA','FOUNDry AT HOME','MILITARY-GRADE SPREADSHEETS','NO SILOS, ONLY PANOPTICONS','AI-POWERED GOVERNMENT PAPERWORK','FOUNDry PRICE, GARAGE-SALE UX','YOUR TAX DOLLARS AT WORK','PROCUREMENT APPROVED*','ONTOLOGY AS A SERVICE','NOW INDEXING YOUR SPREADSHEETS','ENTERPRISE PANOPTICON STARTER PACK','FREE DEMO, SIX-FIGURE ONBOARDING','YOUR SILOS HAVE BEEN ACQUIRED','GOTHAM AT HOME','WE PUT THE AI IN LIABILITY','DATA INTEGRATION, DEMOCRACY OPTIONAL','ASK ABOUT OUR CLASSIFIED TIER','NO REFUNDS AFTER DEPLOYMENT','PUBLIC SECTOR BUNDLE','NOW WITH LESS OVERSIGHT'];let offerIndex=Math.floor(Math.random()*offers.length);tag.textContent=offers[offerIndex];const offerTimer=setInterval(()=>{if(!torn&&!dragging){offerIndex=(offerIndex+1)%offers.length;tag.classList.add('offer-swap');setTimeout(()=>{tag.textContent=offers[offerIndex];tag.classList.remove('offer-swap');target+=10;start();},180);}},8000);let angle=-10,velocity=0,target=-10,raf=0,dragging=false,torn=false,startX=0,startY=0,dx=0,dy=0;
 const animate=()=>{if(torn)return;velocity+=(target-angle)*.12;velocity*=.77;angle+=velocity;tag.style.transform=`translate(${dx}px,${dy}px) rotate(${angle}deg) scale(${1+Math.min(Math.abs(velocity)*.012,.08)})`;if(Math.abs(target-angle)>.03||Math.abs(velocity)>.03||dragging)raf=requestAnimationFrame(animate)};
 const start=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(animate)};
 const regenerate=()=>{torn=false;dragging=false;dx=0;dy=0;angle=-8;target=-8;velocity=0;tag.classList.remove('torn','falling');tag.style.opacity='1';tag.style.pointerEvents='auto';tag.style.transform='translate(0,0) rotate(-8deg)';start();};
 anchor.addEventListener('pointermove',e=>{if(torn||dragging)return;const r=tag.getBoundingClientRect();target=clamp(((e.clientX-(r.left+r.width/2))/210)*52,-48,48);start();});
 anchor.addEventListener('pointerleave',()=>{if(!torn&&!dragging){target=-8;start();}});
 tag.addEventListener('pointerdown',e=>{if(torn)return;dragging=true;startX=e.clientX-dx;startY=e.clientY-dy;tag.setPointerCapture(e.pointerId);tag.classList.add('grabbed');});
 tag.addEventListener('pointermove',e=>{if(!dragging||torn)return;dx=e.clientX-startX;dy=e.clientY-startY;angle=clamp(dx*.12,-55,55);tag.style.transform=`translate(${dx}px,${dy}px) rotate(${angle}deg) scale(1.04)`;if(Math.hypot(dx,dy)>135){dragging=false;torn=true;tag.classList.remove('grabbed');tag.classList.add('torn');tag.releasePointerCapture?.(e.pointerId);requestAnimationFrame(()=>{tag.classList.add('falling');tag.style.setProperty('--tear-x',`${dx}px`);tag.style.setProperty('--tear-y',`${dy}px`);});setTimeout(regenerate,3200);}});
 tag.addEventListener('pointerup',e=>{if(torn)return;dragging=false;tag.classList.remove('grabbed');dx=0;dy=0;target=-8;tag.releasePointerCapture?.(e.pointerId);start();});
 tag.addEventListener('pointercancel',()=>{if(!torn)regenerate();});start();
}
window.__PALANTIR__={
  search(query=''){const input=document.getElementById('searchInput');if(input){input.value=query;state.filter=String(query).trim().toLowerCase();rerenderAll();}},
  focus(id){if(state.records.has(id))selectRecord(id);},
  follow(id){const r=state.records.get(id);return r?startFollowing(r):false;},
  unfollow(){stopTracking();},
  context:agentContext,
  flyTo(lat,lon){safeCameraFlyTo({destination:C.Cartesian3.fromDegrees(Number(lon),Number(lat),2400),orientation:{heading:0,pitch:C.Math.toRadians(-52),roll:0},duration:1.35});},
  get viewer(){return state.viewer;}
};
init().catch(err=>{console.error(err);status('cesiumStatus','STARTUP ERROR',true);});
