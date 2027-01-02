<?php
// Respuesta automática a quien completa el formulario: "gracias, te respondo pronto", con una
// copia corta de su mensaje y la estética del portfolio (plantilla mail/gracias.html).
// La llama correo.php solo después de que el aviso salió bien. Nunca hace fallar el formulario.

if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') === basename(__FILE__)) { http_response_code(404); exit; }

function pf_respuesta(string $lang, string $name, string $email, string $subject, string $message): bool {
  try {
    $en  = $lang === 'en';
    $esc = fn($v) => htmlspecialchars((string) $v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    $one = fn($v) => trim((string) preg_replace('/[\x00-\x1F\x7F]+/u', ' ', (string) $v));

    $email = $one($email);
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) return false;
    $name    = $one($name);
    $subject = $one($subject);
    $first   = $name !== '' ? preg_split('/\s+/u', $name)[0] : '';
    // Copia corta: que no sirva para rebotar textos largos a terceros
    $copy = mb_strlen($message) > 600 ? rtrim(mb_substr($message, 0, 600)) . '…' : $message;

    $t = $en ? [
      'asunto'  => 'Got your message — Juani Melia',
      'status'  => 'Message received',
      'kicker'  => 'Thanks for writing',
      'heading' => 'Thanks for reaching out,',
      'intro'   => 'Your message reached me and I’ll get back to you shortly.',
      'label'   => 'Your message',
      'outro'   => 'If you want to add anything, just reply to this email and it comes straight to me.',
      'cta'     => 'See my work',
      'url'     => 'https://bymeliadesign.com/en/#work',
      'footer'  => 'Automatic confirmation from <a href="https://bymeliadesign.com/en/" style="color:#55534f;text-decoration:underline;">bymeliadesign.com</a>. If it wasn’t you who wrote, you can ignore this email.',
      'hola'    => 'Thanks for reaching out' . ($first !== '' ? ", $first" : '') . '.',
      'firma'   => "Juani Melia\nProduct Designer · Creative Technologist\nhttps://bymeliadesign.com/en/",
    ] : [
      'asunto'  => 'Recibí tu mensaje — Juani Melia',
      'status'  => 'Mensaje recibido',
      'kicker'  => 'Gracias por escribir',
      'heading' => 'Gracias por escribirme,',
      'intro'   => 'Tu mensaje me llegó y te respondo a la brevedad.',
      'label'   => 'Tu mensaje',
      'outro'   => 'Si querés sumar algo, respondé este mail y me llega directo.',
      'cta'     => 'Ver mis trabajos',
      'url'     => 'https://bymeliadesign.com/#work',
      'footer'  => 'Confirmación automática de <a href="https://bymeliadesign.com/" style="color:#55534f;text-decoration:underline;">bymeliadesign.com</a>. Si no fuiste vos quien escribió, ignorá este mail.',
      'hola'    => 'Gracias por escribirme' . ($first !== '' ? ", $first" : '') . '.',
      'firma'   => "Juani Melia\nProduct Designer · Creative Technologist\nhttps://bymeliadesign.com/",
    ];

    $texto = $t['hola'] . "\n\n" . $t['intro'] . "\n\n" . $t['label'] . ":\n" . $subject . "\n" . $copy
           . "\n\n" . $t['outro'] . "\n\n" . $t['firma'] . "\n";

    $plantilla = @file_get_contents(__DIR__ . '/gracias.html');
    $html = $plantilla ? strtr($plantilla, [
      '{{lang}}'      => $en ? 'en' : 'es',
      '{{title}}'     => $esc($t['asunto']),
      '{{preheader}}' => $esc($t['intro']),
      '{{status}}'    => $esc($t['status']),
      '{{kicker}}'    => $esc($t['kicker']),
      '{{heading}}'   => $esc($t['heading']),
      '{{name}}'      => $esc($first !== '' ? $first : ($en ? 'friend' : 'hola')),
      '{{intro}}'     => $esc($t['intro']),
      '{{label}}'     => $esc($t['label']),
      '{{subject}}'   => $esc($subject),
      '{{message}}'   => nl2br($esc($copy)),
      '{{outro}}'     => $esc($t['outro']),
      '{{cta}}'       => $esc($t['cta']),
      '{{cta_url}}'   => $t['url'],
      '{{footer}}'    => $t['footer'],
    ]) : '';

    $headers = [
      'From: Juani Melia <contact@bymeliadesign.com>',
      'Reply-To: Juani Melia <contact@bymeliadesign.com>',
      'Auto-Submitted: auto-replied',
      'X-Auto-Response-Suppress: All',
      'MIME-Version: 1.0',
    ];
    if ($html !== '') {
      $sep   = 'pf-ar-' . bin2hex(random_bytes(12));
      $parte = fn($tipo, $contenido) => "--$sep\r\nContent-Type: $tipo; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"
                                     . chunk_split(base64_encode($contenido));
      $headers[] = "Content-Type: multipart/alternative; boundary=\"$sep\"";
      $cuerpo = $parte('text/plain', $texto) . $parte('text/html', $html) . "--$sep--\r\n";
    } else {
      $headers[] = 'Content-Type: text/plain; charset=UTF-8';
      $cuerpo = $texto;
    }

    $asunto = '=?UTF-8?B?' . base64_encode($t['asunto']) . '?=';
    return @mail($email, $asunto, $cuerpo, implode("\r\n", $headers), '-fcontact@bymeliadesign.com');
  } catch (Throwable $e) {
    return false;
  }
}
