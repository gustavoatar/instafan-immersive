<?php
/**
 * Mapillary API proxy: fetch images by bounding box so the client never sees the token.
 * GET ?lat=...&lng=... or ?bbox=minLon,minLat,maxLon,maxLat
 * Returns JSON: { "data": [ { "id", "thumb_1024_url", "thumb_2048_url" }, ... ] } or { "error": "..." }
 *
 * API: https://www.mapillary.com/developer/api-documentation
 * Token: Set MAPILLARY_CLIENT_TOKEN in .env or environ.env.txt (same folder as this file).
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

$token = getenv('MAPILLARY_CLIENT_TOKEN');
if ($token === false || $token === '') {
  $token = isset($_ENV['MAPILLARY_CLIENT_TOKEN']) ? $_ENV['MAPILLARY_CLIENT_TOKEN'] : '';
}
if ($token === '') {
  $envCandidates = ['.env', 'environ.env', 'environ.env.txt'];
  foreach ($envCandidates as $name) {
    $envFile = __DIR__ . '/' . $name;
    if (is_file($envFile) && is_readable($envFile)) {
      $lines = file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
      foreach ($lines as $line) {
        $line = trim($line);
        if ($line === '' || strpos($line, '#') === 0) continue;
        if (preg_match('/^MAPILLARY_CLIENT_TOKEN=(.+)$/', $line, $m)) {
          $token = trim($m[1], " \t\"'");
          break 2;
        }
      }
    }
  }
}

if ($token === '') {
  http_response_code(503);
  echo json_encode([
    'error' => 'Mapillary token not set. Add MAPILLARY_CLIENT_TOKEN to .env (see .env.example).',
  ]);
  exit;
}

$bbox = isset($_GET['bbox']) ? $_GET['bbox'] : '';
if ($bbox === '' && isset($_GET['lat'], $_GET['lng'])) {
  $lat = (float) $_GET['lat'];
  $lng = (float) $_GET['lng'];
  $delta = 0.005; // ~0.01 deg² area to stay under API limit
  $bbox = ($lng - $delta) . ',' . ($lat - $delta) . ',' . ($lng + $delta) . ',' . ($lat + $delta);
}

if ($bbox === '') {
  http_response_code(400);
  echo json_encode(['error' => 'Missing bbox or lat+lng']);
  exit;
}

$fields = 'id,thumb_1024_url,thumb_2048_url,thumb_256_url,thumb_original_url,is_pano,captured_at,creator,compass_angle,computed_compass_angle,geometry,computed_geometry,sequence,width,height,camera_type,make,model';
$url = 'https://graph.mapillary.com/images?access_token=' . urlencode($token)
  . '&fields=' . urlencode($fields)
  . '&bbox=' . urlencode($bbox)
  . '&limit=5';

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
  echo json_encode(['error' => 'Mapillary request failed']);
  exit;
}

$json = json_decode($body, true);
if (isset($json['data']) && is_array($json['data'])) {
  usort($json['data'], function ($a, $b) {
    $aPano = !empty($a['is_pano']) ? 1 : 0;
    $bPano = !empty($b['is_pano']) ? 1 : 0;
    return $bPano - $aPano;
  });
  $body = json_encode($json);
}

http_response_code($code);
echo $body;
