<?php
/**
 * Proxy for local AI (ngrok/LM Studio) to avoid CORS when the app runs on a different port.
 * Forwards POST requests to the configured OpenAI-compatible /v1/chat/completions endpoint.
 */
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
  http_response_code(204);
  exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  http_response_code(405);
  echo json_encode(['error' => 'Method not allowed']);
  exit;
}

$body = file_get_contents('php://input');
// Forward to local model exposed via ngrok (OpenAI-compatible API)
$url = 'https://sherilyn-biostatic-hang.ngrok-free.dev/v1/chat/completions';

// #region agent log
@file_put_contents(
  __DIR__ . '/.cursor/debug-4ae5ca.log',
  json_encode([
    'sessionId' => '4ae5ca',
    'runId' => 'pre-fix',
    'hypothesisId' => 'H2-H4',
    'location' => 'proxy-lmstudio.php:beforeCurl',
    'message' => 'Proxy received request',
    'data' => ['targetUrl' => $url, 'bodyPresent' => $body !== false && $body !== ''],
    'timestamp' => round(microtime(true) * 1000),
  ]) . PHP_EOL,
  FILE_APPEND
);
// #endregion

$ch = curl_init($url);
curl_setopt_array($ch, [
  CURLOPT_POST => true,
  CURLOPT_POSTFIELDS => $body,
  CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_TIMEOUT => 30,
]);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

// #region agent log
@file_put_contents(
  __DIR__ . '/.cursor/debug-4ae5ca.log',
  json_encode([
    'sessionId' => '4ae5ca',
    'runId' => 'pre-fix',
    'hypothesisId' => 'H2-H4',
    'location' => 'proxy-lmstudio.php:afterCurl',
    'message' => 'Proxy upstream response',
    'data' => ['httpCode' => $httpCode, 'responseSnippet' => $response !== false ? substr($response, 0, 160) : null],
    'timestamp' => round(microtime(true) * 1000),
  ]) . PHP_EOL,
  FILE_APPEND
);
// #endregion

if ($response === false) {
  http_response_code(502);
  echo json_encode(['error' => 'Local AI unreachable. Is your ngrok tunnel running?']);
  exit;
}

// If upstream returned HTML (e.g. ngrok error page ERR_NGROK_3200), return clean JSON so the app doesn't show raw HTML
$trimmed = trim($response);
if (stripos($trimmed, '<!DOCTYPE') === 0 || stripos($trimmed, '<html') === 0 || strpos($trimmed, 'ERR_NGROK') !== false) {
  http_response_code(502);
  echo json_encode([
    'error' => 'Local AI tunnel is not running. Start LM Studio and your ngrok tunnel, then try again.',
  ]);
  exit;
}

http_response_code($httpCode);
echo $response;
