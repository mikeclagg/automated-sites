<?php
// Shared contact form handler for every site in automated-sites.
// Deployed as /contact.php next to the static files, with its settings in
// contact-config.php (generated from sites/<site>/forms.json and site.json).
// Routes each request by case type, for example family law to a referral address.

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

function reply(int $code, array $body): void {
    http_response_code($code);
    echo json_encode($body);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    reply(405, ['ok' => false, 'error' => 'Use POST.']);
}

$config = require __DIR__ . '/contact-config.php';
if (!is_array($config)) {
    reply(500, ['ok' => false, 'error' => 'The form is not set up yet.']);
}

// Bots fill the hidden "website" field; people never see it.
if (!empty($_POST['website'])) {
    reply(200, ['ok' => true]);
}

// One message per visitor every 30 seconds.
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$stamp = sys_get_temp_dir() . '/contact_' . md5($ip . __DIR__);
if (file_exists($stamp) && time() - filemtime($stamp) < 30) {
    reply(429, ['ok' => false, 'error' => 'Please wait a moment before sending again.']);
}

$clean = fn($v, $max) => trim(mb_substr(str_replace(["\r", "\n"], ' ', (string)($v ?? '')), 0, $max));
$name = $clean($_POST['name'] ?? '', 120);
$email = $clean($_POST['email'] ?? '', 200);
$phone = $clean($_POST['phone'] ?? '', 40);
$caseType = $clean($_POST['caseType'] ?? '', 40);
$message = trim(mb_substr((string)($_POST['message'] ?? ''), 0, 3000));

if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    reply(400, ['ok' => false, 'error' => 'Please enter your name and a valid email address.']);
}

$route = $config['caseTypes'][$caseType] ?? 'firm';
$target = $config['routes'][$route] ?? $config['routes']['firm'] ?? null;
if (!$target || empty($target['to'])) {
    reply(500, ['ok' => false, 'error' => 'The form is not set up yet. Please call us instead.']);
}

$subject = ($target['subjectPrefix'] ?? '') . "Consultation request from $name";
$body = "Name: $name\nEmail: $email\nPhone: $phone\nCase type: $caseType\n\n$message\n";
$headers = [
    'From: ' . ($config['from'] ?? 'no-reply@localhost'),
    'Reply-To: ' . $email,
    'Content-Type: text/plain; charset=utf-8',
];

if (!mail($target['to'], $subject, $body, implode("\r\n", $headers))) {
    reply(500, ['ok' => false, 'error' => 'We could not send your message. Please call us instead.']);
}

touch($stamp);
reply(200, ['ok' => true, 'route' => $route]);
