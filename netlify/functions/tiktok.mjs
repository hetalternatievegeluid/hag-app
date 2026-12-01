// Openbaar: /api/tiktok → de video's die de redactie heeft toegevoegd, aangevuld met de video's van de pagina "Video's" op de website.
import { verversThumbnails } from "../lib/tiktok.mjs";
import { leesSiteVideos } from "../lib/website.mjs";
export default async () => {
  const eigen = await verversThumbnails();
  let site = [];
  try { site = (await leesSiteVideos()).videos; } catch {}
  const bekend = new Set(eigen.map(v => v.videoId));
  const videos = [...eigen, ...site.filter(v => !bekend.has(v.videoId))];
  return Response.json({ videos }, { headers: { "cache-control": "public, max-age=300", "netlify-cdn-cache-control": "public, s-maxage=1800, stale-while-revalidate=3600" } });
};
export const config = { path: "/api/tiktok" };
