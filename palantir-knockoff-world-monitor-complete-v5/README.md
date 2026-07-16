# Palantir Knockoff — Multi-Source Geospatial Monitor

A Vite + SolidJS + CesiumJS world-monitor dashboard for Vercel. This build keeps the existing aircraft, AIS vessels, vehicles, CCTV/public-camera discovery, public-safety and bodycam-release references, NASA/JPL space layers, Gemini agent, EXIF workflow, collapsible panels, 3D buildings, and external-source previews.

## Added in this build

- MapTiler satellite and streets imagery buttons
- OpenWeather precipitation radar overlay
- On-demand local weather cards for every selected map object
- Multi-source article aggregation: GNews, NewsAPI, then GDELT fallback
- Existing Windy Webcams v3 integration
- Gemini 3.5 Flash server route
- Public-registry-only npm lock/install configuration for Vercel
- Existing request-render mode, entity clustering, lazy EXIF loading, and cached assets

## Required Vercel variables

Add the keys you have under **Project → Settings → Environment Variables**:

```text
CESIUM_ION_TOKEN
AISSTREAM_API_KEY
WINDY_WEBCAMS_API_KEY
GEMINI_API_KEY
NASA_API_KEY
MAPTILER_API_KEY
OPENWEATHER_API_KEY
GNEWS_API_KEY
NEWS_API_KEY
```

No Bing Maps, Sentinel Hub, or Mapbox key is required by this build.

`MAPTILER_API_KEY` and the OpenWeather map-tile token are used by browser tile requests. Restrict those keys to your deployed Vercel domains in the providers' dashboards where supported. All Gemini, NASA, GNews, NewsAPI, Windy lookup, JPL, OpenSky, and article-preview calls use Vercel server routes where applicable.

## Vercel settings

```text
Framework Preset: Vite
Install Command: npm ci --registry=https://registry.npmjs.org/
Build Command: npm run build
Output Directory: dist
Node.js: 20.x or 22.x
```

Redeploy without the old build cache after changing environment variables.

## Local validation

```bash
npm ci --registry=https://registry.npmjs.org/
npm run typecheck
npm run build
```

The included build passed all three commands.

## Data caveats

Public APIs can be delayed, rate-limited, incomplete, or temporarily unavailable. Synthetic fallback records are labeled. Public-safety nodes are not precise real-time officer locations. Camera and publisher pages may refuse iframe embedding; the dashboard uses reader previews and alternate-source search where possible.


## Optional Google Maps aerial preview
Set `GOOGLE_MAPS_API_KEY` to enable an in-app Google Maps JavaScript satellite/aerial preview centered on the current Cesium camera. This works with a Maps JavaScript API key and provides tilt/45-degree imagery where Google makes it available. It does **not** unlock Google Photorealistic 3D Tiles; those require the separate Google Map Tiles API. The main globe continues to use Cesium OSM Buildings.

## Complete free 3D stack

This build uses CesiumJS, Cesium World Terrain, Cesium OSM Buildings, MapTiler imagery, NASA GIBS city lights, and optional MapLibre-compatible public sources without requiring Google Map Tiles, Mapbox, Bing Maps, or Sentinel Hub.

Aircraft, vessels, asteroids, and satellites use public/live sources only. They remain empty when their providers are unavailable rather than generating synthetic fallback tracks. Satellite positions are calculated in the browser from public CelesTrak TLE data using satellite.js.

## Reliability fixes in this build

- Follow Target now uses a dedicated Cesium camera lock that recomputes the camera transform on every rendered frame. Unfollow releases the transform and restores normal controls.
- Ask Gemini tries `gemini-3.5-flash`, then official Flash aliases as compatibility fallbacks, and returns upstream errors visibly instead of failing silently.
- Satellite positions are calculated from current CelesTrak TLE/GP data with satellite.js. No synthetic satellite records are created.
- NASA NeoWs and JPL close-approach asteroid records are real. They are not assigned invented Earth latitude/longitude values. Records without a verified spatial ephemeris remain searchable and inspectable but are not placed as fake globe markers.
- Aircraft and vessels stay empty when OpenSky/ADSB or AISStream are unavailable; no simulated plane or ship fallback is generated.

For Gemini, set `GEMINI_API_KEY` for Production, Preview, and Development in Vercel, then redeploy without reusing the previous build cache.

## Planetary and live-camera upgrade

This build removes synthetic aircraft, vessels, satellites, asteroids, cars, ALPR nodes, generic CCTV nodes, and synthetic public-safety activity. Layers remain empty when a public provider is unavailable.

Planet modes now include Earth, Orbit, Moon, Mars, Mercury, Venus, Ceres, Vesta, Titan, Europa, Ganymede, Callisto, Io, Phobos, Bennu, and Ryugu. Verified landing, impact, touchdown, rover, and flyby-reference sites are filtered to the selected body. The **OPEN DETAILED NASA TREK** control opens the corresponding official NASA Solar System Trek viewer for high-resolution layers and tools.

Windy Webcams v3 is loaded as a global public-camera layer. When `player.live` is available, the in-app viewer opens the live player. Otherwise, the record is explicitly labeled as a snapshot or timelapse. HLS streams (`.m3u8`) are supported through Hls.js.

Publisher iframe restrictions (`X-Frame-Options` and CSP `frame-ancestors`) cannot be overridden by an application. The media viewer therefore uses iframe playback where allowed and retains server-side reader previews and alternate-source search when embedding is blocked.

## Complete v4 fixes

- The rotating sale tag now includes all approved discount offers and parody phrases discussed in the project conversation.
- Reader mode now has an independently scrollable article pane and requests a longer public excerpt from the server-side preview endpoint.
- The CCTV grid prioritizes live Windy webcam players. Compatible HLS/video streams play directly; embeddable live players use iframes; snapshots are shown only when a live player is unavailable.
- CCTV cards open the full in-app media viewer and select the corresponding map record.


## Complete v5 fixes

- Rebuilt both sidebars as robust edge drawers. Their collapsed state persists across reloads, and the Cesium canvas resizes after either panel opens or closes.
- Updated the primary MapTiler satellite source to the current `satellite-v4` map and added MapTiler quantized-mesh terrain v2 with automatic fallback to Cesium World Terrain.
- Added an optional Google Maps JavaScript aerial preview button for the demo key already available to the project.
- Kept Cesium OSM Buildings as the free global building source and tuned its dynamic level-of-detail settings for better detail without excessive memory use.
- Corrected Earth-mode imagery restoration so selected base maps and overlays do not become stale after visiting planetary modes.
- Added null-safe button wiring and a viewer resize hook to reduce inactive controls and layout glitches.
- Production build, TypeScript checks, and server/client JavaScript syntax checks passed.
