// Video publishers for the social workflow: YouTube (Shorts) and TikTok. Each takes a video
// already downloaded from a public URL (an mp4 served from the site), uploads it, and returns
// the platform's id. They run only for posts approved on /admin/ (see scripts/social-publish.mjs).
// Credentials are repository secrets and never leave GitHub:
//   YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET, YOUTUBE_REFRESH_TOKEN_<SITE>
//   TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET, TIKTOK_REFRESH_TOKEN_<SITE>
// Base URLs can be overridden for tests (YOUTUBE_API_BASE, GOOGLE_TOKEN_URL, TIKTOK_API_BASE).

const YT_UPLOAD = process.env.YOUTUBE_API_BASE || "https://www.googleapis.com";
const GOOGLE_TOKEN = process.env.GOOGLE_TOKEN_URL || "https://oauth2.googleapis.com/token";
const TT = process.env.TIKTOK_API_BASE || "https://open.tiktokapis.com";
export const TIKTOK_MAX_BYTES = 64 * 1024 * 1024; // one chunk; larger files would need chunked upload

async function json(res, what) {
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${what} answered ${res.status}: ${JSON.stringify(body.error ?? body).slice(0, 300)}`);
  return body;
}

export async function downloadVideo(url, maxBytes = Infinity) {
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok) throw new Error(`could not download ${url} (${res.status})`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > maxBytes) throw new Error(`${url} is ${buf.length} bytes; the limit here is ${maxBytes}`);
  const type = res.headers.get("content-type");
  return { buf, type: type?.startsWith("video/") ? type : "video/mp4" };
}

/** Uploads a video to the YouTube channel the refresh token belongs to. Returns the video id. */
export async function postToYouTube({ clientId, clientSecret, refreshToken, title, description, video, privacy = "public" }) {
  const tok = await json(await fetch(GOOGLE_TOKEN, {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: refreshToken, grant_type: "refresh_token" }),
  }), "Google token refresh");
  const meta = { snippet: { title: title.slice(0, 100), description: description.slice(0, 5000), categoryId: "25" }, status: { privacyStatus: privacy, selfDeclaredMadeForKids: false } };
  const init = await fetch(`${YT_UPLOAD}/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status`, {
    method: "POST",
    headers: { Authorization: `Bearer ${tok.access_token}`, "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": video.type, "X-Upload-Content-Length": String(video.buf.length) },
    body: JSON.stringify(meta),
  });
  if (!init.ok) throw new Error(`YouTube upload start answered ${init.status}: ${(await init.text()).slice(0, 300)}`);
  const loc = init.headers.get("location");
  if (!loc) throw new Error("YouTube gave no upload address");
  const done = await json(await fetch(loc, { method: "PUT", headers: { "Content-Type": video.type, "Content-Length": String(video.buf.length) }, body: video.buf }), "YouTube upload");
  if (!done.id) throw new Error("YouTube upload finished without a video id");
  return done.id;
}

/** Posts a video to the TikTok account the refresh token belongs to. Returns the publish id.
 *  privacy defaults to SELF_ONLY because TikTok only allows public posts after the app passes its audit. */
export async function postToTikTok({ clientKey, clientSecret, refreshToken, title, video, privacy = "SELF_ONLY", onNewRefreshToken }) {
  if (video.buf.length > TIKTOK_MAX_BYTES) throw new Error("video is over 64 MB; chunked upload is not built");
  const tok = await json(await fetch(`${TT}/v2/oauth/token/`, {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_key: clientKey, client_secret: clientSecret, grant_type: "refresh_token", refresh_token: refreshToken }),
  }), "TikTok token refresh");
  if (!tok.access_token) throw new Error(`TikTok token refresh: ${JSON.stringify(tok).slice(0, 200)}`);
  if (tok.refresh_token && tok.refresh_token !== refreshToken) onNewRefreshToken?.(tok.refresh_token);
  const init = await json(await fetch(`${TT}/v2/post/publish/video/init/`, {
    method: "POST", headers: { Authorization: `Bearer ${tok.access_token}`, "Content-Type": "application/json; charset=UTF-8" },
    body: JSON.stringify({
      post_info: { title: title.slice(0, 2200), privacy_level: privacy },
      source_info: { source: "FILE_UPLOAD", video_size: video.buf.length, chunk_size: video.buf.length, total_chunk_count: 1 },
    }),
  }), "TikTok publish start");
  if (init.error?.code && init.error.code !== "ok") throw new Error(`TikTok publish start: ${JSON.stringify(init.error)}`);
  const { upload_url, publish_id } = init.data ?? {};
  if (!upload_url || !publish_id) throw new Error("TikTok gave no upload address");
  const n = video.buf.length;
  const up = await fetch(upload_url, { method: "PUT", headers: { "Content-Type": video.type, "Content-Length": String(n), "Content-Range": `bytes 0-${n - 1}/${n}` }, body: video.buf });
  if (!up.ok) throw new Error(`TikTok upload answered ${up.status}`);
  return publish_id;
}
