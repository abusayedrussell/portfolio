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
const REDIRECT_OK = 'thanks.html';              // optional success page; remove to return JSON
const ALLOWED_ORIGIN = '';                      // e.g. 'https://yourdomain.com' — leave empty to skip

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

// The page's script asks for JSON; a normal form post (no JavaScript) gets the thank-you page.
function wants_json(): bool {
    return strpos($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') !== false;
}

function ok(string $msg): void {
    if (REDIRECT_OK !== '' && !wants_json()) {
        header('Location: ' . REDIRECT_OK);
        exit;
    }
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['ok' => true, 'message' => $msg]);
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

// honeypot — bots fill all fields; humans never see this one
if (!empty($_POST['website'])) {
    // pretend it worked so the bot moves on
    ok('Thanks.');
}

// ============ VALIDATE INPUT ============
$name         = clean($_POST['name']         ?? '', 200);
$email_raw    = clean($_POST['email']        ?? '', 200);
$project_type = clean($_POST['project_type'] ?? '', 100);
$message      = clean_multiline($_POST['message'] ?? '', 5000);

$email = filter_var($email_raw, FILTER_VALIDATE_EMAIL);

$errors = [];
if ($name === '') {
    $errors['name'] = 'Please enter your name';
}
if ($email_raw === '') {
    $errors['email'] = 'Please enter your email address';
} elseif (!$email) {
    $errors['email'] = 'Please enter a valid email, like you@company.com';
}
if ($message === '') {
    $errors['message'] = 'Please add a few details about your project';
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
$body .= "Project type: " . ($project_type ?: '—') . "\n";
$body .= "Submitted:    " . date('Y-m-d H:i:s T') . "\n";
$body .= "IP:           " . ($_SERVER['REMOTE_ADDR'] ?? '—') . "\n";
$body .= "\nMessage:\n" . str_repeat('-', 50) . "\n";
$body .= $message . "\n";

$html = enquiry_email($name, $email, $project_type, $message, $subject);

// ============ SEND ============
try {
    smtp_send(TO_EMAIL, TO_NAME, FROM_NAME, $email, $name, $subject, $body, $html);
} catch (Throwable $err) {
    error_log('Contact form: ' . $err->getMessage());
    // on your own computer the real reason is shown; visitors only see the short message
    $local = (bool) preg_match('/^(localhost|127\.0\.0\.1|[\w.-]+\.test)(:\d+)?$/', $_SERVER['HTTP_HOST'] ?? '');
    bail(500, 'Could not send email. Please try again, or contact me by email or WhatsApp.' . ($local ? ' (' . $err->getMessage() . ')' : ''));
}

ok('Thanks — I\'ll reply within 48 hours.');
