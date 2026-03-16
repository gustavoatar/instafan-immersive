<?php
/**
 * Proxy for Wikipedia API (geosearch + extract) to avoid CORS and set a proper User-Agent.
 * GET params: lat, lng, name (optional place name for fallback search).
 * Returns JSON: { "title", "extract", "url" } or { "empty": true } or { "error": "..." }.
 */
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');

$lat = isset($_GET['lat']) ? (float) $_GET['lat'] : null;
$lng = isset($_GET['lng']) ? (float) $_GET['lng'] : null;
$name = isset($_GET['name']) ? trim($_GET['name']) : '';

$userAgent = 'Instafan/1.0 (Local development; Wikipedia location info)';

function wikiGet($url, $userAgent) {
  $ch = curl_init($url);
  curl_setopt_array($ch, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 8,
    CURLOPT_HTTPHEADER => ["User-Agent: $userAgent"],
  ]);
  $body = curl_exec($ch);
  $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
  curl_close($ch);
  return [$code, $body];
}

function jsonOut($data) {
  echo json_encode($data, JSON_UNESCAPED_UNICODE);
  exit;
}

// 1) Prefer search by place name first so we get the destination article (e.g. "Washington, D.C.") not a random nearby result
$pageId = null;
$pageTitle = null;

if ($name !== '') {
  $searchUrl = 'https://en.wikipedia.org/w/api.php?' . http_build_query([
    'action' => 'query',
    'list' => 'search',
    'srsearch' => $name,
    'srlimit' => 1,
    'format' => 'json',
  ]);
  list($code, $body) = wikiGet($searchUrl, $userAgent);
  if ($code === 200 && $body) {
    $data = json_decode($body, true);
    if (!empty($data['query']['search'][0]['title'])) {
      $pageTitle = $data['query']['search'][0]['title'];
      $pageId = (int) $data['query']['search'][0]['pageid'];
    }
  }
}

// 2) Fallback: geosearch by coordinates if we have no result from name
if (($pageId === null || $pageTitle === null) && $lat !== null && $lng !== null && abs($lat) <= 90 && abs($lng) <= 180) {
  $coord = $lat . '|' . $lng;
  $geoUrl = 'https://en.wikipedia.org/w/api.php?' . http_build_query([
    'action' => 'query',
    'list' => 'geosearch',
    'gscoord' => $coord,
    'gsradius' => 500,
    'gslimit' => 3,
    'format' => 'json',
  ]);
  list($code, $body) = wikiGet($geoUrl, $userAgent);
  if ($code === 200 && $body) {
    $data = json_decode($body, true);
    if (!empty($data['query']['geosearch'][0])) {
      $first = $data['query']['geosearch'][0];
      $pageId = (int) $first['pageid'];
      $pageTitle = $first['title'];
    }
  }
}

if ($pageId === null || $pageTitle === null) {
  jsonOut(['empty' => true]);
}

// 3) Get extract for the page
$extractUrl = 'https://en.wikipedia.org/w/api.php?' . http_build_query([
  'action' => 'query',
  'prop' => 'extracts',
  'exintro' => true,
  'explaintext' => true,
  'exsentences' => 4,
  'pageids' => $pageId,
  'format' => 'json',
]);
list($code, $body) = wikiGet($extractUrl, $userAgent);
if ($code !== 200 || !$body) {
  jsonOut(['error' => 'Could not fetch article']);
}
$data = json_decode($body, true);
$extract = isset($data['query']['pages'][$pageId]['extract'])
  ? trim($data['query']['pages'][$pageId]['extract'])
  : '';
if ($extract === '') {
  jsonOut(['empty' => true]);
}

$wikiUrl = 'https://en.wikipedia.org/wiki/' . rawurlencode(str_replace(' ', '_', $pageTitle));
jsonOut([
  'title' => $pageTitle,
  'extract' => $extract,
  'url' => $wikiUrl,
]);
