// Openbaar: /api/informatie → de tekst en foto van de pagina "Informatie" op de website.
import { leesInformatie } from "../lib/website.mjs";
export default async () => {
  try { return Response.json(await leesInformatie(), { headers: { "cache-control": "public, max-age=3600", "netlify-cdn-cache-control": "public, s-maxage=43200, stale-while-revalidate=86400" } }); }
  catch (e) { return Response.json({ fout: e.message, tekst: [], foto: "" }, { status: 200, headers: { "cache-control": "public, max-age=600" } }); }
};
export const config = { path: "/api/informatie" };
