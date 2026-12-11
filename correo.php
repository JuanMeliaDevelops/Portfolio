<?php
// Formulario de contacto del portfolio. Responde "1" si se envió, "0" si no.
// Necesita un hosting con PHP + mail(); en GitHub Pages no corre (el JS ofrece mailto).
//
// Protecciones, en orden:
//   1. Solo POST y solo desde el propio sitio (encabezado Origin/Referer).
//   2. Honeypot: campo "website" oculto que solo completan los bots.
//   3. Validación de cada campo y limpieza de saltos de línea (evita inyectar encabezados).
//   4. Mensajes con muchos links se descartan (el spam típico).
//   5. Límite de envíos por hora, por IP y en total.
//   6. Después del aviso, confirmación automática a quien escribió (mail/respuesta.php).

header('Content-Type: text/plain; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); exit('0'); }

// 1. Los bots que le pegan directo al archivo no mandan el encabezado del sitio.
$origen = $_SERVER['HTTP_ORIGIN'] ?? $_SERVER['HTTP_REFERER'] ?? '';
$host   = strtolower((string)(parse_url($origen, PHP_URL_HOST) ?: ''));
if (!in_array($host, ['bymeliadesign.com', 'www.bymeliadesign.com'], true)) { http_response_code(403); exit('0'); }

// 2. Honeypot: se responde "1" para que el bot crea que funcionó.
if (!empty($_POST['website'])) { exit('1'); }

// 3. Validación
// Si el texto no llega en UTF-8 (clientes viejos), se convierte: si no, la ñ y los acentos salen como "?".
$utf8  = fn($v) => mb_check_encoding((string)$v, 'UTF-8') ? (string)$v : mb_convert_encoding((string)$v, 'UTF-8', 'Windows-1252');
$clean = fn($v, $max) => trim(mb_substr(str_replace(["\r", "\n"], ' ', $utf8($v ?? '')), 0, $max));

$name    = $clean($_POST['name'] ?? '', 120);
$email   = filter_var(trim($_POST['email'] ?? ''), FILTER_VALIDATE_EMAIL);
$subject = $clean($_POST['subject'] ?? '', 160);
$message = trim(mb_substr($utf8($_POST['message'] ?? ''), 0, 5000));

if (mb_strlen($name) < 2 || !$email || mb_strlen($subject) < 3 || mb_strlen($message) < 10) {
  http_response_code(422);
  exit('0');
}

// 4. Más de tres links en un mensaje de contacto es spam casi siempre.
if (preg_match_all('~https?://|www\.~i', "$name $subject $message") > 3) { http_response_code(422); exit('0'); }

// 5. Límite por hora: 5 por IP y 40 en total. Se guarda fuera de la carpeta pública.
$ip      = trim(explode(',', $_SERVER['HTTP_X_FORWARDED_FOR'] ?? $_SERVER['REMOTE_ADDR'] ?? '0')[0]);
$archivo = sys_get_temp_dir() . '/portfolio-contacto-' . md5(__DIR__) . '.json';
$ahora   = time();
$fh      = @fopen($archivo, 'c+');
if ($fh && flock($fh, LOCK_EX)) {
  $envios = json_decode(stream_get_contents($fh) ?: '[]', true) ?: [];
  $envios = array_values(array_filter($envios, fn($e) => $ahora - ($e[0] ?? 0) < 3600));
  $deEstaIp = count(array_filter($envios, fn($e) => ($e[1] ?? '') === md5($ip)));
  if ($deEstaIp >= 5 || count($envios) >= 40) {
    flock($fh, LOCK_UN); fclose($fh);
    http_response_code(429);
    exit('0');
  }
  $envios[] = [$ahora, md5($ip)];
  ftruncate($fh, 0); rewind($fh); fwrite($fh, json_encode($envios));
  flock($fh, LOCK_UN); fclose($fh);
}

$to      = 'contact@bymeliadesign.com';   // casilla del dominio; Hostinger la reenvía al mail personal
$asunto  = '=?UTF-8?B?' . base64_encode("Portfolio: $name — $subject") . '?=';
$cuerpo  = "Nuevo mensaje desde el portfolio\n\n"
         . "Nombre: $name\nEmail: $email\nAsunto: $subject\n\n$message\n";

// Versión con diseño (mail/contacto.html). Si la plantilla no está, sale solo el texto.
$esc       = fn($v) => htmlspecialchars($v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
$plantilla = @file_get_contents(__DIR__ . '/mail/contacto.html');
$html      = $plantilla ? strtr($plantilla, [
  '{{name}}'    => $esc($name),
  '{{email}}'   => $esc($email),
  '{{subject}}' => $esc($subject),
  '{{message}}' => nl2br($esc($message)),
  '{{date}}'    => (new DateTime('now', new DateTimeZone('America/Argentina/Buenos_Aires')))->format('d/m/Y · H:i'),
  '{{reply}}'   => $esc('mailto:' . $email . '?subject=' . rawurlencode('Re: ' . $subject)),
]) : '';

$base = [
  'From: Portfolio <contact@bymeliadesign.com>',   // el remitente tiene que ser una casilla real del dominio
  "Reply-To: $email",
  // Copia directa al mail personal: el filtro de entrada de la casilla a veces rechaza estos
  // avisos como spam (5.7.1) y entonces el reenvío nunca sale. Con la copia no se pierde ninguno.
  'Bcc: juanimeliausa@gmail.com',
  'MIME-Version: 1.0',
];
if ($html) {
  $sep     = 'pf-' . bin2hex(random_bytes(12));
  $parte   = fn($tipo, $contenido) => "--$sep\r\nContent-Type: $tipo; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n"
                                    . chunk_split(base64_encode($contenido));
  $headers = implode("\r\n", array_merge($base, ["Content-Type: multipart/alternative; boundary=\"$sep\""]));
  $cuerpo  = $parte('text/plain', $cuerpo) . $parte('text/html', $html) . "--$sep--\r\n";
} else {
  $headers = implode("\r\n", array_merge($base, ['Content-Type: text/plain; charset=UTF-8']));
}

$ok = mail($to, $asunto, $cuerpo, $headers, '-fcontact@bymeliadesign.com');

// 6. Confirmación automática a quien escribió (mail/respuesta.php), en el idioma en que veía el sitio.
//    Solo si el aviso salió; si algo falla acá, el formulario igual responde bien.
if ($ok) {
  try {
    require_once __DIR__ . '/mail/respuesta.php';
    pf_respuesta(($_POST['lang'] ?? '') === 'en' ? 'en' : 'es', $name, $email, $subject, $message);
  } catch (Throwable $e) {}
}

echo $ok ? '1' : '0';
