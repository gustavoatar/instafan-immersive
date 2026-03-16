// Shared data / API layer for Instafan Vue
// Wraps Google Places, Wikipedia proxy, and media providers into
// simple functions the store and components can call.

const GOOGLE_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_KEY;
const PEXELS_API_KEY = import.meta.env.VITE_PEXELS_API_KEY;
const PIXABAY_API_KEY = import.meta.env.VITE_PIXABAY_API_KEY;

// Basic guard so we fail gracefully in dev if keys are missing.
function ensureKey(key, name) {
  if (!key) {
    console.warn(`[travelData] Missing ${name} – requests will be skipped.`);
    return false;
  }
  return true;
}

/**
 * Resolve a free‑form place query into:
 * - mapTarget lat/lng
 * - formatted address / editorial summary
 * - a small set of cinematic slides (text + video URLs)
 */
export async function searchDestination(query) {
  const trimmed = (query || '').trim();
  if (!trimmed) {
    return {
      mapTarget: { lat: 0, lng: 0 },
      address: 'Unknown destination',
      wikiExtract: 'Search for a destination to begin.',
      slides: [],
    };
  }

  let mapTarget = { lat: 0, lng: 0 };
  let destAddress = 'Unknown destination';
  let wikiExtract = 'A fascinating global destination.';

  // 0. Places:searchText for lat/lng + address + editorial summary
  if (ensureKey(GOOGLE_API_KEY, 'VITE_GOOGLE_MAPS_KEY')) {
    try {
      const geoRes = await fetch('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': GOOGLE_API_KEY,
          'X-Goog-FieldMask': 'places.location,places.formattedAddress,places.editorialSummary',
        },
        body: JSON.stringify({ textQuery: trimmed }),
      });
      const geoData = await geoRes.json();
      const place = geoData.places && geoData.places[0];
      if (place && place.location) {
        mapTarget = {
          lat: place.location.latitude,
          lng: place.location.longitude,
        };
        destAddress = place.formattedAddress || trimmed;
        if (place.editorialSummary && place.editorialSummary.text) {
          wikiExtract = place.editorialSummary.text;
        }
      } else {
        // soft fallback so the rest of the pipeline still runs
        console.warn('[travelData] No places results for query:', trimmed);
      }
    } catch (e) {
      console.warn('[travelData] Places searchText failed', e);
    }
  }

  // 1. Wikipedia extract via same PHP proxy used in the classic HTML demo.
  try {
    const wkRes = await fetch(
      `/proxy-wikipedia.php?lat=${mapTarget.lat}&lng=${mapTarget.lng}&name=${encodeURIComponent(
        trimmed,
      )}`,
    );
    if (wkRes.ok) {
      const wkData = await wkRes.json();
      if (wkData && wkData.extract) {
        wikiExtract = wkData.extract;
      }
    }
  } catch (e) {
    console.warn('[travelData] Wikipedia proxy failed', e);
  }

  // 2. Media pipeline – prefer UHD / HD Pexels, then Pixabay.
  const videos = [];

  if (ensureKey(PEXELS_API_KEY, 'VITE_PEXELS_API_KEY')) {
    try {
      const pxRes = await fetch(
        `https://api.pexels.com/videos/search?query=${encodeURIComponent(
          trimmed,
        )}&per_page=10&size=large`,
        { headers: { Authorization: PEXELS_API_KEY } },
      );
      if (pxRes.ok) {
        const pxData = await pxRes.json();
        (pxData.videos || []).forEach((v) => {
          const file =
            (v.video_files || []).find((f) => f.quality === 'uhd') ||
            (v.video_files || []).find((f) => f.quality === 'hd') ||
            (v.video_files || [])[0];
          if (file && file.link) {
            videos.push(file.link);
          }
        });
      }
    } catch (e) {
      console.warn('[travelData] Pexels video search failed', e);
    }
  }

  if (ensureKey(PIXABAY_API_KEY, 'VITE_PIXABAY_API_KEY')) {
    try {
      const pbRes = await fetch(
        `https://pixabay.com/api/videos/?key=${PIXABAY_API_KEY}&q=${encodeURIComponent(
          trimmed,
        )}&video_type=film&per_page=10`,
      );
      if (pbRes.ok) {
        const pbData = await pbRes.json();
        (pbData.hits || []).forEach((hit) => {
          const url = hit?.videos?.large?.url;
          if (url) {
            videos.push(url);
          }
        });
      }
    } catch (e) {
      console.warn('[travelData] Pixabay video search failed', e);
    }
  }

  // Backup clips if we found nothing.
  const media = videos.length
    ? videos
    : [
        'https://videos.pexels.com/video-files/3204908/3204908-uhd_2560_1440_25fps.mp4',
        'https://videos.pexels.com/video-files/2855212/2855212-uhd_3840_2160_24fps.mp4',
      ];

  const slides = [];

  slides.push({
    category: 'Overview',
    title: trimmed.toUpperCase(),
    desc: wikiExtract,
    videoUrl: null,
    meta: {
      lat: mapTarget.lat,
      lng: mapTarget.lng,
      address: destAddress,
      summary: wikiExtract,
    },
  });

  if (media[0]) {
    slides.push({
      category: 'Atmosphere',
      title: 'The Vibe',
      desc: 'A vast immersive expanse.',
      videoUrl: media[0],
    });
  }
  if (media[1]) {
    slides.push({
      category: 'Details',
      title: 'Close up',
      desc: 'Intricate details of this destination.',
      videoUrl: media[1],
    });
  }
  if (media[2]) {
    slides.push({
      category: 'Moments',
      title: 'Perspective',
      desc: 'See the location in a stunning new light.',
      videoUrl: media[2],
    });
  }

  return {
    mapTarget,
    address: destAddress,
    wikiExtract,
    slides,
  };
}

/**
 * Fetch nearby Places (hiking vs sightseeing) around a mapTarget.
 * Returns a normalized list suitable for both planner list + map overlays.
 */
export async function fetchNearbyPlaces(mapTarget, category = 'hiking') {
  if (!ensureKey(GOOGLE_API_KEY, 'VITE_GOOGLE_MAPS_KEY')) return [];
  if (!mapTarget || !mapTarget.lat || !mapTarget.lng) return [];

  let primaryTypes = [];
  if (category === 'hiking') {
    primaryTypes = ['hiking_area', 'national_park', 'park', 'nature_reserve'];
  } else {
    primaryTypes = ['tourist_attraction', 'museum', 'historical_landmark', 'monument'];
  }

  const body = {
    locationRestriction: {
      circle: {
        center: { latitude: mapTarget.lat, longitude: mapTarget.lng },
        radius: 50000,
      },
    },
    includedPrimaryTypes: primaryTypes,
    maxResultCount: 16,
  };

  try {
    const res = await fetch('https://places.googleapis.com/v1/places:searchNearby', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': GOOGLE_API_KEY,
        'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.location',
      },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!data.places) return [];

    return data.places.map((p) => ({
      id: p.id,
      name: p.displayName?.text || 'Unknown',
      address: p.formattedAddress || '',
      lat: p.location?.latitude,
      lng: p.location?.longitude,
    }));
  } catch (e) {
    console.warn('[travelData] Places searchNearby failed', e);
    return [];
  }
}

/**
 * Build a rich context object suitable for Learn / AI prompts.
 * This intentionally mirrors the design.html shape, but keeps
 * it framework-agnostic so both the classic HTML app and Vue app
 * could use it.
 */
export function buildContextForAI({ originalSearchTerm, mapTarget, address, nearbyPlaces }) {
  const nearbyNames = (nearbyPlaces || []).slice(0, 5).map((p) => p.name);

  return {
    original_search_term: originalSearchTerm || '',
    landmark_name: address || '',
    city_region: null,
    country: null,
    lat: mapTarget?.lat ?? null,
    lng: mapTarget?.lng ?? null,
    user_lat: null,
    user_lng: null,
    distance_km: null,
    driving_minutes: null,
    place_types: null,
    hours: null,
    nearby_highlights: nearbyNames,
  };
}

