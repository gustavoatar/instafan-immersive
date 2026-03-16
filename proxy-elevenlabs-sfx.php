<?php
/**
 * ElevenLabs SFX proxy: serve from audio/sfx/ or generate via API and cache.
 *
 * GET ?scene=ancient_arid_ruins&sfx=sand_rock
 * - If audio/sfx/{scene}_{sfx}.mp3 exists → stream it.
 * - Else call ElevenLabs sound-generation API, save to that path, then stream.
 *
 * API KEY: Set ELEVENLABS_API_KEY in your environment so it is never committed.
 * - MAMP: Create a file that runs before this (e.g. set ELEVENLABS_API_KEY in
 *   Apache env or in a bootstrap). Or use putenv in a shared include.
 * - CLI/cron: export ELEVENLABS_API_KEY=your_key
 * If the key is missing and a file is requested that doesn't exist, we return 503.
 */
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
  http_response_code(204);
  exit;
}
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
  http_response_code(405);
  header('Content-Type: application/json');
  echo json_encode(['error' => 'Method not allowed']);
  exit;
}

$scene = isset($_GET['scene']) ? preg_replace('/[^a-z0-9_]/', '', $_GET['scene']) : '';
$sfx   = isset($_GET['sfx'])   ? preg_replace('/[^a-z0-9_]/', '', $_GET['sfx'])   : '';
if ($scene === '' || $sfx === '') {
  http_response_code(400);
  header('Content-Type: application/json');
  echo json_encode(['error' => 'Missing or invalid scene/sfx']);
  exit;
}

$baseDir = __DIR__ . '/audio/sfx';
$filename = $scene . '_' . $sfx . '.mp3';
$filepath = $baseDir . '/' . $filename;

if (file_exists($filepath) && is_readable($filepath)) {
  header('Content-Type: audio/mpeg');
  header('Content-Length: ' . filesize($filepath));
  readfile($filepath);
  exit;
}

$apiKey = getenv('ELEVENLABS_API_KEY');
if ($apiKey === false || $apiKey === '') {
  $apiKey = isset($_ENV['ELEVENLABS_API_KEY']) ? $_ENV['ELEVENLABS_API_KEY'] : '';
}
if ($apiKey === '') {
  $envCandidates = ['.env', 'environ.env', 'environ.env.txt'];
  foreach ($envCandidates as $name) {
    $envFile = __DIR__ . '/' . $name;
    if (is_file($envFile) && is_readable($envFile)) {
      $lines = file($envFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
      foreach ($lines as $line) {
        $line = trim($line);
        if ($line === '' || strpos($line, '#') === 0) continue;
        if (preg_match('/^ELEVENLABS_API_KEY=(.+)$/', $line, $m)) {
          $apiKey = trim($m[1], " \t\"'");
          break 2;
        }
      }
    }
  }
}
if ($apiKey === '') {
  http_response_code(503);
  header('Content-Type: application/json');
  echo json_encode([
    'error' => 'SFX not found and API key not set. Create a .env file in this folder with: ELEVENLABS_API_KEY=your_key (see ELEVENLABS_SETUP.txt)',
  ]);
  exit;
}

$prompts = [
  'ancient_arid_ruins_sand_rock'   => 'Sand kicking on hard rock, desert wind, dry and granular, short',
  'ancient_arid_ruins_canvas_flap'=> 'Canvas tent flap fluttering in wind, desert, short',
  'ancient_arid_ruins_lizard'     => 'Small lizard scurrying over dry rocks, desert, very short',
  'urban_oasis_bird_chirp'        => 'Single bird chirp in a quiet park, peaceful, short',
  'urban_oasis_gravel'            => 'Footsteps on gravel path, park, short',
  'urban_oasis_bike_bell'         => 'Distant bicycle bell ding, urban park, short',
  'windy_waterfront_seagull'      => 'Seagull cry over water, windy, short',
  'windy_waterfront_rigging'      => 'Metal boat rigging clanking against mast, waterfront, short',
  'windy_waterfront_foghorn'      => 'Distant foghorn, low and resonant, short',
  'bustling_city_square_day_vendor' => 'Street vendor shouting once, busy square, short',
  'bustling_city_square_day_pigeons' => 'Pigeons fluttering and cooing, city square, short',
  'bustling_city_square_day_street_music' => 'A few notes from a street musician, outdoor, short',
  'lakeside_cabin_dawn_loon'     => 'Distant loon call, calm lake at dawn, short',
  'lakeside_cabin_dawn_water_lap'=> 'Water lapping gently on shore, lake, short',
];
$key = $scene . '_' . $sfx;
$text = isset($prompts[$key]) ? $prompts[$key] : "Short ambient sound effect: {$sfx} in {$scene}, 3 seconds";

$body = json_encode([
  'text' => $text,
  'duration_seconds' => 4,
]);

$ch = curl_init('https://api.elevenlabs.io/v1/sound-generation');
curl_setopt_array($ch, [
  CURLOPT_POST => true,
  CURLOPT_POSTFIELDS => $body,
  CURLOPT_HTTPHEADER => [
    'Content-Type: application/json',
    'xi-api-key: ' . $apiKey,
  ],
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_TIMEOUT => 30,
]);

$audio = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($audio === false || $httpCode !== 200) {
  http_response_code($httpCode >= 400 ? 502 : 502);
  header('Content-Type: application/json');
  echo json_encode(['error' => 'ElevenLabs request failed or returned non-200']);
  exit;
}

if (!is_dir($baseDir)) {
  @mkdir($baseDir, 0755, true);
}
if (is_dir($baseDir) && is_writable($baseDir)) {
  @file_put_contents($filepath, $audio);
}

header('Content-Type: audio/mpeg');
header('Content-Length: ' . strlen($audio));
echo $audio;
