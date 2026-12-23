<?php
// Servidor MCP de solo lectura del portfolio (https://bymeliadesign.com/mcp).
// Transporte "Streamable HTTP" en su forma más simple: cada POST trae un mensaje JSON-RPC y
// la respuesta sale como JSON (sin sesiones ni SSE). No escribe nada ni manda mails: solo
// devuelve los datos públicos de data/sitio.json (la misma fuente del JSON-LD y llms.txt).
// Tarjeta del servidor: /.well-known/mcp/server-card.json

const MCP_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const SERVER_INFO  = ['name' => 'bymeliadesign-portfolio', 'title' => 'Juani Melia — Portfolio', 'version' => '1.0.0'];

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept, Authorization, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID');
header('Access-Control-Expose-Headers: Mcp-Session-Id');
header('X-Robots-Tag: noindex');

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'OPTIONS') { http_response_code(204); exit; }
if ($method === 'DELETE')  { http_response_code(405); header('Allow: POST'); exit; }
if ($method !== 'POST') {
  // Sin stream SSE: el protocolo pide 405 para GET. Se agrega una explicación para humanos.
  http_response_code(405);
  header('Allow: POST');
  header('Content-Type: application/json; charset=utf-8');
  echo json_encode([
    'message'    => 'MCP endpoint (Streamable HTTP). Send JSON-RPC 2.0 messages with POST.',
    'serverCard' => 'https://bymeliadesign.com/.well-known/mcp/server-card.json',
    'tools'      => ['get_profile', 'list_projects', 'get_contact_info'],
  ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
  exit;
}

$raw = file_get_contents('php://input', false, null, 0, 65536);
$msg = json_decode((string) $raw, true);
header('Content-Type: application/json; charset=utf-8');

if (!is_array($msg)) {
  echo json_encode(['jsonrpc' => '2.0', 'id' => null, 'error' => ['code' => -32700, 'message' => 'Parse error']]);
  exit;
}

$data = json_decode((string) @file_get_contents(__DIR__ . '/data/sitio.json'), true) ?: [];

// Lotes (versiones viejas del protocolo): se responde cada mensaje que tenga id.
$isBatch = array_keys($msg) === range(0, count($msg) - 1);
$out = [];
foreach ($isBatch ? $msg : [$msg] as $m) {
  $r = is_array($m) ? mcp_handle($m, $data) : mcp_error(null, -32600, 'Invalid Request');
  if ($r !== null) $out[] = $r;
}
if (!$out) { http_response_code(202); exit; }   // solo notificaciones
echo json_encode($isBatch ? $out : $out[0], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);

/* ---------------------------------------------------------------------------------------- */

function mcp_error($id, int $code, string $text): array {
  return ['jsonrpc' => '2.0', 'id' => $id, 'error' => ['code' => $code, 'message' => $text]];
}

function mcp_result($id, array $result): array {
  return ['jsonrpc' => '2.0', 'id' => $id, 'result' => (object) $result];
}

function mcp_handle(array $m, array $data): ?array {
  $id     = $m['id'] ?? null;
  $method = (string) ($m['method'] ?? '');
  $params = is_array($m['params'] ?? null) ? $m['params'] : [];
  if (!array_key_exists('id', $m)) return null;                 // notificación: sin respuesta

  switch ($method) {
    case 'initialize':
      $asked = (string) ($params['protocolVersion'] ?? '');
      return mcp_result($id, [
        'protocolVersion' => in_array($asked, MCP_VERSIONS, true) ? $asked : MCP_VERSIONS[0],
        'capabilities'    => ['tools' => ['listChanged' => false]],
        'serverInfo'      => SERVER_INFO,
        'instructions'    => 'Public, read-only information about Juani Melia, a product designer and creative technologist in Buenos Aires, Argentina: profile, projects and how to get in touch. Every tool accepts lang "es" or "en".',
      ]);
    case 'ping':
      return mcp_result($id, []);
    case 'tools/list':
      return mcp_result($id, ['tools' => mcp_tools()]);
    case 'tools/call':
      $name = (string) ($params['name'] ?? '');
      $args = is_array($params['arguments'] ?? null) ? $params['arguments'] : [];
      $res  = mcp_call($name, $args, $data);
      if ($res === null) return mcp_error($id, -32602, "Unknown tool: $name");
      return mcp_result($id, [
        'content'           => [['type' => 'text', 'text' => json_encode($res, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)]],
        'structuredContent' => ['result' => $res],
        'isError'           => false,
      ]);
    case 'resources/list':
      return mcp_result($id, ['resources' => []]);
    case 'prompts/list':
      return mcp_result($id, ['prompts' => []]);
    default:
      return mcp_error($id, -32601, "Method not found: $method");
  }
}

function mcp_tools(): array {
  $lang = ['lang' => ['type' => 'string', 'enum' => ['es', 'en'], 'description' => 'Answer language (default: en)']];
  $ro   = ['readOnlyHint' => true, 'openWorldHint' => false];
  return [
    [
      'name' => 'get_profile', 'title' => 'Profile',
      'description' => 'Who Juani Melia is: role, summary, services, skills, availability, location, CV and profile links.',
      'inputSchema' => ['type' => 'object', 'properties' => (object) $lang, 'additionalProperties' => false],
      'annotations' => $ro,
    ],
    [
      'name' => 'list_projects', 'title' => 'Projects',
      'description' => 'Juani Melia’s projects (web apps, client websites, UX/UI and industrial design) with type, year, description and link.',
      'inputSchema' => ['type' => 'object', 'properties' => (object) ($lang + ['featured_only' => ['type' => 'boolean', 'description' => 'Only the featured case studies']]), 'additionalProperties' => false],
      'annotations' => $ro,
    ],
    [
      'name' => 'get_contact_info', 'title' => 'Contact',
      'description' => 'How to contact Juani Melia for a project or a job offer.',
      'inputSchema' => ['type' => 'object', 'properties' => (object) $lang, 'additionalProperties' => false],
      'annotations' => $ro,
    ],
  ];
}

function mcp_pick($v, string $l) {
  return is_array($v) && isset($v['es']) ? ($v[$l] ?? $v['es']) : $v;
}

function mcp_call(string $name, array $args, array $data): ?array {
  $l    = ($args['lang'] ?? 'en') === 'es' ? 'es' : 'en';
  $site = $data['site'] ?? 'https://bymeliadesign.com';
  $p    = $data['person'] ?? [];
  $home = $site . ($l === 'en' ? '/en/' : '/');

  if ($name === 'get_profile') {
    return array_merge(['name' => $p['name'] ?? 'Juani Melia'], $p[$l] ?? [], [
      'location' => ($p['city'] ?? '') . ', Argentina',
      'email'    => $p['email'] ?? '',
      'cv'       => $site . ($p['cv'][$l] ?? ''),
      'profiles' => $p['sameAs'] ?? [],
      'site'     => $home,
    ]);
  }
  if ($name === 'list_projects') {
    $only = !empty($args['featured_only']);
    $list = [];
    foreach ($data['projects'] ?? [] as $pr) {
      if ($only && empty($pr['featured'])) continue;
      $item = [
        'name'        => mcp_pick($pr['name'] ?? '', $l),
        'type'        => mcp_pick($pr['type'] ?? '', $l),
        'description' => mcp_pick($pr['description'] ?? '', $l),
        'url'         => $pr['url'] ?? '',
      ];
      if (!empty($pr['year'])) $item['year'] = $pr['year'];
      if (!empty($pr['code'])) $item['code'] = $pr['code'];
      $list[] = $item;
    }
    return ['projects' => $list];
  }
  if ($name === 'get_contact_info') {
    return [
      'email'       => $p['email'] ?? '',
      'contactForm' => $home . '#contact',
      'linkedin'    => $p['sameAs'][0] ?? '',
      'timezone'    => $p['timezone'] ?? '',
      'languages'   => ['Spanish', 'English'],
    ];
  }
  return null;
}
