<?php
// Shared code for the social post approvals database (MySQL on the cPanel host).
// Used by social-api.php (the publish workflow, bearer token) and admin/api.php (the
// approval page, behind the host's password protection). Prints nothing when opened directly.
// Setup is in docs/approvals.md. No credentials live in this repo: they are read from
// automated-sites.config.php, a file you create in the cPanel account's home folder.

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === 'social-lib.php') { http_response_code(404); exit; }

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function reply(int $code, array $body): void {
    http_response_code($code);
    echo json_encode($body, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function site_id(): string {
    $site = require __DIR__ . '/social-site.php';
    return (string)($site['site'] ?? '');
}

/** Finds the shared config file: AUTOMATED_SITES_CONFIG, or automated-sites.config.php in a parent of the web root. */
function config(): array {
    static $cfg = null;
    if ($cfg !== null) return $cfg;
    $candidates = [];
    if (getenv('AUTOMATED_SITES_CONFIG')) $candidates[] = getenv('AUTOMATED_SITES_CONFIG');
    $dir = realpath($_SERVER['DOCUMENT_ROOT'] ?? __DIR__) ?: __DIR__;
    for ($i = 0; $i < 4; $i++) {
        $dir = dirname($dir);
        $candidates[] = $dir . '/automated-sites.config.php';
    }
    foreach ($candidates as $file) {
        if (is_file($file)) {
            $c = require $file;
            if (is_array($c)) return $cfg = $c;
        }
    }
    reply(503, ['ok' => false, 'error' => 'The approvals database is not set up yet (no automated-sites.config.php).']);
}

function db(): PDO {
    static $pdo = null;
    if ($pdo) return $pdo;
    $c = config()['db'] ?? [];
    try {
        $pdo = new PDO($c['dsn'] ?? '', $c['user'] ?? null, $c['pass'] ?? null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]);
    } catch (Throwable $e) {
        error_log('approvals db: ' . $e->getMessage());
        reply(503, ['ok' => false, 'error' => 'Could not connect to the approvals database.']);
    }
    ensure_schema($pdo);
    return $pdo;
}

/** Creates the tables on first use. Safe to run every time. */
function ensure_schema(PDO $pdo): void {
    $sqlite = $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'sqlite';
    $id = $sqlite ? 'INTEGER PRIMARY KEY AUTOINCREMENT' : 'INT UNSIGNED AUTO_INCREMENT PRIMARY KEY';
    $text = $sqlite ? 'TEXT' : 'MEDIUMTEXT';
    $tail = $sqlite ? '' : ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4';
    $pdo->exec("CREATE TABLE IF NOT EXISTS social_posts (
        id $id,
        site VARCHAR(64) NOT NULL,
        kind VARCHAR(16) NOT NULL,
        slug VARCHAR(190) NOT NULL,
        title VARCHAR(400) NOT NULL,
        link VARCHAR(500) NULL,
        source_file VARCHAR(400) NULL,
        networks VARCHAR(200) NOT NULL DEFAULT '',
        facebook_text $text NULL,
        x_text $text NULL,
        video_text $text NULL,
        content_hash CHAR(64) NOT NULL,
        post_draft TINYINT NOT NULL DEFAULT 0,
        status VARCHAR(16) NOT NULL DEFAULT 'pending',
        publish_at DATETIME NULL,
        decided_by VARCHAR(120) NULL,
        decided_at DATETIME NULL,
        note VARCHAR(500) NULL,
        facebook_post_id VARCHAR(80) NULL,
        facebook_posted_at DATETIME NULL,
        manual_posted_at DATETIME NULL,
        gone TINYINT NOT NULL DEFAULT 0,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL,
        UNIQUE (site, slug)
    )$tail");
    // Per-post video choices (slide design, voice, music), added after the first release.
    try { $pdo->query('SELECT design, voice, music FROM social_posts LIMIT 0'); }
    catch (Throwable $e) { foreach (['design', 'voice', 'music'] as $col) { try { $pdo->exec("ALTER TABLE social_posts ADD COLUMN $col VARCHAR(64) NULL"); } catch (Throwable $e2) {} } }
    // YouTube/TikTok text, the video URL and the ids those platforms returned (JSON), added later.
    try { $pdo->query('SELECT extra FROM social_posts LIMIT 0'); }
    catch (Throwable $e) { try { $pdo->exec("ALTER TABLE social_posts ADD COLUMN extra $text NULL"); } catch (Throwable $e2) {} }
    $pdo->exec("CREATE TABLE IF NOT EXISTS social_post_events (
        id $id,
        post_id INT NOT NULL,
        at DATETIME NOT NULL,
        actor VARCHAR(120) NOT NULL,
        action VARCHAR(40) NOT NULL,
        note VARCHAR(500) NULL
    )$tail");
}

function now_utc(): string { return gmdate('Y-m-d H:i:s'); }

/** ISO 8601 (or anything strtotime reads) to a UTC DATETIME string; null when empty or unreadable. */
function to_utc(?string $v): ?string {
    if ($v === null || trim($v) === '') return null;
    $t = strtotime($v . (preg_match('/(Z|[+-]\d\d:?\d\d)$/', $v) ? '' : ' UTC'));
    return $t === false ? null : gmdate('Y-m-d H:i:s', $t);
}
function to_iso(?string $v): ?string { return $v ? gmdate('Y-m-d\TH:i:s\Z', strtotime($v . ' UTC')) : null; }

function log_event(int $postId, string $actor, string $action, ?string $note = null): void {
    db()->prepare('INSERT INTO social_post_events (post_id, at, actor, action, note) VALUES (?,?,?,?,?)')
        ->execute([$postId, now_utc(), $actor, $action, $note !== null ? mb_substr($note, 0, 500) : null]);
}

function json_body(): array {
    $b = json_decode(file_get_contents('php://input') ?: '', true);
    return is_array($b) ? $b : [];
}

/** Shapes a row for the API. */
function row_out(array $r): array {
    return [
        'id' => (int)$r['id'], 'kind' => $r['kind'], 'slug' => preg_replace('#^[a-z]+/#', '', $r['slug']), 'title' => $r['title'],
        'link' => $r['link'], 'file' => $r['source_file'], 'networks' => array_values(array_filter(explode(',', $r['networks']))),
        'facebook' => $r['facebook_text'], 'x' => $r['x_text'], 'video' => $r['video_text'],
        'postDraft' => (bool)$r['post_draft'], 'status' => $r['status'],
        'publishAt' => to_iso($r['publish_at']), 'decidedBy' => $r['decided_by'], 'decidedAt' => to_iso($r['decided_at']),
        'design' => $r['design'] ?? null, 'voice' => $r['voice'] ?? null, 'music' => $r['music'] ?? null,
        'note' => $r['note'], 'facebookPostId' => $r['facebook_post_id'], 'facebookPostedAt' => to_iso($r['facebook_posted_at']),
        'manualPostedAt' => to_iso($r['manual_posted_at']),
        'youtube' => extra_get($r)['youtube'] ?? '', 'tiktok' => extra_get($r)['tiktok'] ?? '', 'videoUrl' => extra_get($r)['videoUrl'] ?? null,
        'platformIds' => (object)(extra_get($r)['ids'] ?? []),
    ];
}

/** The JSON `extra` column as an array. */
function extra_get(array $r): array {
    $d = json_decode((string)($r['extra'] ?? ''), true);
    return is_array($d) ? $d : [];
}
