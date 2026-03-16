<?php
/**
 * Build SFX library: request each scene+sfx from the proxy so it generates and caches
 * missing files. Run once (or when you add new scene/sfx keys).
 *
 * CLI:  php build-sfx-library.php [baseUrl]
 *       e.g. php build-sfx-library.php http://localhost:8888/peopleandplaces-google-maps
 *
 * Browser: open build-sfx-library.php?run=1
 *          (uses current site as base URL; ensure .env is set so the proxy can generate)
 */

$sceneSfx = [
  'ancient_arid_ruins' => ['sand_rock', 'canvas_flap', 'lizard'],
  'urban_oasis' => ['bird_chirp', 'gravel', 'bike_bell'],
  'windy_waterfront' => ['seagull', 'rigging', 'foghorn'],
  'bustling_city_square_day' => ['vendor', 'pigeons', 'street_music'],
  'lakeside_cabin_dawn' => ['loon', 'water_lap'],
];

if (php_sapi_name() === 'cli') {
  $base = $argv[1] ?? 'http://localhost:8888/peopleandplaces-google-maps';
  $base = rtrim($base, '/');
  $isCli = true;
} else {
  if (empty($_GET['run'])) {
    header('Content-Type: text/plain; charset=utf-8');
    echo "Add ?run=1 to build the SFX library (proxy will generate missing files).\n";
    exit;
  }
  $base = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] === 'on' ? 'https' : 'http')
    . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost')
    . dirname($_SERVER['SCRIPT_NAME'] ?? '');
  $base = rtrim($base, '/');
  $isCli = false;
  header('Content-Type: text/plain; charset=utf-8');
}

$proxy = $base . '/proxy-elevenlabs-sfx.php';
$total = 0;
$ok = 0;
$skip = 0;
$fail = 0;

foreach ($sceneSfx as $scene => $keys) {
  foreach ($keys as $sfx) {
    $total++;
    $url = $proxy . '?scene=' . rawurlencode($scene) . '&sfx=' . rawurlencode($sfx);
    if ($isCli) {
      echo "{$scene} / {$sfx} ... ";
    }
    $ctx = stream_context_create(['http' => ['timeout' => 35]]);
    $body = @file_get_contents($url, false, $ctx);
    $code = isset($http_response_header[0]) ? (int)preg_replace('/.* (\d+) .*/', '$1', $http_response_header[0]) : 0;
    if ($code === 200 && $body && strlen($body) > 100) {
      $ok++;
      if ($isCli) echo "OK\n";
    } elseif ($code === 200 && $body && strlen($body) < 100) {
      $skip++;
      if ($isCli) echo "cached/short\n";
    } else {
      $fail++;
      if ($isCli) echo "fail ({$code})\n";
    }
    if (!$isCli) {
      flush();
    }
  }
}

if ($isCli) {
  echo "\nDone: {$ok} generated/served, {$skip} short/cached, {$fail} failed (total {$total}).\n";
  if ($fail > 0) {
    echo "If you see failures: add ELEVENLABS_API_KEY to .env (or environ.env) and run again.\n";
  }
} else {
  echo "Done: {$ok} generated/served, {$skip} short/cached, {$fail} failed (total {$total}).\n";
  if ($fail > 0) {
    echo "\nSome failed. Add ELEVENLABS_API_KEY to .env or environ.env (see ELEVENLABS_SETUP.txt) and run again.\n";
  } else {
    echo "\nAll set. Check the audio/sfx/ folder for the MP3 files.\n";
  }
}
