<?php
// Machine endpoint for the "Publish approved social posts" workflow. Bearer token only
// (SOCIAL_API_TOKEN_<SITE> in GitHub, the same value in automated-sites.config.php).
//   POST ?action=sync    {posts:[...]}  copy the drafts from the repo into the database
//   GET  ?action=queue                  approved posts that are due
//   POST ?action=posted  {slug, facebookId}  record a Facebook post
//   POST ?action=posted  {slug, platform: youtube|tiktok, id}  record a YouTube or TikTok post
require __DIR__ . '/social-lib.php';

$site = site_id();
$expected = config()['tokens'][$site] ?? '';
$auth = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
if (!$expected || strlen($expected) < 24 || !preg_match('/^Bearer (.+)$/', $auth, $m) || !hash_equals($expected, trim($m[1]))) {
    reply(401, ['ok' => false, 'error' => 'Not authorized.']);
}
$actor = 'github-actions';
$pdo = db();
$action = $_GET['action'] ?? '';

if ($action === 'sync' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $posts = json_body()['posts'] ?? [];
    $seen = []; $added = 0; $reset = 0; $updated = 0;
    $now = now_utc();
    foreach ($posts as $p) {
        $slug = (string)($p['slug'] ?? '');
        $kind = in_array($p['kind'] ?? '', ['update', 'series'], true) ? $p['kind'] : 'update';
        if ($slug === '') continue;
        $key = "$kind/$slug";
        $seen[$key] = true;
        $st = $pdo->prepare('SELECT * FROM social_posts WHERE site = ? AND slug = ?');
        $st->execute([$site, $key]);
        $row = $st->fetch();
        $prevExtra = $row ? extra_get($row) : [];
        $extra = json_encode(array_filter([
            'youtube' => (string)($p['youtube'] ?? ''), 'tiktok' => (string)($p['tiktok'] ?? ''), 'videoUrl' => $p['videoUrl'] ?? null,
            'ids' => $prevExtra['ids'] ?? null,
        ], fn($v) => $v !== '' && $v !== null && $v !== []), JSON_UNESCAPED_SLASHES);
        $vals = [
            mb_substr((string)($p['title'] ?? $slug), 0, 400), $p['link'] ?? null, $p['file'] ?? null,
            implode(',', array_map('strval', $p['networks'] ?? [])), $p['facebook'] ?? null, $p['x'] ?? null, $p['video'] ?? null,
            (string)($p['contentHash'] ?? ''), empty($p['postDraft']) ? 0 : 1, $extra,
        ];
        if (!$row) {
            $pdo->prepare('INSERT INTO social_posts (title, link, source_file, networks, facebook_text, x_text, video_text, content_hash, post_draft, extra, site, kind, slug, status, publish_at, created_at, updated_at)
                           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
                ->execute([...$vals, $site, $kind, $key, 'pending', to_utc($p['publishAt'] ?? null), $now, $now]);
            log_event((int)$pdo->lastInsertId(), $actor, 'synced', 'New draft from the repo');
            $added++;
            continue;
        }
        $changed = $row['content_hash'] !== (string)($p['contentHash'] ?? '');
        $status = $row['status'];
        // Editing the text after approval clears the approval, unless it already went out.
        if ($changed && $status === 'approved' && !$row['facebook_post_id'] && !$row['manual_posted_at'] && empty(extra_get($row)['ids'])) {
            $status = 'pending';
            $reset++;
        }
        $pdo->prepare('UPDATE social_posts SET title=?, link=?, source_file=?, networks=?, facebook_text=?, x_text=?, video_text=?, content_hash=?, post_draft=?, extra=?, status=?, gone=0, updated_at=? WHERE id=?')
            ->execute([...$vals, $status, $now, $row['id']]);
        if ($status !== $row['status']) log_event((int)$row['id'], $actor, 'approval_cleared', 'The draft text changed after approval');
        elseif ($changed) log_event((int)$row['id'], $actor, 'synced', 'Draft text changed');
        $updated += $changed ? 1 : 0;
    }
    // Drafts deleted from the repo disappear from the list.
    foreach ($pdo->query("SELECT id, slug FROM social_posts WHERE site = " . $pdo->quote($site) . " AND gone = 0") as $r) {
        if (!isset($seen[$r['slug']])) $pdo->prepare('UPDATE social_posts SET gone = 1, updated_at = ? WHERE id = ?')->execute([$now, $r['id']]);
    }
    reply(200, ['ok' => true, 'added' => $added, 'updated' => $updated, 'approvalsCleared' => $reset]);
}

if ($action === 'choices' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    // Slide design, voice and music picked on /admin/, for the short and slideshow builders.
    $st = $pdo->prepare('SELECT slug, kind, design, voice, music, status FROM social_posts WHERE site = ? AND gone = 0 AND (design IS NOT NULL OR voice IS NOT NULL OR music IS NOT NULL)');
    $st->execute([$site]);
    reply(200, ['ok' => true, 'choices' => array_map(fn($r) => [
        'slug' => preg_replace('#^[a-z]+/#', '', $r['slug']), 'kind' => $r['kind'], 'status' => $r['status'],
        'design' => $r['design'], 'voice' => $r['voice'], 'music' => $r['music'],
    ], $st->fetchAll())]);
}

if ($action === 'queue' && $_SERVER['REQUEST_METHOD'] === 'GET') {
    $st = $pdo->prepare("SELECT * FROM social_posts WHERE site = ? AND kind = 'update' AND status = 'approved' AND gone = 0 AND (publish_at IS NULL OR publish_at <= ?) ORDER BY created_at");
    $st->execute([$site, now_utc()]);
    $rows = array_values(array_filter($st->fetchAll(), function ($r) {
        if ($r['post_draft']) return true;
        $nets = explode(',', $r['networks']); $ids = extra_get($r)['ids'] ?? [];
        return (in_array('facebook', $nets) && !$r['facebook_post_id']) || (in_array('youtube', $nets) && empty($ids['youtube'])) || (in_array('tiktok', $nets) && empty($ids['tiktok']));
    }));
    reply(200, ['ok' => true, 'posts' => array_map('row_out', $rows)]);
}

if ($action === 'posted' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $b = json_body();
    $st = $pdo->prepare('SELECT id FROM social_posts WHERE site = ? AND slug = ?');
    $st->execute([$site, 'update/' . (string)($b['slug'] ?? '')]);
    $row = $st->fetch();
    $platform = (string)($b['platform'] ?? '');
    if ($row && in_array($platform, ['youtube', 'tiktok'], true) && (string)($b['id'] ?? '') !== '') {
        $full = $pdo->prepare('SELECT * FROM social_posts WHERE id = ?'); $full->execute([$row['id']]);
        $ex = extra_get($full->fetch()); $ex['ids'][$platform] = (string)$b['id'];
        $pdo->prepare('UPDATE social_posts SET extra = ?, updated_at = ? WHERE id = ?')->execute([json_encode($ex, JSON_UNESCAPED_SLASHES), now_utc(), $row['id']]);
        log_event((int)$row['id'], $actor, "posted_$platform", (string)$b['id']);
        reply(200, ['ok' => true]);
    }
    $fb = (string)($b['facebookId'] ?? '');
    if (!$row || $fb === '') reply(400, ['ok' => false, 'error' => 'Unknown post or missing facebookId.']);
    $pdo->prepare('UPDATE social_posts SET facebook_post_id = ?, facebook_posted_at = ?, updated_at = ? WHERE id = ?')->execute([$fb, now_utc(), now_utc(), $row['id']]);
    log_event((int)$row['id'], $actor, 'posted_facebook', $fb);
    reply(200, ['ok' => true]);
}

reply(404, ['ok' => false, 'error' => 'Unknown action.']);
