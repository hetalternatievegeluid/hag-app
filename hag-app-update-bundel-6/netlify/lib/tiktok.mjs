// TikTok-video's die de redactie toevoegt. Titel en voorbeeldafbeelding komen van TikToks openbare oEmbed-dienst.
// TikTok-afbeeldingen verlopen na enkele dagen, daarom wordt de afbeelding regelmatig ververst.
import { db, schoon, nieuwId } from "./flitsen.mjs";

const vidId = url => (/\/video\/(\d{8,25})/.exec(url || "") || [])[1] || null;
async function volledigeUrl(url) {
  if (vidId(url)) return url;
  if (!/^https:\/\/(vm|vt|www)\.tiktok\.com\//i.test(url || "")) throw new Error("Dit is geen geldige TikTok-link.");
  const r = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(8000), headers: { "user-agent": "Mozilla/5.0" } });
  if (!vidId(r.url)) throw new Error("Kon de link niet herleiden naar een TikTok-video.");
  return r.url.split("?")[0];
}
async function oembed(url) {
  const r = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error(`TikTok gaf HTTP ${r.status}`);
  return r.json();
}
export async function haalVideo(link) {
  const url = await volledigeUrl(String(link || "").trim());
  const id = vidId(url);
  const basis = { url, videoId: id, titel: "", auteur: "", thumbnail: "" };
  try { const j = await oembed(url); Object.assign(basis, { titel: j.title || "", auteur: j.author_name || "", thumbnail: j.thumbnail_url || "", opgehaald: true }); }
  catch (e) { basis.opgehaald = false; basis.melding = "De titel kon niet automatisch worden opgehaald. Vul hem zelf in."; }
  return basis;
}
export async function leesVideos() { return (await db().get("tiktok", { type: "json" })) || []; }
export async function bewaarVideo(b) {
  const url = await volledigeUrl(String(b.url || "")), id = vidId(url);
  const lijst = await leesVideos();
  const item = lijst.find(x => x.videoId === id) || { id: nieuwId(), toegevoegd: new Date().toISOString() };
  Object.assign(item, { url, videoId: id, titel: schoon(b.titel, 300), omschrijving: schoon(b.omschrijving, 600), auteur: schoon(b.auteur, 80),
    thumbnail: String(b.thumbnail || item.thumbnail || "").startsWith("https://") ? String(b.thumbnail || item.thumbnail) : "", thumbTijd: new Date().toISOString(),
    sectie: schoon(b.sectie, 40), datum: schoon(b.datum, 20) || new Date().toISOString().slice(0, 10) });
  if (!lijst.includes(item)) lijst.unshift(item);
  await db().setJSON("tiktok", lijst.slice(0, 300));
  return item;
}
export async function verwijderVideo(id) { await db().setJSON("tiktok", (await leesVideos()).filter(x => x.id !== id)); }
// Verlopen voorbeeldafbeeldingen verversen (maximaal 12 per keer, alleen als ze ouder zijn dan 20 uur).
export async function verversThumbnails() {
  const lijst = await leesVideos(); let n = 0;
  for (const v of lijst) {
    if (n >= 12) break;
    if (v.thumbTijd && Date.now() - new Date(v.thumbTijd).getTime() < 20 * 36e5) continue;
    try { const j = await oembed(v.url); if (j.thumbnail_url) v.thumbnail = j.thumbnail_url; v.thumbTijd = new Date().toISOString(); n++; } catch {}
  }
  if (n) await db().setJSON("tiktok", lijst);
  return lijst;
}
