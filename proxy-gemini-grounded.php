<?php
/**
 * Grounded Gemini proxy for concept6: overview, immerse_lines, poi_summary.
 * Accepts POST JSON: { mode, context: { editorialSummary, wikipediaExtract, placeDetails? }, prompt? }
 * Returns { text } or { summary } (for POI compatibility). Uses only the provided context.
 */
header('Content-Type: application/json; charset=utf-8');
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

$raw = file_get_contents('php://input');
$input = json_decode($raw, true);
if (!is_array($input)) {
  http_response_code(400);
  echo json_encode(['error' => 'Invalid JSON body']);
  exit;
}

$mode = isset($input['mode']) ? trim($input['mode']) : '';
$context = isset($input['context']) && is_array($input['context']) ? $input['context'] : [];
$customPrompt = isset($input['prompt']) ? trim($input['prompt']) : '';

function loadEnvFromFile($dir, $key) {
  foreach (['environ.env', '.env', 'environ.env.txt'] as $file) {
    $path = $dir . DIRECTORY_SEPARATOR . $file;
    if (!is_file($path) || !is_readable($path)) continue;
    $lines = @file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    if ($lines === false) continue;
    foreach ($lines as $line) {
      $line = trim($line);
      if ($line === '' || strpos($line, '#') === 0) continue;
      if (strpos($line, '=') === false) continue;
      list($k, $v) = explode('=', $line, 2);
      if (trim($k) === $key) return trim($v, " \t\"'");
    }
    break;
  }
  return null;
}

$apiKey = getenv('GEMINI_API') ?: getenv('GEMINI_API_KEY') ?: getenv('GOOGLE_API_KEY') ?: '';
if ($apiKey === '') {
  $apiKey = loadEnvFromFile(__DIR__, 'GEMINI_API')
    ?: loadEnvFromFile(__DIR__ . '/..', 'GEMINI_API')
    ?: loadEnvFromFile(__DIR__ . '/../..', 'GEMINI_API');
}
if ($apiKey === '') {
  http_response_code(503);
  echo json_encode(['error' => 'GEMINI_API not set and not found in environ.env', 'text' => null]);
  exit;
}

function buildPrompt($mode, $context, $customPrompt) {
  $editorial = isset($context['editorialSummary']) ? trim((string) $context['editorialSummary']) : '';
  $wiki = isset($context['wikipediaExtract']) ? trim((string) $context['wikipediaExtract']) : '';
  $placeDetails = isset($context['placeDetails']) && is_array($context['placeDetails']) ? $context['placeDetails'] : null;
  $weatherSummary = isset($context['weatherSummary']) ? trim((string) $context['weatherSummary']) : '';

  $placeName = isset($context['placeName']) ? trim((string) $context['placeName']) : '';
  $contextBlock = "## Context (use only this; do not invent facts)\n\n";
  if ($placeName !== '') {
    $contextBlock .= "Place (destination): " . $placeName . "\n\n";
  }
  if ($editorial !== '') {
    $contextBlock .= "Editorial summary: " . $editorial . "\n\n";
  }
  if ($wiki !== '') {
    $contextBlock .= "Wikipedia extract: " . $wiki . "\n\n";
  }
  if ($weatherSummary !== '') {
    $contextBlock .= "Current and forecast weather: " . $weatherSummary . "\n\n";
  }
  if ($placeDetails !== null) {
    $name = isset($placeDetails['name']) ? $placeDetails['name'] : $placeName;
    $contextBlock .= "Place: " . $name . "\n";
    if (!empty($placeDetails['types'])) {
      $contextBlock .= "Types: " . implode(', ', (array) $placeDetails['types']) . "\n";
    }
    if (isset($placeDetails['rating'])) {
      $contextBlock .= "Rating: " . $placeDetails['rating'] . "\n";
    }
    $summary = isset($placeDetails['generativeSummaryText']) ? trim((string) $placeDetails['generativeSummaryText']) : '';
    if ($summary !== '') {
      $contextBlock .= "Summary: " . $summary . "\n";
    }
    $hood = isset($placeDetails['neighborhoodOverview']) ? trim((string) $placeDetails['neighborhoodOverview']) : (isset($placeDetails['neighborhoodDescription']) ? trim((string) $placeDetails['neighborhoodDescription']) : '');
    if ($hood !== '') {
      $contextBlock .= "Neighborhood: " . $hood . "\n";
    }
    if (!empty($placeDetails['topReview'])) {
      $contextBlock .= "Sample review: " . $placeDetails['topReview'] . "\n";
    }
    if (!empty($placeDetails['reviews']) && is_array($placeDetails['reviews'])) {
      $reviews = array_slice($placeDetails['reviews'], 0, 2);
      foreach ($reviews as $r) {
        $text = is_string($r) ? $r : (isset($r['text']) ? $r['text'] : (isset($r['originalText']['text']) ? $r['originalText']['text'] : ''));
        if ($text !== '') $contextBlock .= "Review: " . $text . "\n";
      }
    }
  }

  if ($customPrompt !== '') {
    return $contextBlock . "\n## Instruction\n\n" . $customPrompt;
  }

  switch ($mode) {
    case 'overview':
      return $contextBlock . "\n## Instruction\n\nUsing only the context above, write one short engaging overview sentence for this destination. Do not invent facts or amenities. Output only that single sentence, no quotes or labels.";
    case 'immerse_lines':
      return $contextBlock . "\n## Instruction\n\nUsing only the context above, produce exactly three short grounded lines (one per slide). Each line must be a single sentence based on real facts from the context. Format your response as exactly three lines, one per line:\nLine 1 (The Vibe / atmosphere)\nLine 2 (Close up / detail)\nLine 3 (Perspective / moment)\nOutput only those three lines, no numbering or labels.";
    case 'poi_summary':
      return $contextBlock . "\n## Instruction\n\nUsing only this context, write a 1–2 sentence summary: best time to visit and best thing to do at this POI. Don't invent nightlife or amenities that are not in the context. Output only the summary.";
    case 'poi_nugget':
      return $contextBlock . "\n## Instruction\n\nUsing only this context, write exactly one short tip or nugget for this place (e.g. \"Hike in the day\", \"Go in the morning for whale watching\", \"Peak sunset view at 6:42 PM\"). One phrase or short sentence only. Do not invent facts. Output only the nugget.";
    case 'destination_weather_practicals':
      return $contextBlock . "\n## Instruction\n\nUsing only the context above (including the weather summary), output exactly three short lines. One line per topic. Do not use numbers or labels in the output. Output only:\nLine 1: When is the best time to go weather-wise (one short sentence).\nLine 2: What to wear for a visit (one short sentence).\nLine 3: What to bring (one short sentence).";
    case 'immerse_weather_slides':
      return $contextBlock . "\n## Instruction\n\nUsing only the context above (including the weather summary), write exactly three blocks of text (one per slide). Each block must answer in 2–4 sentences, in the voice indicated: (1) what the weather will be, (2) when is the best time to go weather-wise, (3) what to wear, (4) what to bring. Do not invent forecasts or seasons; use only the provided weather and place context.\n\nFormat your response with exactly these delimiters so it can be split:\n\nBlock 1:\n[2–4 sentences for The Vibe – atmosphere/mood]\n\nBlock 2:\n[2–4 sentences for Close up – concrete detail]\n\nBlock 3:\n[2–4 sentences for Perspective – big picture/moment]\n\nOutput only the three blocks with the \"Block 1:\", \"Block 2:\", \"Block 3:\" labels.";
    default:
      return $contextBlock . "\n## Instruction\n\nUsing only the context above, write a brief, accurate summary. Do not invent facts.";
  }
}

$prompt = buildPrompt($mode, $context, $customPrompt);

$model = 'gemini-1.5-flash';
$url = "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key=" . urlencode($apiKey);
$payload = [
  'contents' => [
    ['parts' => [['text' => $prompt]]]
  ],
  'generationConfig' => [
    'temperature' => 0.4,
    'maxOutputTokens' => 512,
    'topP' => 0.95,
  ],
];

$ch = curl_init($url);
curl_setopt_array($ch, [
  CURLOPT_POST => true,
  CURLOPT_POSTFIELDS => json_encode($payload),
  CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_TIMEOUT => 25,
]);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

if ($response === false) {
  http_response_code(502);
  echo json_encode(['error' => 'Gemini request failed', 'text' => null, 'summary' => null]);
  exit;
}

$data = json_decode($response, true);
$text = null;
if (isset($data['candidates'][0]['content']['parts'][0]['text'])) {
  $text = trim($data['candidates'][0]['content']['parts'][0]['text']);
}
if (isset($data['error'])) {
  http_response_code(400);
  echo json_encode(['error' => $data['error']['message'] ?? 'Gemini error', 'text' => $text, 'summary' => $text]);
  exit;
}

echo json_encode([
  'text' => $text,
  'summary' => $text,
], JSON_UNESCAPED_UNICODE);
