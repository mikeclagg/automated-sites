---
title: Privacy Policy
---
**Effective Date:** December 8, 2026

This Privacy Policy explains how **Autosynaptik** (Autosynaptik, "we," "us," or "our") collects, uses, encrypts, stores, and deletes information when you visit https://autosynaptik.com/connect, authorize third-party social media accounts via OAuth 2.0, or operate the Autosynaptik background publishing worker.

## 1. Information We Collect & Exact OAuth Scopes

Autosynaptik does **not** collect your social media passwords, private direct messages, follower lists, browsing history, or advertising profiles. When you explicitly authorize a platform via OAuth 2.0, we receive an access token (and, where supported, a refresh token) alongside basic account identifiers required to address uploads to your selected profile, Page, or channel:

- **X (Twitter) (X Corp.):** Requests scopes `tweet.read, tweet.write, users.read, media.write, offline.access`. Read your basic X profile handle, upload rendered short-form video media, publish posts on your behalf, and refresh OAuth 2.0 tokens automatically for background publishing.
- **Facebook Reels (Meta Platforms, Inc.):** Requests scopes `pages_show_list, pages_read_engagement, pages_manage_posts, business_management`. List Facebook Pages you administer and publish short-form video Reels and captions to the Facebook Page you select.
- **Instagram Reels (Meta Platforms, Inc.):** Requests scopes `instagram_basic, instagram_content_publish, pages_show_list, pages_read_engagement, business_management`. Identify the Instagram Professional (Creator or Business) account linked to your Facebook Page and publish Reels videos and captions on your behalf.
- **TikTok (TikTok Inc.):** Requests scopes `user.info.basic, video.upload, video.publish`. Verify your TikTok creator profile and posting settings, upload short-form video files, and publish or draft TikTok posts with captions.
- **YouTube Shorts (Google LLC (YouTube Data API v3)):** Requests scopes `https://www.googleapis.com/auth/youtube.upload, https://www.googleapis.com/auth/youtube.force-ssl`. Upload YouTube Shorts videos with titles and descriptions to your channel and post the configured creator top-level comment on your uploaded video.

## 2. How We Use Your Information

We use the authorized data and media strictly to:

- Authenticate and display which social profiles/Pages/channels are currently linked in your Autosynaptik dashboard;
- Automatically refresh expiring OAuth 2.0 tokens in the background so queued or scheduled builds can be published reliably without manual re-login;
- Upload and publish creator-supplied video files, titles, captions, and configured creator comments from your designated local `YYYY-MM-DD/build` folders to your connected accounts;
- Record local upload job status (such as published post IDs or API error logs) to prevent duplicate publishing.

## 3. Token Encryption & Temporary Media Staging

- **Encryption at Rest & in Transit:** OAuth access tokens, refresh tokens, and Page tokens are encrypted at rest using **AES-256-GCM** before being written to storage and are transmitted between the hosted OAuth portal and your local worker strictly over authenticated requests.
- **Temporary Cloud Media Staging (Meta Reels):** Because the Meta Graph API for Instagram Reels and Facebook Reels fetches video media from an HTTPS URL during container ingestion, the local worker temporarily uploads the target `.mp4` file to your private S3-compatible bucket (such as Cloudflare R2 or AWS S3), generates a short-lived URL for Meta's ingestion servers, and deletes the staged object once container publishing completes (when `S3_CLEANUP_AFTER_PUBLISH=true`).

## 4. Google API Services User Data Policy (Limited Use Disclosure)

Autosynaptik's use and transfer to any other app of information received from Google APIs adheres to the [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy), including the Limited Use requirements. We also reference the [Google Privacy Policy](http://www.google.com/policies/privacy). Specifically, Autosynaptik does not use Google/YouTube user data for advertising, does not allow humans to read user credentials, and never sells or transfers Google user data to third parties.

## 5. Data Sharing & Third Parties

We **never sell, rent, or monetize** your personal data, OAuth tokens, or media content. Data is transmitted solely to the destination social media platforms (X, Meta, TikTok, Google/YouTube) that you explicitly connect and instruct Autosynaptik to publish to, and to the infrastructure providers (hosting and S3/R2 bucket) configured by the application operator.

## 6. Cookies

Autosynaptik uses strictly necessary, HTTP-only functional cookies solely to:

- Maintain short-lived OAuth 2.0 CSRF `state` and PKCE `code_verifier` parameters (auto-expiring within 15 minutes);
- Authenticate the administrator inside the [/connect](https://mcp.autosynaptik.com/connect) portal.

We do not use advertising, analytics tracking, or cross-site profiling cookies.

## 7. Revoking Access & Deleting Your Data

You can immediately delete stored OAuth tokens inside the [Connect Accounts](https://mcp.autosynaptik.com/connect) portal or follow our [Data Deletion Instructions](https://mcp.autosynaptik.com/data-deletion). You may also revoke Autosynaptik's permissions directly on each platform at any time:

- **X (Twitter):** [https://x.com/settings/connected_apps](https://x.com/settings/connected_apps)
- **Facebook Reels:** [https://www.facebook.com/settings?tab=business_tools](https://www.facebook.com/settings?tab=business_tools)
- **Instagram Reels:** [https://www.facebook.com/settings?tab=business_tools](https://www.facebook.com/settings?tab=business_tools)
- **TikTok:** [https://www.tiktok.com/setting](https://www.tiktok.com/setting)
- **YouTube Shorts:** [https://myaccount.google.com/permissions](https://myaccount.google.com/permissions)

## 8. Data Retention

Encrypted OAuth tokens are retained only while an account remains connected. When you click **Disconnect**, trigger Meta's Data Deletion Callback, or request deletion by email, your stored tokens and account identifiers for that platform are permanently erased from our token store immediately.

## 9. Contact Us

For privacy inquiries or data deletion requests, contact us at [info@autosynaptik.com](mailto:info@autosynaptik.com).
