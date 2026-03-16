<?php
/**
 * Pixabay API proxy: fetch videos or images so the client never sees the API key.
 * GET ?type=videos&q=keyword&per_page=N  or  ?type=images&q=keyword&per_page=N
 * Returns the Pixabay API JSON response (passthrough).
 * Key: Set PIXABAY_API or PIXABAY_API_KEY in .env or environ.env.txt (same folder as this file).
 * API: https://pixabay.com/api/docs/
 */
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
  http_response_code(204);
  exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
  http_response_code(405);
  echo json_encode(['error' => 'Method not allowed']);
  exit;
}

$key = getenv('PIXABAY_API');
if ($key === false || $key === '') $key = getenv('PIXABAY_API_KEY');
if ($key === false || $key === '') $key = isset($_ENV['PIXABAY_API']) ? $_ENV['PIXABAY_API'] : (isset($_ENV['PIXABAY_API_KEY']) ? $_ENV['PIXABAY_API_KEY'] : '');
if ($key === '') {
  $envCandidates = ['.env', 'environ.env', 'environ.env.txt'];
  foreach ($envCandidates as $name) {
    $envFile = __DIR__ . '/' . $name;
    if (is_file($envFile) && is_readable($envFile)) {
      $lines = file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
      foreach ($lines as $line) {
        $line = trim($line);
        if ($line === '' || strpos($line, '#') === 0) continue;
        if (preg_match('/^PIXABAY_API(?:_KEY)?=(.+)$/', $line, $m)) {
          $key = trim($m[1], " \t\"'");
          break 2;
        }
      }
    }
  }
}

if ($key === '') {
  http_response_code(503);
  echo json_encode(['error' => 'Pixabay API key not set. Add PIXABAY_API to .env or environ.env.txt']);
  exit;
}

$type = isset($_GET['type']) ? strtolower($_GET['type']) : 'images';
$q = isset($_GET['q']) ? trim($_GET['q']) : 'travel';
$perPage = isset($_GET['per_page']) ? max(3, min(200, (int) $_GET['per_page'])) : 20;

if ($type === 'videos') {
  $url = 'https://pixabay.com/api/videos/?key=' . urlencode($key) . '&q=' . urlencode($q) . '&per_page=' . $perPage;
} else {
  $url = 'https://pixabay.com/api/?key=' . urlencode($key) . '&q=' . urlencode($q) . '&per_page=' . $perPage . '&image_type=photo';
}

$ch = curl_init($url);
curl_setopt_array($ch, [
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_FOLLOWLOCATION => true,
  CURLOPT_TIMEOUT => 15,
]);
$body = curl_exec($ch);
$code = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($body === false) {
  http_response_code(502);
  echo json_encode(['error' => 'Pixabay request failed']);
  exit;
}

http_response_code($code);
echo $body;
