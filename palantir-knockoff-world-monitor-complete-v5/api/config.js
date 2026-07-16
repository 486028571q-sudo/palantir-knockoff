export default function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    cesiumToken: process.env.CESIUM_ION_TOKEN || "",
    aisstreamKey: process.env.AISSTREAM_API_KEY || "",
    mapTilerKey: process.env.MAPTILER_API_KEY || "",
    webcamsEnabled: Boolean(process.env.WINDY_WEBCAMS_API_KEY),
    geminiEnabled: Boolean(process.env.GEMINI_API_KEY),
    nasaEnabled: Boolean(process.env.NASA_API_KEY),
    weatherEnabled: Boolean(process.env.OPENWEATHER_API_KEY),
    openWeatherKey: process.env.OPENWEATHER_API_KEY || "",
    gnewsEnabled: Boolean(process.env.GNEWS_API_KEY),
    newsApiEnabled: Boolean(process.env.NEWS_API_KEY),
    geminiModel: "gemini-3.5-flash",
    googleMapsKey: process.env.GOOGLE_MAPS_API_KEY || "",
    googleMapsEnabled: Boolean(process.env.GOOGLE_MAPS_API_KEY),
    googlePhotorealisticKey: "",
    googlePhotorealisticEnabled: false
  });
}
