<?php
/**
 * Design of the email you receive from the contact form, used by send-mail.php
 * ===========================================================================
 * Email apps only understand tables and inline styles, so that is what this uses.
 * No images are loaded, so nothing is blocked or missing in the inbox.
 */

declare(strict_types=1);

function enquiry_email(string $name, string $email, string $phone, string $whatsapp, string $type, string $message, string $subject): string {
    $e = fn (string $s): string => htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
    $sans = "font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;";
    $first = explode(' ', $name)[0];
    $when = (new DateTime('now', new DateTimeZone('Asia/Dhaka')))->format('j F Y, g:i A');
    $mailto = 'mailto:' . str_replace('%40', '@', rawurlencode($email))
        . '?subject=' . rawurlencode('Re: ' . ($type !== '' ? $type : 'Your project enquiry'))
        . '&body=' . rawurlencode("Hi {$first},\n\nThank you for getting in touch.\n\n");
    $preview = mb_substr(preg_replace('/\s+/', ' ', $message), 0, 110);

    $row = function (string $label, string $value, bool $last = false) use ($sans): string {
        $line = $last ? '' : 'border-bottom:1px solid #e4dabb;';
        return '<tr><td class="k" width="130" valign="top" style="' . $sans . 'padding:14px 0;font-size:14px;line-height:22px;color:#55675c;' . $line . '">' . $label . '</td>'
            . '<td valign="top" style="' . $sans . 'padding:14px 0;font-size:16px;line-height:22px;font-weight:bold;color:#0a2216;word-break:break-word;' . $line . '">' . $value . '</td></tr>';
    };

    $rows = $row('Name', $e($name))
        . $row('Email', '<a href="' . $e($mailto) . '" style="color:#b33a10;text-decoration:underline;">' . $e($email) . '</a>')
        . $row('Phone', '<a href="tel:' . $e(preg_replace('/[^\d+]/', '', $phone)) . '" style="color:#b33a10;text-decoration:underline;">' . $e($phone) . '</a>')
        . $row('WhatsApp', $whatsapp !== ''
            ? '<a href="https://wa.me/' . $e(preg_replace('/\D/', '', $whatsapp)) . '" style="color:#b33a10;text-decoration:underline;">' . $e($whatsapp) . '</a>'
            : 'Not given')
        . $row('Project type', $type !== '' ? $e($type) : 'Not given')
        . $row('Received', $when . ' <span style="font-weight:normal;color:#55675c;">(Dhaka)</span>', true);

    return '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
        . '<meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>' . $e($subject) . '</title>'
        . '<style>@media (max-width:520px){.pad{padding-left:22px!important;padding-right:22px!important}.k{width:96px!important}.big{font-size:27px!important;line-height:31px!important}.btn a{display:block!important;text-align:center!important}}</style></head>'
        . '<body style="margin:0;padding:0;background-color:#f0e7cb;">'
        . '<div style="display:none;max-height:0;overflow:hidden;font-size:1px;line-height:1px;color:#f0e7cb;">' . $e($preview) . '</div>'
        . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f0e7cb"><tr><td align="center" style="padding:28px 12px;">'
        . '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;border-collapse:separate;">'

        // green header
        . '<tr><td class="pad" bgcolor="#032b1a" style="padding:28px 36px 34px;border-radius:16px 16px 0 0;">'
        . '<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>'
        . '<td style="' . $sans . 'font-size:20px;line-height:34px;font-weight:bold;letter-spacing:-0.3px;color:#f8f1dc;">RUSSELL</td><td width="10"></td>'
        . '<td bgcolor="#ea5a2c" align="center" style="padding:0 8px;border-radius:9px;border-bottom:3px solid #ad3c14;font-family:Menlo,Consolas,monospace;font-size:14px;line-height:28px;font-weight:bold;color:#f8f1dc;">&lt;<span style="color:#fbd72b;">/</span>&gt;</td>'
        . '</tr></table>'
        . '<p style="' . $sans . 'margin:34px 0 8px;font-size:15px;line-height:22px;color:#b4f22e;">New project enquiry</p>'
        . '<h1 class="big" style="' . $sans . 'margin:0;font-size:34px;line-height:38px;font-weight:bold;letter-spacing:-0.8px;color:#f8f1dc;word-break:break-word;">New message from ' . $e($name) . '</h1>'
        . '</td></tr>'

        // details, message, reply button
        . '<tr><td class="pad" bgcolor="#fffaea" style="padding:18px 36px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">' . $rows . '</table></td></tr>'
        . '<tr><td class="pad" bgcolor="#fffaea" style="padding:16px 36px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>'
        . '<td bgcolor="#f0e7cb" style="' . $sans . 'padding:22px 24px;border-radius:12px;font-size:16px;line-height:27px;color:#0a2216;word-break:break-word;">'
        . '<span style="display:block;margin-bottom:8px;font-size:14px;line-height:22px;color:#55675c;">Message</span>' . nl2br($e($message)) . '</td></tr></table></td></tr>'
        . '<tr><td class="pad btn" bgcolor="#fffaea" style="padding:26px 36px 36px;border-radius:0 0 16px 16px;">'
        . '<a href="' . $e($mailto) . '" style="' . $sans . 'display:inline-block;padding:15px 28px;border-radius:10px;background-color:#ea5a2c;font-size:16px;line-height:22px;font-weight:bold;color:#0a2216;text-decoration:none;">Reply to ' . $e($first) . ' &rarr;</a></td></tr>'

        . '<tr><td class="pad" align="center" style="' . $sans . 'padding:20px 36px 4px;font-size:13px;line-height:20px;color:#55675c;">Sent from the contact form on your portfolio. You can also just press Reply.</td></tr>'
        . '</table></td></tr></table></body></html>';
}
