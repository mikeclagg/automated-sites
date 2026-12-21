// Checks the YouTube and TikTok publishers against a local fake server. Run: node scripts/test-social-platforms.mjs
import http from "node:http";
import assert from "node:assert/strict";

const calls = [];
const server = http.createServer((req, res) => {
  const chunks = [];
  req.on("data", (c) => chunks.push(c));
  req.on("end", () => {
    const body = Buffer.concat(chunks);
    calls.push({ method: req.method, url: req.url, headers: req.headers, body });
    const send = (code, obj, headers = {}) => { res.writeHead(code, { "Content-Type": "application/json", ...headers }); res.end(JSON.stringify(obj)); };
    const base = `http://127.0.0.1:${server.address().port}`;
    if (req.url === "/google/token") return send(200, { access_token: "yt-access" });
    if (req.url.startsWith("/upload/youtube/v3/videos")) return send(200, {}, { Location: `${base}/yt-upload/1` });
    if (req.url === "/yt-upload/1") return send(200, { id: "YT123" });
    if (req.url === "/v2/oauth/token/") return send(200, { access_token: "tt-access", refresh_token: "tt-new" });
    if (req.url === "/v2/post/publish/video/init/") return send(200, { data: { publish_id: "TT456", upload_url: `${base}/tt-upload` }, error: { code: "ok" } });
    if (req.url === "/tt-upload") return send(201, {});
    send(404, {});
  });
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}`;
process.env.YOUTUBE_API_BASE = base; process.env.GOOGLE_TOKEN_URL = `${base}/google/token`; process.env.TIKTOK_API_BASE = base;
const { postToYouTube, postToTikTok } = await import("./lib/social-platforms.mjs");
const video = { buf: Buffer.from("fakevideo"), type: "video/mp4" };

assert.equal(await postToYouTube({ clientId: "a", clientSecret: "b", refreshToken: "c", title: "T", description: "D", video }), "YT123");
const start = calls.find((c) => c.url.startsWith("/upload/youtube"));
assert.equal(start.headers.authorization, "Bearer yt-access");
assert.equal(JSON.parse(start.body).status.privacyStatus, "public");
assert.equal(calls.find((c) => c.url === "/yt-upload/1").body.toString(), "fakevideo");

let rotated = null;
assert.equal(await postToTikTok({ clientKey: "k", clientSecret: "s", refreshToken: "old", title: "T", video, onNewRefreshToken: (t) => (rotated = t) }), "TT456");
const init = JSON.parse(calls.find((c) => c.url === "/v2/post/publish/video/init/").body);
assert.equal(init.post_info.privacy_level, "SELF_ONLY"); // safe default until TikTok audits the app
assert.equal(init.source_info.video_size, 9);
assert.equal(calls.find((c) => c.url === "/tt-upload").headers["content-range"], "bytes 0-8/9");
assert.equal(rotated, "tt-new");
console.log("social platform publishers: ok");
server.close();
