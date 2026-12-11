// Anonieme bezoekersstatistiek: alleen tellers per dag, geen IP-adressen, cookies of profielen.
import { getStore } from "@netlify/blobs";

const store = () => getStore({ name: "statistiek", consistency: "strong" });
const dagSleutel = d => `dag/${d}`;
const vandaag = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });
export const SOORTEN = ["bezoek", "beginscherm", "installatie", "artikel"];

const leeg = () => ({ bezoekers: 0, nieuw: 0, beginscherm: 0, installaties: 0, artikelweergaven: 0, bronnen: {}, artikelen: {} });
const telOp = (obj, sleutel, max) => {
  if (!(sleutel in obj) && Object.keys(obj).length >= max) sleutel = "overig";
  obj[sleutel] = (obj[sleutel] || 0) + 1;
};

export async function registreer({ soort, nieuw, bron, id }) {
  const k = dagSleutel(vandaag());
  const d = (await store().get(k, { type: "json" })) || leeg();
  if (soort === "bezoek") {
    d.bezoekers++;
    if (nieuw) d.nieuw++;
    telOp(d.bronnen, bron || "direct", 30);
  } else if (soort === "beginscherm") d.beginscherm++;
  else if (soort === "installatie") d.installaties++;
  else if (soort === "artikel") { d.artikelweergaven++; telOp(d.artikelen, id, 500); }
  await store().setJSON(k, d);
}

export async function overzicht(aantalDagen = 30) {
  const dagen = [];
  const nu = Date.now();
  for (let i = aantalDagen - 1; i >= 0; i--) dagen.push(new Date(nu - i * 864e5).toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" }));
  const data = await Promise.all(dagen.map(d => store().get(dagSleutel(d), { type: "json" })));
  const totaal = leeg();
  const perDag = dagen.map((d, i) => {
    const x = data[i] || leeg();
    for (const v of ["bezoekers", "nieuw", "beginscherm", "installaties", "artikelweergaven"]) totaal[v] += x[v] || 0;
    for (const [b, n] of Object.entries(x.bronnen || {})) totaal.bronnen[b] = (totaal.bronnen[b] || 0) + n;
    for (const [a, n] of Object.entries(x.artikelen || {})) totaal.artikelen[a] = (totaal.artikelen[a] || 0) + n;
    return { dag: d, bezoekers: x.bezoekers || 0, beginscherm: x.beginscherm || 0 };
  });
  return { dagen: aantalDagen, totaal, perDag };
}
