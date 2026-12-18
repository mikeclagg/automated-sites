<?php
// Approval page backend: list posts, approve, reject or reset them, set a publish time,
// and mark manual posts (slideshows, X, TikTok) as posted. Lives at /admin/api.php, so
// the host's password protection on /admin/ covers it. It also refuses to run when no
// signed-in user is visible, in case that protection is missing.
require __DIR__ . '/../social-lib.php';

$user = $_SERVER['REMOTE_USER'] ?? $_SERVER['REDIRECT_REMOTE_USER'] ?? $_SERVER['PHP_AUTH_USER'] ?? '';
if ($user === '' && (config()['admin_auth'] ?? true) !== false) {
    reply(401, ['ok' => false, 'error' => 'Sign in first. Turn on Directory Privacy for the admin folder in cPanel (see docs/approvals.md).']);
}
$user = $user !== '' ? $user : 'admin';
$site = site_id();
$pdo = db();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $st = $pdo->prepare('SELECT * FROM social_posts WHERE site = ? AND gone = 0 ORDER BY created_at DESC, id DESC');
    $st->execute([$site]);
    reply(200, ['ok' => true, 'user' => $user, 'posts' => array_map('row_out', $st->fetchAll())]);
}

// Changes must come from the page itself: this header can't be sent by another site's form.
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || ($_SERVER['HTTP_X_ADMIN'] ?? '') !== '1') {
    reply(400, ['ok' => false, 'error' => 'Bad request.']);
}
$b = json_body();
$st = $pdo->prepare('SELECT * FROM social_posts WHERE id = ? AND site = ?');
$st->execute([(int)($b['id'] ?? 0), $site]);
$row = $st->fetch();
if (!$row) reply(404, ['ok' => false, 'error' => 'Unknown post.']);
$action = $b['action'] ?? '';
$note = isset($b['note']) ? mb_substr(trim((string)$b['note']), 0, 500) : null;
$now = now_utc();

if ($action === 'mark_posted') {
    $pdo->prepare('UPDATE social_posts SET manual_posted_at = ?, updated_at = ? WHERE id = ?')->execute([$now, $now, $row['id']]);
    log_event((int)$row['id'], $user, 'marked_posted', $note);
    reply(200, ['ok' => true]);
}
if ($action === 'set_options') {
    // Slide design, voice and music for the video. Ids only; the page offers the site's own lists.
    $vals = [];
    foreach (['design', 'voice', 'music'] as $k) {
        $v = trim((string)($b[$k] ?? ''));
        if ($v !== '' && !preg_match('/^[A-Za-z0-9_-]{1,64}$/', $v)) reply(400, ['ok' => false, 'error' => "Bad $k choice."]);
        $vals[$k] = $v === '' ? null : $v;
    }
    $pdo->prepare('UPDATE social_posts SET design = ?, voice = ?, music = ?, updated_at = ? WHERE id = ?')->execute([$vals['design'], $vals['voice'], $vals['music'], $now, $row['id']]);
    log_event((int)$row['id'], $user, 'set_options', json_encode($vals));
    reply(200, ['ok' => true]);
}
if (!in_array($action, ['approve', 'reject', 'reset'], true)) reply(400, ['ok' => false, 'error' => 'Unknown action.']);
if ($row['facebook_post_id'] && $action !== 'approve') reply(409, ['ok' => false, 'error' => 'Already posted to Facebook; it cannot be changed here.']);
if ($action === 'approve' && $row['facebook_post_id']) reply(409, ['ok' => false, 'error' => 'Already posted.']);

$status = ['approve' => 'approved', 'reject' => 'rejected', 'reset' => 'pending'][$action];
$publishAt = array_key_exists('publishAt', $b) ? to_utc($b['publishAt']) : $row['publish_at'];
$pdo->prepare('UPDATE social_posts SET status = ?, publish_at = ?, decided_by = ?, decided_at = ?, note = ?, updated_at = ? WHERE id = ?')
    ->execute([$status, $publishAt, $user, $now, $note, $now, $row['id']]);
log_event((int)$row['id'], $user, $action, $note);
reply(200, ['ok' => true]);
