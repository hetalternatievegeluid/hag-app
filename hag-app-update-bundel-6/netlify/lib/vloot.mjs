// Marineschepen op de wereldbol. Amerikaanse vliegdekschepen en amfibische schepen worden automatisch afgeleid
// uit de wekelijkse USNI News Fleet and Marine Tracker. Andere schepen (bijv. Chinese, Russische, Franse)
// voegt de redactie handmatig toe via de beheerpagina, met bron en datum.
import { getStore } from "@netlify/blobs";

const store = () => getStore({ name: "conflicten", consistency: "strong" });
const FEED = "https://news.usni.org/category/fleet-tracker/feed";

export const REGIO = [
  ["Golf van Oman", 24.5, 58.6, /Gulf of Oman/i], ["Perzische Golf", 27.0, 51.0, /(Persian|Arabian) Gulf/i],
  ["Noordelijke Arabische Zee", 19.5, 63.0, /North(ern)? Arabian Sea/i], ["Arabische Zee", 15.5, 64.0, /Arabian Sea/i],
  ["Golf van Aden", 12.6, 47.5, /Gulf of Aden/i], ["Rode Zee", 20.0, 38.6, /Red Sea/i],
  ["Oostelijke Middellandse Zee", 33.8, 31.0, /Eastern Mediterranean/i], ["Middellandse Zee", 36.5, 17.0, /Mediterranean/i],
  ["Indische Oceaan", 2.0, 74.0, /Indian Ocean/i], ["Filipijnenzee", 18.0, 132.0, /Philippine Sea/i],
  ["Zuid-Chinese Zee", 13.5, 115.0, /South China Sea/i], ["Oost-Chinese Zee", 29.0, 125.5, /East China Sea/i],
  ["Japanse Zee", 40.0, 134.5, /Sea of Japan/i], ["Westelijke Grote Oceaan", 15.0, 146.0, /Western Pacific/i],
  ["Caribische Zee", 15.0, -72.0, /Caribbean/i], ["Noord-Atlantische Oceaan", 45.0, -38.0, /North Atlantic/i],
  ["Atlantische Oceaan", 33.0, -50.0, /Atlantic/i], ["Oostelijke Grote Oceaan", 15.0, -112.0, /Eastern Pacific/i],
  ["Oostzee", 57.0, 19.0, /Baltic/i], ["Noordzee", 56.0, 3.0, /North Sea/i], ["Zwarte Zee", 43.0, 34.0, /Black Sea/i],
  ["Yokosuka (Japan)", 35.29, 139.67, /Yokosuka/i], ["Sasebo (Japan)", 33.16, 129.72, /Sasebo/i], ["Bahrein", 26.2, 50.6, /Bahrain/i],
  ["Guam", 13.44, 144.66, /Guam/i], ["Souda (Kreta)", 35.49, 24.12, /Souda/i], ["Rota (Spanje)", 36.62, -6.33, /\bRota\b/i], ["Duqm (Oman)", 19.66, 57.7, /Duqm/i]
];
const THUISHAVEN = /(Norfolk|San Diego|Bremerton|Everett|Pearl Harbor|Mayport|Newport News|Puget Sound|in port in Virginia|homeport)/i;
const TYPE = { CVN: "Vliegdekschip", LHA: "Amfibisch aanvalsschip", LHD: "Amfibisch aanvalsschip" };

export const START = { bron: "USNI News Fleet and Marine Tracker, 16 nov 2026", url: "https://news.usni.org/2026/11/16/usni-news-fleet-and-marine-tracker-nov-16-2026", datum: "2026-11-16",
  schepen: [["USS George Washington (CVN-73)", "CVN", "Arabische Zee"], ["USS George H.W. Bush (CVN-77)", "CVN", "Arabische Zee"], ["USS Theodore Roosevelt (CVN-71)", "CVN", "Arabische Zee"],
    ["USS Boxer (LHD-4)", "LHD", "Indische Oceaan"], ["USS Makin Island (LHD-8)", "LHD", "Filipijnenzee"], ["USS Tripoli (LHA-7)", "LHA", "Sasebo (Japan)"]] };

const regioPos = naam => { const r = REGIO.find(x => x[0] === naam); return r ? { lat: r[1], lon: r[2] } : null; };
function maakSchip(naam, code, regio, bron, url, datum, auto) {
  const p = regioPos(regio); if (!p) return null;
  return { id: naam.replace(/\W+/g, "-").toLowerCase(), naam, marine: "Amerikaanse marine", land: "VS", type: TYPE[code] || "Marineschip", regio, ...p, bron, url, datum, auto };
}

export function parseUsni(tekst, bron, url, datum) {
  const schoon = tekst.replace(/<[^>]+>/g, " ").replace(/&#8217;|&rsquo;/g, "'").replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ");
  const zinnen = schoon.split(/(?<!\b[A-Z]\.)(?<!\b(?:Va|Calif|Wash|St|Lt|Cmdr|Adm|Capt|U\.S)\.)(?<=[.!?])\s+(?=[A-Z])/);
  const hullRe = /USS ([A-Z][A-Za-z.' ]+?) \((CVN|LHA|LHD)-(\d{1,2})\)/g;
  const namen = new Map(); // korte naam → volledige naam en type
  for (const z of zinnen) for (const m of z.matchAll(hullRe)) namen.set(m[1].trim(), { volledig: `USS ${m[1].trim()} (${m[2]}-${m[3]})`, code: m[2] });
  const uit = new Map();
  for (const z of zinnen) {
    if (THUISHAVEN.test(z) && !/deploy|operating|underway/i.test(z)) continue;
    const regio = REGIO.find(r => r[3].test(z)); if (!regio) continue;
    const gevonden = [...z.matchAll(hullRe)].map(m => m[1].trim());
    for (const [kort] of namen) if (!gevonden.includes(kort) && new RegExp(`\\b${kort.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} (Carrier Strike Group|Amphibious Ready Group|ARG|CSG)`).test(z)) gevonden.push(kort);
    for (const kort of gevonden) {
      if (uit.has(kort)) continue;
      const n = namen.get(kort); if (!n) continue;
      const s = maakSchip(n.volledig, n.code, regio[0], bron, url, datum, true); if (s) uit.set(kort, s);
    }
  }
  return [...uit.values()];
}

export async function verversVloot() {
  const r = await fetch(FEED, { signal: AbortSignal.timeout(12000), headers: { "user-agent": "Mozilla/5.0 (compatible; HAG-conflicten/1.0)" } });
  if (!r.ok) throw new Error(`USNI-feed HTTP ${r.status}`);
  const xml = await r.text();
  const item = (/<item>([\s\S]*?)<\/item>/.exec(xml) || [])[1] || "";
  const titel = (/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/.exec(item) || [])[1] || "USNI News Fleet Tracker";
  const url = (/<link>([\s\S]*?)<\/link>/.exec(item) || [])[1]?.trim() || FEED;
  const datum = new Date((/<pubDate>([\s\S]*?)<\/pubDate>/.exec(item) || [])[1] || Date.now()).toISOString().slice(0, 10);
  const inhoud = (/<content:encoded>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/content:encoded>/.exec(item) || [])[1] || "";
  const schepen = parseUsni(inhoud, titel.replace(/\s+/g, " ").trim(), url, datum);
  if (!schepen.length) throw new Error("Geen schepen herkend in de laatste Fleet Tracker");
  const data = { bijgewerkt: new Date().toISOString(), bron: titel, url, datum, schepen };
  await store().setJSON("vloot-auto", data);
  return data;
}

export async function leesVloot() {
  let auto = await store().get("vloot-auto", { type: "json" });
  if (!auto) auto = { bron: START.bron, url: START.url, datum: START.datum, schepen: START.schepen.map(([n, c, rg]) => maakSchip(n, c, rg, START.bron, START.url, START.datum, true)).filter(Boolean) };
  const handmatig = (await store().get("vloot-hand", { type: "json" })) || [];
  return { auto, handmatig, schepen: [...auto.schepen, ...handmatig] };
}
export async function bewaarHandmatig(lijst) { await store().setJSON("vloot-hand", lijst); }
export const conflictStore = store;
