<?php
/**
 * Contact form mailer
 * ===================
 * Receives the contact form from index.html, checks it, and emails it to TO_EMAIL.
 * The email goes out through the Gmail / SMTP account set in send-mail-smtp.php.
 */

declare(strict_types=1);

require __DIR__ . '/send-mail-smtp.php';
require __DIR__ . '/email-template.php';   // how the email looks

// ============ CONFIG ============
const TO_EMAIL    = 'abusayedrussell@gmail.com';
const TO_NAME     = 'Abu Sayed Russell';
const FROM_NAME   = 'Portfolio Contact Form';
const SUBJECT_PFX = '[Portfolio]';
const REDIRECT_OK = 'thanks.html';              // page shown after a message is sent; '' shows a note under the form instead
const ALLOWED_ORIGIN = '';                      // e.g. 'https://yourdomain.com' — leave empty to skip

// Bot protection
const MIN_FILL_SECONDS = 3;                     // faster than this is a bot
const TOKEN_MAX_AGE    = 7200;                  // the page asks for a new token after this (seconds)
const LIMIT_10_MIN     = 3;                     // messages one visitor can send in 10 minutes
const LIMIT_DAY        = 8;                     // ... and in 24 hours
const MAX_LINKS        = 3;                     // links allowed in a message
const SPAM_WORDS       = '/\\b(viagra|cialis|casino|porn|escort|payday loan|forex signals?|crypto airdrop)\\b/i';

// ============ HELPERS ============
function clean(string $s, int $max = 1000): string {
    $s = trim($s);
    $s = strip_tags($s);
    $s = str_replace(["\r", "\n", "%0a", "%0d"], ' ', $s); // header-injection guard
    return mb_substr($s, 0, $max);
}

function clean_multiline(string $s, int $max = 5000): string {
    $s = trim($s);
    $s = strip_tags($s);
    return mb_substr($s, 0, $max);
}

// $fields: field name => message, shown under each field by assets/js/app.js
function bail(int $code, string $msg, array $fields = []): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => false, 'error' => $msg, 'fields' => (object) $fields]);
    exit;
}

// The page's script asks for JSON, which names the thank-you page to open; a normal form post (no JavaScript) is sent there directly.
function wants_json(): bool {
    return strpos($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') !== false;
}

function ok(string $msg): void {
    if (REDIRECT_OK !== '' && !wants_json()) {
        header('Location: ' . REDIRECT_OK);
        exit;
    }
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => true, 'message' => $msg, 'redirect' => REDIRECT_OK]);
    exit;
}

// ============ BOT PROTECTION HELPERS ============
// Secret for signing form tokens. Set FORM_SECRET in send-mail-smtp.php to choose your own;
// otherwise one is made from the private mail password, which never leaves the server.
function form_secret(): string {
    return defined('FORM_SECRET') ? (string) constant('FORM_SECRET') : hash('sha256', SMTP_PASS . '|' . __DIR__);
}

// A token says "this page was opened by a browser that runs JavaScript, at this time".
function make_token(): string {
    $data = time() . '.' . bin2hex(random_bytes(8));
    return $data . '.' . hash_hmac('sha256', $data, form_secret());
}

// Returns null when the token is fine, or the reason it isn't.
function token_problem(string $token): ?string {
    $parts = explode('.', $token);
    if (count($parts) !== 3) return 'missing';
    [$ts, $nonce, $sig] = $parts;
    if (!hash_equals(hash_hmac('sha256', "$ts.$nonce", form_secret()), $sig)) return 'forged';
    $age = time() - (int) $ts;
    if ($age < MIN_FILL_SECONDS) return 'too fast';
    if ($age > TOKEN_MAX_AGE) return 'expired';
    return null;
}

function client_ip(): string {
    return $_SERVER['REMOTE_ADDR'] ?? '0.0.0.0';
}

// Remembers recent messages per visitor (by hashed IP) in the server's temp folder.
function rate_file(): string {
    $dir = sys_get_temp_dir() . '/portfolio-contact';
    if (!is_dir($dir)) @mkdir($dir, 0700, true);
    return $dir . '/' . hash('sha256', client_ip() . form_secret()) . '.json';
}

function rate_history(): array {
    $file = rate_file();
    $list = is_file($file) ? (json_decode((string) @file_get_contents($file), true) ?: []) : [];
    return array_values(array_filter($list, fn ($e) => is_array($e) && ($e['t'] ?? 0) > time() - 86400));
}

function rate_save(array $list): void {
    @file_put_contents(rate_file(), json_encode($list), LOCK_EX);
}

// true when the email's domain can receive mail. Skipped when the server can't look up domains at all.
function email_domain_ok(string $email): bool {
    if (!function_exists('checkdnsrr')) return true;
    static $dns_works = null;
    $dns_works ??= checkdnsrr('gmail.com', 'MX');
    if (!$dns_works) return true;
    $domain = substr(strrchr($email, '@') ?: '', 1);
    return $domain !== '' && (checkdnsrr($domain, 'MX') || checkdnsrr($domain, 'A'));
}

// ============ TOKEN FOR THE PAGE ============
// The page's script calls send-mail.php?token=1 before sending, so bots that don't run JavaScript never get one.
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'GET' && isset($_GET['token'])) {
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode(['token' => make_token()]);
    exit;
}

// ============ REQUEST GUARDS ============
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    bail(405, 'Method not allowed');
}

if (ALLOWED_ORIGIN !== '') {
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin !== ALLOWED_ORIGIN) {
        bail(403, 'Forbidden');
    }
}

// Sent from another website? Browsers say where a form came from; it must be this site.
$from = $_SERVER['HTTP_ORIGIN'] ?? ($_SERVER['HTTP_REFERER'] ?? '');
if ($from !== '' && strcasecmp((string) parse_url($from, PHP_URL_HOST), (string) parse_url('http://' . ($_SERVER['HTTP_HOST'] ?? ''), PHP_URL_HOST)) !== 0) {
    bail(403, 'Please send the form from this website.');
}

// honeypot — bots fill all fields; humans never see this one
if (!empty($_POST['website'])) {
    // pretend it worked so the bot moves on
    ok('Thanks.');
}

// signed token from the page's script
$problem = token_problem((string) ($_POST['form_token'] ?? ''));
if ($problem === 'expired') {
    bail(400, 'This page was open for a long time. Please reload it and send your message again.');
} elseif ($problem === 'too fast') {
    bail(429, 'That was very fast. Please wait a moment and press Send again.');
} elseif ($problem !== null) {
    bail(400, 'Your browser needs JavaScript turned on to send this form. You can also email or WhatsApp me.');
}

// limits per visitor
$history = rate_history();
$recent  = count(array_filter($history, fn ($e) => $e['t'] > time() - 600));
if ($recent >= LIMIT_10_MIN || count($history) >= LIMIT_DAY) {
    bail(429, 'You have sent several messages already. Please wait a while, or email or WhatsApp me.');
}

// ============ VALIDATE INPUT ============
$name         = clean($_POST['name']         ?? '', 200);
$email_raw    = clean($_POST['email']        ?? '', 200);
$phone        = clean($_POST['phone']        ?? '', 30);
$whatsapp     = clean($_POST['whatsapp']     ?? '', 30);
$project_type = clean($_POST['project_type'] ?? '', 100);
$message      = clean_multiline($_POST['message'] ?? '', 5000);

$email = filter_var($email_raw, FILTER_VALIDATE_EMAIL);

// 7–15 digits, with optional +, spaces, dashes, dots and brackets
function valid_phone(string $s): bool {
    if (!preg_match('/^\+?[\d\s().-]+$/', $s)) return false;
    $digits = strlen(preg_replace('/\D/', '', $s));
    return $digits >= 7 && $digits <= 15;
}

$errors = [];
if ($name === '') {
    $errors['name'] = 'Please enter your name';
}
if ($email_raw === '') {
    $errors['email'] = 'Please enter your email address';
} elseif (!$email) {
    $errors['email'] = 'Please enter a valid email, like you@company.com';
}
if ($phone === '') {
    $errors['phone'] = 'Please enter your phone number';
} elseif (!valid_phone($phone)) {
    $errors['phone'] = 'Please enter a valid phone number, like +880 1712-345678';
}
if ($whatsapp !== '' && !valid_phone($whatsapp)) {
    $errors['whatsapp'] = 'Please enter a valid WhatsApp number, or leave it empty';
}
if ($message === '') {
    $errors['message'] = 'Please add a few details about your project';
} elseif (preg_match_all('~(https?://|www\.)~i', $message) > MAX_LINKS) {
    $errors['message'] = 'Please include no more than ' . MAX_LINKS . ' links';
} elseif (preg_match(SPAM_WORDS, $message)) {
    bail(422, 'Your message could not be sent. Please email or WhatsApp me instead.');
}
if (!isset($errors['name']) && preg_match('~(https?://|www\.|<|>)~i', $name)) {
    $errors['name'] = 'Please enter just your name';
}
if (!isset($errors['email']) && $email && !email_domain_ok($email)) {
    $errors['email'] = 'This email address\'s domain does not exist. Please check it';
}
// the same message twice in a day from one visitor
$fingerprint = hash('sha256', mb_strtolower(preg_replace('/\s+/', ' ', $message)));
if (!$errors && in_array($fingerprint, array_column($history, 'h'), true)) {
    ok('Thanks, your message is sent.');
}
if ($errors) {
    bail(422, 'Please check the highlighted fields', $errors);
}

// ============ BUILD EMAIL ============
$subject = SUBJECT_PFX . ' ' . ($project_type !== '' ? $project_type : 'New enquiry') . ' — ' . $name;

$body  = "New enquiry from your portfolio contact form\n";
$body .= str_repeat('-', 50) . "\n\n";
$body .= "Name:         {$name}\n";
$body .= "Email:        {$email}\n";
$body .= "Phone:        {$phone}\n";
$body .= "WhatsApp:     " . ($whatsapp ?: '—') . "\n";
$body .= "Project type: " . ($project_type ?: '—') . "\n";
$body .= "Submitted:    " . date('Y-m-d H:i:s T') . "\n";
$body .= "IP:           " . ($_SERVER['REMOTE_ADDR'] ?? '—') . "\n";
$body .= "\nMessage:\n" . str_repeat('-', 50) . "\n";
$body .= $message . "\n";

$html = enquiry_email($name, $email, $phone, $whatsapp, $project_type, $message, $subject);

// ============ SEND ============
try {
    smtp_send(TO_EMAIL, TO_NAME, FROM_NAME, $email, $name, $subject, $body, $html);
    // remember this send for the per-visitor limits and the duplicate check
    $history[] = ['t' => time(), 'h' => $fingerprint];
    rate_save($history);
} catch (Throwable $err) {
    error_log('Contact form: ' . $err->getMessage());
    // on your own computer the real reason is shown; visitors only see the short message
    $local = (bool) preg_match('/^(localhost|127\.0\.0\.1|[\w.-]+\.test)(:\d+)?$/', $_SERVER['HTTP_HOST'] ?? '');
    bail(500, 'Could not send email. Please try again, or contact me by email or WhatsApp.' . ($local ? ' (' . $err->getMessage() . ')' : ''));
}

ok('Thanks — I\'ll reply within 48 hours.');
