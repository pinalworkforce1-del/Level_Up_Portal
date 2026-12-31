// Private Level Up R2 media broker. Keep JWT verification enabled on deployment.
import { AwsClient } from "npm:aws4fetch@1.0.20";
import { handleMediaRequest, mediaObjectUrl, normalizeEndpoint, TTL_SECONDS } from "./handler.mjs";

const get = (key: string) => Deno.env.get(key)?.trim() || "";
async function authenticate(authorization: string) {
  const supabaseUrl = get("SUPABASE_URL");
  const apikey = get("SUPABASE_ANON_KEY");
  if (!supabaseUrl || !apikey) throw new Error("Auth configuration missing");
  const response = await fetch(supabaseUrl + "/auth/v1/user", {
    headers: { apikey, authorization },
    signal: AbortSignal.timeout(8000),
  });
  if (response.status === 401 || response.status === 403 || response.status === 400) return null;
  if (!response.ok) throw new Error("Auth unavailable");
  return await response.json();
}
function r2() {
  const endpoint = normalizeEndpoint(get("LEVELUP_R2_ENDPOINT"));
  const accessKeyId = get("LEVELUP_R2_ACCESS_KEY_ID");
  const secretAccessKey = get("LEVELUP_R2_SECRET_ACCESS_KEY");
  if (!accessKeyId || !secretAccessKey) throw new Error("Missing R2 configuration");
  return {endpoint, client:new AwsClient({accessKeyId,secretAccessKey,service:"s3",region:"auto",retries:0})};
}
Deno.serve((req: Request) => {
  let instance: ReturnType<typeof r2> | undefined;
  const client = () => instance ??= r2();
  return handleMediaRequest(req, {
    authenticate,
    async exists(key: string) {
      const {endpoint,client:aws}=client();
      const request=await aws.sign(mediaObjectUrl(endpoint,key).toString(),{method:"HEAD"});
      const response=await fetch(request,{signal:AbortSignal.timeout(10000)});
      if (!response.ok) console.warn("R2 object HEAD failed", response.status);
      return response.ok;
    },
    async sign(key: string) {
      const {endpoint,client:aws}=client();
      const u=mediaObjectUrl(endpoint,key);
      u.searchParams.set("X-Amz-Expires",String(TTL_SECONDS));
      return (await aws.sign(u.toString(),{method:"GET",aws:{signQuery:true}})).url;
    }
  });
});

