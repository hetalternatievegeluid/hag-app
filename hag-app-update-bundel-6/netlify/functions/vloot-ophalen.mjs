// Elke dag om 07:20 (UTC): de nieuwste USNI Fleet Tracker inlezen voor de posities van Amerikaanse vliegdekschepen.
import { verversVloot } from "../lib/vloot.mjs";
export default async () => {
  try { const d = await verversVloot(); console.log(`Vloot: ${d.schepen.length} schepen uit "${d.bron}".`); }
  catch (e) { console.warn("Vloot niet bijgewerkt: " + e.message); }
};
export const config = { schedule: "20 7 * * *" };
