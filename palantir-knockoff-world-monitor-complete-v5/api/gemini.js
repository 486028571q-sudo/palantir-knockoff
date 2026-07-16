const MODELS = ["gemini-3.5-flash", "gemini-flash-latest", "gemini-2.5-flash"];
function json(res, status, body) {
  res.status(status).setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}
function extractJson(text) {
  const clean = String(text || "").replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  try { return JSON.parse(clean); } catch {}
  const match = clean.match(/\{[\s\S]*\}/);
  if (match) try { return JSON.parse(match[0]); } catch {}
  return { answer: clean || "No response.", searchQuery: "", focusId: "" };
}
export default async function handler(req, res) {
  if (req.method !== "POST") return json(res, 405, { error: "Method not allowed" });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return json(res, 503, { error: "GEMINI_API_KEY is not configured in Vercel." });
  let body = {};
  try { body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {}); }
  catch { return json(res, 400, { error: "Invalid JSON request body." }); }
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt) return json(res, 400, { error: "Prompt required" });
  const system = "You are a concise geospatial intelligence assistant. Be factual and explicit about source reliability. Never describe delayed, archival, simulated, or unverified data as live. Do not identify or precisely track private people or individual law-enforcement officers. Return JSON with answer, searchQuery, and focusId.";
  const contents = [
    ...(Array.isArray(body.history) ? body.history.slice(-6).map(x => ({ role: x.role === "assistant" ? "model" : "user", parts: [{ text: String(x.text || "").slice(0, 2500) }] })) : []),
    { role: "user", parts: [{ text: `Application context:\n${JSON.stringify(body.context || {}).slice(0, 30000)}\n\nUser request:\n${prompt.slice(0, 8000)}` }] }
  ];
  const failures = [];
  for (const model of MODELS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents,
          generationConfig: { temperature: 0.2, responseMimeType: "application/json", maxOutputTokens: 4096 }
        }),
        signal: controller.signal
      });
      const raw = await response.text();
      let data = {}; try { data = JSON.parse(raw); } catch { data = { raw }; }
      if (!response.ok) {
        failures.push({ model, status: response.status, error: data?.error?.message || raw.slice(0, 300) });
        continue;
      }
      const text = data?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "";
      const parsed = extractJson(text);
      return json(res, 200, {
        answer: String(parsed.answer || text || "No response."),
        searchQuery: String(parsed.searchQuery || ""),
        focusId: String(parsed.focusId || ""),
        model
      });
    } catch (error) {
      failures.push({ model, error: error?.name === "AbortError" ? "Timed out" : (error?.message || "Server error") });
    } finally { clearTimeout(timer); }
  }
  return json(res, 502, { error: "Gemini could not complete the request.", details: failures });
}
