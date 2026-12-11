// Openbaar: de app meldt hier anoniem een bezoek, een opening vanaf het beginscherm of een gelezen artikel.
import { json } from "../lib/flitsen.mjs";
import { registreer, SOORTEN } from "../lib/statistiek.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ fout: "Niet toegestaan" }, 405);
  let b;
  try { b = await req.json(); } catch { return json({ fout: "Ongeldig verzoek" }, 400); }
  if (!SOORTEN.includes(b?.soort)) return json({ fout: "Onbekend" }, 400);
  const bron = /^[a-z0-9-]{1,24}$/.test(b.bron || "") ? b.bron : "direct";
  const id = String(b.id || "").replace(/[^\w-]/g, "").slice(0, 40);
  if (b.soort === "artikel" && !id) return json({ fout: "Geen artikel" }, 400);
  try { await registreer({ soort: b.soort, nieuw: !!b.nieuw, bron, id }); } catch (e) { console.warn("Teller: " + e.message); }
  return json({ ok: true });
};

export const config = { path: "/api/teller" };
