# Private Level Up media links

This Edge Function issues 15-minute GET-only URLs for the known Resume District Classic lesson assets. Run `node --test handler.test.mjs` to check input validation, authorization gates, and URL scope. Keep Supabase JWT verification enabled; the function also verifies the authenticated user through Supabase Auth and rejects anonymous users. No database writes are performed.

Required Edge Function secrets (values must not be committed): LEVELUP_R2_ENDPOINT, LEVELUP_R2_ACCESS_KEY_ID, LEVELUP_R2_SECRET_ACCESS_KEY. Cloudflare credentials must be Object Read only, restricted to the levelup-media bucket. R2 public access stays disabled.

POST with an authenticated user JWT and publishable project API key: `{"lessonId":"RD_01"}`. The response contains videoUrl, captionsUrl, imageUrl, contextImages, expiresIn and expiresAt. The signed URLs are bearer links, not DRM; do not log or persist them. Use no-store, request only the active lesson, refresh before expiration, and use crossorigin="anonymous" for the video and English VTT track. No media request or playback is required for lesson completion.

Add a bucket CORS rule permitting GET/HEAD and Range from the Level Up frontend origins. Auth and bucket access are separate: CORS is not authorization. End-to-end authenticated media and seeking tests are required before linking the live module. Version 1 was deployed with JWT verification enabled; unauthenticated POST returned 401 and approved-origin OPTIONS returned 204. No live module or existing progress records were changed.
