// Conflicten voor de wereldbol: vaste beschrijving uit config, actuele stand van de redactie, schepen en laatste nieuws.
import config from "../../config/conflicten.json";
import { leesNieuws } from "./nieuws.mjs";
import { leesVloot, conflictStore } from "./vloot.mjs";

const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export async function leesOverrides() { return (await conflictStore().get("stand", { type: "json" })) || {}; }
export async function bewaarOverride(id, data) {
  const o = await leesOverrides();
  if (!config.conflicten.some(c => c.id === id)) throw new Error("Onbekend conflict");
  o[id] = { ...(o[id] || {}), ...data, bijgewerkt: new Date().toISOString() };
  await conflictStore().setJSON("stand", o);
  return o[id];
}
export async function leesConflicten() {
  const [over, vloot, nieuws] = await Promise.all([leesOverrides(), leesVloot(), leesNieuws().catch(() => null)]);
  const grens = Date.now() - 72 * 36e5;
  const berichten = (nieuws?.berichten || []).filter(b => new Date(b.tijd).getTime() > grens);
  const conflicten = config.conflicten.map(c => {
    const o = over[c.id] || {};
    const re = new RegExp(`(^|[^\\p{L}])(${c.trefwoorden.map(escRe).join("|")})`, "iu");
    const gezien = new Set();
    const laatste = berichten.filter(b => re.test(" " + b.titel + " ")).filter(b => { const k = b.titel.slice(0, 50); if (gezien.has(k)) return false; gezien.add(k); return true; })
      .slice(0, 5).map(({ bron, label, staat, perspectief, titel, url, tijd }) => ({ bron, label, staat, perspectief, titel, url, tijd }));
    return { ...c, status: o.status || c.status, stand: o.stand || c.stand, standDatum: o.stand ? new Date(o.bijgewerkt).toISOString().slice(0, 10) : c.standDatum, standRedactie: !!o.stand, laatste };
  });
  return { bijgewerkt: new Date().toISOString(), statussen: config.statussen, continenten: config.continenten, conflicten, vloot };
}
