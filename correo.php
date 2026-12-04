<?php
// Formulario de contacto del portfolio. Responde "1" si se envió, "0" si no.
// Necesita un hosting con PHP + mail(); en GitHub Pages no corre (el JS ofrece mailto).

header('Content-Type: text/plain; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); exit('0'); }

// Honeypot: los bots completan este campo, las personas no lo ven.
if (!empty($_POST['website'])) { exit('1'); }

$clean = fn($v, $max) => trim(mb_substr(str_replace(["\r", "\n"], ' ', (string)($v ?? '')), 0, $max));

$name    = $clean($_POST['name'] ?? '', 120);
$email   = filter_var(trim($_POST['email'] ?? ''), FILTER_VALIDATE_EMAIL);
$subject = $clean($_POST['subject'] ?? '', 160);
$message = trim(mb_substr((string)($_POST['message'] ?? ''), 0, 5000));

if ($name === '' || !$email || $subject === '' || mb_strlen($message) < 10) {
  http_response_code(422);
  exit('0');
}

$to      = 'contact@bymeliadesign.com';   // casilla del dominio; Hostinger la reenvía al mail personal
$asunto  = '=?UTF-8?B?' . base64_encode("Portfolio: $name — $subject") . '?=';
$cuerpo  = "Nuevo mensaje desde el portfolio\n\n"
         . "Nombre: $name\nEmail: $email\nAsunto: $subject\n\n$message\n";
$headers = implode("\r\n", [
  'From: Portfolio <contact@bymeliadesign.com>',   // el remitente tiene que ser una casilla real del dominio
  "Reply-To: $email",
  'MIME-Version: 1.0',
  'Content-Type: text/plain; charset=UTF-8',
  'X-Mailer: PHP/' . phpversion(),
]);

echo mail($to, $asunto, $cuerpo, $headers, '-fcontact@bymeliadesign.com') ? '1' : '0';
