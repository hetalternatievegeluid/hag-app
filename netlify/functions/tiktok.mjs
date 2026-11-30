// Openbaar: /api/tiktok → de video's die de redactie heeft toegevoegd.
import { verversThumbnails } from "../lib/tiktok.mjs";
export default async () => Response.json({ videos: await verversThumbnails() }, { headers: { "cache-control": "public, max-age=300", "netlify-cdn-cache-control": "public, s-maxage=1800, stale-while-revalidate=3600" } });
export const config = { path: "/api/tiktok" };
