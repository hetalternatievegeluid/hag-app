// Openbaar: /api/conflicten → conflicten, schepen en laatste nieuws per conflict.
import { leesConflicten } from "../lib/conflicten.mjs";
export default async () => Response.json(await leesConflicten(), { headers: { "cache-control": "public, max-age=300", "netlify-cdn-cache-control": "public, s-maxage=900, stale-while-revalidate=1800" } });
export const config = { path: "/api/conflicten" };
