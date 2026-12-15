<?php
/**
 * Gmail / SMTP settings and sender, used by send-mail.php
 * ======================================================
 * The contact form posts to send-mail.php, which loads this file to send the email.
 * No PHPMailer or Composer needed. Upload both files together.
 *
 * For Gmail: turn on 2-Step Verification, create an "App password", and use that below.
 * Copy this file to send-mail-smtp.php and put your own details there. Never commit that copy.
 */

declare(strict_types=1);

// opened directly in a browser: show nothing
if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') === __FILE__) {
    http_response_code(404);
    exit;
}

const SMTP_HOST = 'smtp.gmail.com';
const SMTP_PORT = 587;                // 587 (STARTTLS) or 465 (SSL)
const SMTP_USER = 'you@gmail.com';
const SMTP_PASS = 'your-app-password';

/** Sends one email. Throws RuntimeException with the mail server's reason when it fails. */
function smtp_send(string $toEmail, string $toName, string $fromName, string $replyEmail, string $replyName, string $subject, string $text, string $html): void {
    $ssl = SMTP_PORT === 465;
    $fp = @stream_socket_client(($ssl ? 'ssl://' : 'tcp://') . SMTP_HOST . ':' . SMTP_PORT, $no, $err, 15);
    if (!$fp) {
        throw new RuntimeException("Cannot reach " . SMTP_HOST . ": {$err}");
    }
    stream_set_timeout($fp, 15);

    // sends a command and checks the reply code
    $say = function (?string $line, int $expect, string $step) use ($fp): void {
        if ($line !== null) {
            fwrite($fp, $line . "\r\n");
        }
        $reply = '';
        while (($row = fgets($fp, 1024)) !== false) {
            $reply .= $row;
            if (strlen($row) < 4 || $row[3] !== '-') {
                break;
            }
        }
        if ((int) substr($reply, 0, 3) !== $expect) {
            throw new RuntimeException("{$step} failed: " . (trim($reply) ?: 'no answer from the mail server'));
        }
    };
    $word = fn (string $s): string => mb_encode_mimeheader($s, 'UTF-8', 'B', "\r\n");
    // plain names are quoted so a comma or dot in them cannot break the address
    $who = fn (string $s): string => preg_match('/[^\x20-\x7e]/', $s) ? $word($s) : '"' . addcslashes($s, '"\\') . '"';
    $part = fn (string $type, string $s): string => "Content-Type: {$type}; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($s)) . "\r\n";

    try {
        $say(null, 220, 'Connection');
        $say('EHLO localhost', 250, 'Greeting');
        if (!$ssl) {
            $say('STARTTLS', 220, 'Encryption');
            if (!@stream_socket_enable_crypto($fp, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
                throw new RuntimeException('Encryption failed: could not start a secure connection');
            }
            $say('EHLO localhost', 250, 'Greeting');
        }
        $say('AUTH LOGIN', 334, 'Login');
        $say(base64_encode(SMTP_USER), 334, 'Login');
        $say(base64_encode(str_replace(' ', '', SMTP_PASS)), 235, 'Login'); // Gmail shows the app password with spaces
        $say('MAIL FROM:<' . SMTP_USER . '>', 250, 'Sender');
        $say('RCPT TO:<' . $toEmail . '>', 250, 'Recipient');
        $say('DATA', 354, 'Message');

        $mark = 'b' . bin2hex(random_bytes(12));
        $say(implode("\r\n", [
            'Date: ' . date('r'),
            'Message-ID: <' . bin2hex(random_bytes(16)) . '@' . substr(strrchr(SMTP_USER, '@'), 1) . '>',
            'From: ' . $who($fromName) . ' <' . SMTP_USER . '>',   // Gmail only sends as the account itself
            'To: ' . $who($toName) . ' <' . $toEmail . '>',
            'Reply-To: ' . $who($replyName) . ' <' . $replyEmail . '>',
            'Subject: ' . $word($subject),
            'MIME-Version: 1.0',
            'Content-Type: multipart/alternative; boundary="' . $mark . '"',
            '',
            "--{$mark}",
            $part('text/plain', $text) . "--{$mark}",
            $part('text/html', $html) . "--{$mark}--",
            '.',
        ]), 250, 'Message');
        fwrite($fp, "QUIT\r\n");
    } finally {
        fclose($fp);
    }
}
