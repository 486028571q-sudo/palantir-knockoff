async function getText(url, timeout = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { signal: controller.signal, headers: { "User-Agent": "Palantir-World-Monitor/5.0" } });
    if (!response.ok) throw new Error(`CelesTrak HTTP ${response.status}`);
    return await response.text();
  } finally { clearTimeout(timer); }
}
function parseTle(text) {
  const lines = text.split(/\r?\n/).map(x => x.trim()).filter(Boolean), rows = [];
  for (let i = 0; i + 2 < lines.length; i++) {
    if (!lines[i + 1].startsWith("1 ") || !lines[i + 2].startsWith("2 ")) continue;
    const line1 = lines[i + 1], line2 = lines[i + 2];
    rows.push({ name: lines[i], line1, line2, noradId: line1.slice(2, 7).trim(), classification: line1.slice(7, 8) });
    i += 2;
  }
  return rows;
}
export default async function handler(req, res) {
  try {
    const groups = ["stations", "active", "visual", "weather", "starlink"];
    const results = await Promise.allSettled(groups.map(group => getText(`https://celestrak.org/NORAD/elements/gp.php?GROUP=${group}&FORMAT=tle`)));
    const map = new Map();
    for (const result of results) if (result.status === "fulfilled") for (const row of parseTle(result.value)) map.set(row.noradId || row.name, row);
    const rows = [...map.values()].slice(0, 1200);
    res.setHeader("Cache-Control", "s-maxage=90, stale-while-revalidate=300");
    res.status(rows.length ? 200 : 503).json({ rows, source: "CelesTrak public GP data" });
  } catch (error) {
    res.status(502).json({ error: error?.message || "CelesTrak unavailable", rows: [] });
  }
}
