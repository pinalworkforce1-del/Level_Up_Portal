import { catalog } from "./catalog.mjs";
const ALLOWED_ORIGINS = new Set([
  "https://pinalworkforce1-del.github.io",
  "https://start.levelupcareers.org",
  "https://levelupcareers.org",
  "https://www.levelupcareers.org",
  "https://coach.levelupcareers.org",
]);
export const TTL_SECONDS = 900;
export function normalizeEndpoint(value) {
  const u = new URL(value);
  if (u.protocol !== "https:" ||
      !/^[a-f0-9]{32}(?:\.(?:eu|us|fedramp))?\.r2\.cloudflarestorage\.com$/.test(u.hostname) ||
      u.port || u.username || u.password || u.search || u.hash ||
      !["/", "/levelup-media", "/levelup-media/"].includes(u.pathname)) {
    throw new Error("Invalid R2 endpoint");
  }
  return u.origin;
}
export function mediaObjectUrl(endpoint, key) {
  // Only server-owned keys from catalog may be passed here, never client paths.
  return new URL("/levelup-media/" + key.split("/").map(encodeURIComponent).join("/"), endpoint);
}
export async function handleMediaRequest(req, deps) {
  const origin = req.headers.get("origin");
  const headers = {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "vary": "Origin",
    "x-content-type-options": "nosniff",
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers["access-control-allow-origin"] = origin;
    headers["access-control-allow-methods"] = "POST, OPTIONS";
    headers["access-control-allow-headers"] = "authorization, apikey, content-type, x-client-info";
    headers["access-control-max-age"] = "600";
  }
  const json = (status, data) => new Response(JSON.stringify(data), { status, headers });
  if (origin && !ALLOWED_ORIGINS.has(origin)) return json(403, {error:"origin_not_allowed"});
  if (req.method === "OPTIONS") return new Response(null, {status:204, headers});
  if (req.method !== "POST") return json(405,{error:"method_not_allowed"});
  const auth = req.headers.get("authorization") || "";
  if (!/^Bearer [^\s]+$/i.test(auth)) return json(401,{error:"authentication_required"});
  let user;
  try { user=await deps.authenticate(auth); } catch { return json(503,{error:"authentication_unavailable"}); }
  if (!user?.id || user.is_anonymous === true) return json(401,{error:"authentication_required"});
  // Reject unexpected inputs before signing anything.
  let body;
  try {
    const input = await req.text();
    if (input.length > 512) return json(413,{error:"request_too_large"});
    body=JSON.parse(input);
  } catch { return json(400,{error:"invalid_request"}); }
  if (!body || typeof body !== "object" || Array.isArray(body) ||
      Object.keys(body).some(k=>k!=="lessonId") ||
      typeof body.lessonId!=="string" ||
      !Object.hasOwn(catalog,body.lessonId)) return json(400,{error:"unknown_lesson"});
  const item = catalog[body.lessonId];
  try {
    // Verify the primary media can actually be read using the configured R2 keys.
    // The check never returns credentials or signed diagnostic URLs.
    const requiredKeys = [item.video,item.captions,item.image,...Object.values(item.contextImages)];
    const checks = await Promise.all(requiredKeys.map(key=>deps.exists(key)));
    if (checks.some(ok=>!ok)) return json(502,{error:"media_unavailable",missing:requiredKeys.filter((_,i)=>!checks[i])});
    const groups = Object.entries(item.contextImages);
    const [videoUrl,captionsUrl,imageUrl,...context] = await Promise.all([
      deps.sign(item.video),deps.sign(item.captions),
      item.image ? deps.sign(item.image) : Promise.resolve(null),
      ...groups.map(([,key])=>deps.sign(key)),
    ]);
    return json(200,{
      lessonId:body.lessonId, videoUrl,captionsUrl,imageUrl,
      contextImages:Object.fromEntries(groups.map(([name],i)=>[name,context[i]])),
      expiresIn:TTL_SECONDS,
      expiresAt:new Date((deps.now?.()??Date.now())+TTL_SECONDS*1000).toISOString(),
    });
  } catch { return json(503,{error:"media_unavailable"}); }
}


