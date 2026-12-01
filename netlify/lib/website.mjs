// Haalt teksten en video's rechtstreeks van hetalternatievegeluid.nl, zodat de app gelijk loopt met de website.
// Resultaten worden een dag bewaard in Netlify Blobs, zodat de website niet bij elk bezoek wordt opgevraagd.
import { getStore } from "@netlify/blobs";

const SITE = "https://www.hetalternatievegeluid.nl";
const store = () => getStore({ name: "website" });
const DAG = 864e5;

async function html(pad) {
  const r = await fetch(SITE + pad, { signal: AbortSignal.timeout(9000), headers: { "user-agent": "Mozilla/5.0 (HAG-app)" } });
  if (!r.ok) throw new Error(`Website gaf HTTP ${r.status}`);
  return r.text();
}
const ontsnap = t => t.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&([a-z]+);/gi, (m, n) => ({ euml: "ë", eacute: "é", iuml: "ï", ouml: "ö", uuml: "ü", egrave: "è", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", hellip: "…", ndash: "–", mdash: "—" })[n] || m);

async function metCache(sleutel, maak) {
  const oud = await store().get(sleutel, { type: "json" }).catch(() => null);
  if (oud && Date.now() - new Date(oud.tijd).getTime() < DAG) return oud;
  try { const nieuw = { ...(await maak()), tijd: new Date().toISOString() }; await store().setJSON(sleutel, nieuw); return nieuw; }
  catch (e) { if (oud) return oud; throw e; }
}

// De pagina "Informatie": koppen, alinea's en de foto van de maker.
export function leesInformatie() {
  return metCache("informatie", async () => {
    const h = await html("/informatie");
    const begin = h.search(/Wie ben ik/i);
    if (begin < 0) throw new Error("Tekst niet gevonden op de website.");
    let deel = h.slice(Math.max(0, h.lastIndexOf("<", begin - 1) - 400), begin + 40000);
    const eind = deel.search(/<footer|class="[^"]*jw-footer|jw-section-footer/i);
    if (eind > 0) deel = deel.slice(0, eind);
    const blokken = [];
    const re = /<(h[1-4]|p|li)\b[^>]*>([\s\S]*?)<\/\1>/gi; let m;
    while ((m = re.exec(deel))) {
      const tekst = ontsnap(m[2].replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "")).replace(/[ \t]+/g, " ").trim();
      if (!tekst || tekst.length < 2) continue;
      if (/^(Home|Contact|Socials|Video's|Informatie|APP)$/i.test(tekst)) continue;
      blokken.push({ soort: /^h/i.test(m[1]) ? "kop" : "alinea", tekst, vet: /<(strong|b)\b/i.test(m[2]) && m[2].replace(/<[^>]+>/g, "").trim().length === tekst.length });
      if (blokken.length > 40) break;
    }
    const startIdx = blokken.findIndex(b => /Wie ben ik/i.test(b.tekst));
    const tekst = blokken.slice(Math.max(0, startIdx));
    const fotos = [...h.matchAll(/https:\/\/primary\.jwwb\.nl\/public\/[^"'\s)]+?\.(?:jpe?g|png|webp)/gi)].map(x => x[0]).filter(u => !/844e39f8|logo/i.test(u));
    return { tekst, foto: fotos[0] || "", fotos: [...new Set(fotos)].slice(0, 4), bron: SITE + "/informatie" };
  });
}

// TikTok-video's die op de pagina "Video's" van de website staan.
export function leesSiteVideos() {
  return metCache("videos", async () => {
    const h = (await html("/video-s")).replace(/\\\//g, "/");
    const ids = [...new Set([...h.matchAll(/(?:tiktok\.com\/@[\w.-]+\/video\/|data-video-id=["']|tiktok\.com\/embed\/(?:v2\/)?|player\/v1\/)(\d{15,25})/gi)].map(x => x[1]))];
    const videos = [];
    for (const id of ids.slice(0, 20)) {
      const url = `https://www.tiktok.com/@hetalternatievegeluid/video/${id}`;
      const v = { id: "site-" + id, videoId: id, url, titel: "", thumbnail: "", bronWebsite: true, thumbTijd: new Date().toISOString() };
      try { const r = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`, { signal: AbortSignal.timeout(8000) }); if (r.ok) { const j = await r.json(); v.titel = j.title || ""; v.thumbnail = j.thumbnail_url || ""; v.auteur = j.author_name || ""; } } catch {}
      videos.push(v);
    }
    return { videos };
  });
}
