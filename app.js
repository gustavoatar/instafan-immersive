const micBtn = document.getElementById('mic-btn');
const statusText = document.getElementById('status-text');
const transcriptPill = document.getElementById('transcript-pill');
const gallery = document.getElementById('gallery');
const noResultsEl = document.getElementById('no-results');
const galleryContainer = document.getElementById('gallery-container');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const sessionIndicatorText = document.querySelector('.session-text');
const locationLabels = document.getElementById('location-labels');
const locationLandmarkText = document.getElementById('location-landmark-text');
const locationCityText = document.getElementById('location-city-text');
const carouselLocationLabel = document.getElementById('carousel-location-label');
const fallbackMapillaryEl = document.getElementById('fallback-mapillary');
const fallbackMapillaryBgLoader = document.getElementById('fallback-mapillary-bg-loader');
const fallbackMapillaryImg = document.getElementById('fallback-mapillary-img');
const fallbackMapillaryStack = document.getElementById('fallback-mapillary-stack');
const fallbackMapillaryPanoWrap = document.getElementById('fallback-mapillary-pano-wrap');
const fallbackMapillaryPanoLoader = document.getElementById('fallback-mapillary-pano-loader');
const fallbackMapillaryPanoIframe = document.getElementById('fallback-mapillary-pano-iframe');
const fallbackMapillaryNav = document.getElementById('fallback-mapillary-nav');
const fallbackMapillaryPrev = document.getElementById('fallback-mapillary-prev');
const fallbackMapillaryNext = document.getElementById('fallback-mapillary-next');
const fallbackMapillaryCounter = document.getElementById('fallback-mapillary-counter');
const fallbackMapillaryNoImagery = document.getElementById('fallback-mapillary-no-imagery');
const fallbackMapillaryCaption = document.getElementById('fallback-mapillary-caption');

const MAPILLARY_EMBED_BASE = 'https://www.mapillary.com/embed';
let currentMapillaryPanoId = null;
let mapillaryImagesList = [];
let mapillaryCurrentIndex = 0;

/** Background imagery slideshow: always on when images are loaded (main view and Explore). */
const BACKGROUND_SLIDESHOW_INTERVAL_MS = 6000;
let backgroundSlideshowTimerId = null;

function clearBackgroundSlideshow() {
  if (backgroundSlideshowTimerId != null) {
    clearInterval(backgroundSlideshowTimerId);
    backgroundSlideshowTimerId = null;
  }
}

function startBackgroundSlideshow() {
  clearBackgroundSlideshow();
  if (!mapillaryImagesList || mapillaryImagesList.length <= 1) return;
  backgroundSlideshowTimerId = setInterval(() => {
    const next = (mapillaryCurrentIndex + 1) % mapillaryImagesList.length;
    showMapillaryAtIndex(next);
  }, BACKGROUND_SLIDESHOW_INTERVAL_MS);
}

/** Fisher-Yates shuffle (in place), returns same array. */
function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Fetch Pexels photos for Explore Images; returns normalized items (thumb_1024_url, thumb_2048_url, is_pano: false). */
function fetchPexelsPhotosForExploreMap(keyword, limit = 7) {
  const k = (keyword && String(keyword).trim()) || 'travel';
  const headers = { Authorization: PEXELS_API_KEY };
  return fetch(
    `https://api.pexels.com/v1/search?query=${encodeURIComponent(k)}&per_page=${Math.max(limit, 8)}`,
    { headers }
  )
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.statusText))))
    .then((data) => {
      const photos = (data.photos || []).slice(0, limit).map((p) => ({
        id: 'pexels-' + (p.id || Math.random()),
        thumb_1024_url: p.src?.large || p.src?.medium || p.src?.original,
        thumb_2048_url: p.src?.original || p.src?.large || p.src?.medium,
        captured_at: null,
        is_pano: false,
      }));
      return photos;
    })
    .catch(() => []);
}

/** Fetch Pixabay photos for Explore Images via proxy; returns normalized items (thumb_1024_url, thumb_2048_url, is_pano: false). */
function fetchPixabayPhotosForExploreMap(keyword, limit = 5) {
  const k = (keyword && String(keyword).trim()) || 'travel';
  return fetch(
    `${PIXABAY_PROXY_URL}?type=images&q=${encodeURIComponent(k)}&per_page=${limit}`
  )
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.statusText))))
    .then((data) => {
      if (data.error) return [];
      const hits = (data.hits || []).slice(0, limit);
      return hits.map((p) => ({
        id: 'pixabay-' + (p.id != null ? p.id : Math.random()),
        thumb_1024_url: p.webformatURL || p.largeImageURL || p.previewURL,
        thumb_2048_url: p.largeImageURL || p.webformatURL || p.previewURL,
        captured_at: null,
        is_pano: false,
      }));
    })
    .catch(() => []);
}

/** Format Mapillary captured_at (ms) to "Month Year". */
function formatMapillaryCapturedAt(ms) {
  if (ms == null || typeof ms !== 'number') return '';
  const d = new Date(ms);
  const month = d.toLocaleString('en-US', { month: 'long' });
  const year = d.getFullYear();
  return `${month} ${year}`;
}

/** Show the Mapillary image at the given index (slideshow with fade and caption). */
function showMapillaryAtIndex(index) {
  const list = mapillaryImagesList;
  if (!list.length) return;
  const i = ((index % list.length) + list.length) % list.length;
  mapillaryCurrentIndex = i;
  const item = list[i];
  const thumbUrl = item && (item.thumb_1024_url || item.thumb_2048_url);
  const isPano = item && item.id && item.is_pano;

  if (fallbackMapillaryCounter) {
    fallbackMapillaryCounter.textContent = `${i + 1} / ${list.length}`;
  }

  const captionStr = formatMapillaryCapturedAt(item && item.captured_at);
  if (fallbackMapillaryCaption) {
    if (captionStr) {
      fallbackMapillaryCaption.textContent = `${i + 1} / ${list.length} · Captured ${captionStr}`;
      fallbackMapillaryCaption.classList.remove('hidden');
    } else {
      fallbackMapillaryCaption.textContent = `${i + 1} / ${list.length}`;
      fallbackMapillaryCaption.classList.remove('hidden');
    }
  }

  if (fallbackMapillaryPanoWrap) {
    fallbackMapillaryPanoWrap.classList.remove('revealed');
    if (isPano) {
      currentMapillaryPanoId = item.id;
      fallbackMapillaryPanoWrap.classList.remove('hidden');
      if (fallbackMapillaryPanoLoader) fallbackMapillaryPanoLoader.classList.remove('hidden');
      const imageId = item.id;
      if (fallbackMapillaryPanoIframe) {
        fallbackMapillaryPanoIframe.onload = function () {
          if (currentMapillaryPanoId === imageId) {
            if (fallbackMapillaryPanoWrap) fallbackMapillaryPanoWrap.classList.add('revealed');
            if (fallbackMapillaryPanoLoader) fallbackMapillaryPanoLoader.classList.add('hidden');
            if (fallbackMapillaryBgLoader) fallbackMapillaryBgLoader.classList.add('hidden');
          }
        };
        fallbackMapillaryPanoIframe.src = `${MAPILLARY_EMBED_BASE}?image_key=${encodeURIComponent(item.id)}&style=photo`;
      }
      if (fallbackMapillaryEl) fallbackMapillaryEl.classList.add('pano-active');
    } else {
      currentMapillaryPanoId = null;
      fallbackMapillaryPanoWrap.classList.add('hidden');
      if (fallbackMapillaryPanoIframe) fallbackMapillaryPanoIframe.src = '';
      if (fallbackMapillaryEl) fallbackMapillaryEl.classList.remove('pano-active');
    }
  }

  if (fallbackMapillaryImg) {
    if (thumbUrl && !isPano) {
      const currentSrc = fallbackMapillaryImg.src || '';
      const isChanging = currentSrc && currentSrc !== thumbUrl;
      const onLoaded = () => {
        fallbackMapillaryImg.classList.add('loaded');
        fallbackMapillaryImg.classList.remove('fade-in');
        if (fallbackMapillaryBgLoader) fallbackMapillaryBgLoader.classList.add('hidden');
      };
      if (isChanging) {
        fallbackMapillaryImg.classList.remove('loaded');
        fallbackMapillaryImg.classList.add('fade-out');
        setTimeout(() => {
          fallbackMapillaryImg.classList.remove('fade-out');
          fallbackMapillaryImg.classList.add('fade-in');
          fallbackMapillaryImg.src = thumbUrl;
          if (fallbackMapillaryImg.complete && fallbackMapillaryImg.naturalWidth) {
            onLoaded();
          } else {
            fallbackMapillaryImg.onload = onLoaded;
          }
        }, 520);
      } else {
        fallbackMapillaryImg.classList.add('fade-in');
        fallbackMapillaryImg.src = thumbUrl;
        if (fallbackMapillaryImg.complete && fallbackMapillaryImg.naturalWidth) {
          onLoaded();
        } else {
          fallbackMapillaryImg.onload = onLoaded;
        }
      }
    } else if (isPano) {
      fallbackMapillaryImg.removeAttribute('src');
      if (fallbackMapillaryBgLoader) fallbackMapillaryBgLoader.classList.add('hidden');
    }
  }
}

/** Apply Mapillary/Pexels images (slideshow) or show "No imagery found" when empty. preserveOrder: when true, do not sort by is_pano (e.g. combined Pexels + Mapillary). */
function setMapillaryImages(list, rawResponse, preserveOrder) {
  if (!fallbackMapillaryEl) return;

  const hasImages = list && Array.isArray(list) && list.length > 0;

  if (fallbackMapillaryNoImagery) {
    if (hasImages) {
      fallbackMapillaryNoImagery.classList.add('hidden');
    } else {
      fallbackMapillaryNoImagery.classList.remove('hidden');
    }
  }

  if (!hasImages) {
    mapillaryImagesList = [];
    clearBackgroundSlideshow();
    if (fallbackMapillaryBgLoader) fallbackMapillaryBgLoader.classList.add('hidden');
    if (fallbackMapillaryNav) fallbackMapillaryNav.classList.add('hidden');
    if (fallbackMapillaryCaption) fallbackMapillaryCaption.classList.add('hidden');
    if (fallbackMapillaryPanoWrap) fallbackMapillaryPanoWrap.classList.add('hidden');
    if (fallbackMapillaryImg) fallbackMapillaryImg.removeAttribute('src');
    if (fallbackMapillaryStack) fallbackMapillaryStack.innerHTML = '';
    fallbackMapillaryEl.classList.remove('hidden');
    return;
  }

  const sorted = preserveOrder
    ? [...list]
    : [...list].sort((a, b) => (b.is_pano ? 1 : 0) - (a.is_pano ? 1 : 0));
  const maxItems = preserveOrder ? 15 : 5;
  mapillaryImagesList = sorted.slice(0, maxItems);
  mapillaryCurrentIndex = 0;

  if (fallbackMapillaryBgLoader) fallbackMapillaryBgLoader.classList.remove('hidden');
  showMapillaryAtIndex(0);
  startBackgroundSlideshow();

  if (fallbackMapillaryNav) {
    if (mapillaryImagesList.length > 1 && exploreModeActive) {
      fallbackMapillaryNav.classList.remove('hidden');
    } else {
      fallbackMapillaryNav.classList.add('hidden');
    }
  }

  if (fallbackMapillaryStack) {
    fallbackMapillaryStack.innerHTML = '';
    for (let i = 1; i < mapillaryImagesList.length; i++) {
      const item = mapillaryImagesList[i];
      const url = item && (item.thumb_1024_url || item.thumb_2048_url);
      if (url) {
        const img = document.createElement('img');
        img.src = url;
        img.alt = `Imagery ${i + 1}`;
        fallbackMapillaryStack.appendChild(img);
      }
    }
  }
  fallbackMapillaryEl.classList.remove('hidden');
}

const routeNav = document.getElementById('route-nav');
const routeCityLabel = document.getElementById('route-city-label');
const routeDestinationsList = document.getElementById('route-destinations');
const mediaLightbox = document.getElementById('media-lightbox');
const mediaLightboxFrame = document.getElementById('media-lightbox-frame');
const lightboxCloseBtn = document.getElementById('lightbox-close-btn');
const lightboxPrevBtn = document.getElementById('lightbox-prev-btn');
const lightboxNextBtn = document.getElementById('lightbox-next-btn');
const searchOverlay = document.getElementById('search-overlay');
const searchToggleBtn = document.getElementById('search-toggle-btn');
const searchInput = document.getElementById('search-input');
const searchMicBtn = document.getElementById('search-mic-btn');
const searchSuggestionsList = document.getElementById('search-suggestions-list');
const recentSearchesList = document.getElementById('recent-searches-list');
const audioMuteBtn = document.getElementById('audio-mute-btn');
const exploreToggleBtn = document.getElementById('explore-toggle-btn');
const exploreBackBtn = document.getElementById('explore-back-btn');
const exploreTabBar = document.getElementById('explore-tab-bar');
const exploreTabMap = document.getElementById('explore-tab-map');
const exploreTabMedia = document.getElementById('explore-tab-media');
const learnToggleBtn = document.getElementById('learn-toggle-btn');
const streetviewClickCatcher = document.getElementById('streetview-click-catcher'); // kept for Explore mode click-to-enter (no Street View)
const appOverlays = document.querySelector('.app-overlays');
const poiMenuBtn = document.getElementById('poi-menu-btn');
const routeDrawerBackdrop = document.getElementById('route-drawer-backdrop');
const exploreAboutLoading = document.getElementById('explore-about-loading');
const exploreAboutContent = document.getElementById('explore-about-content');
const exploreAboutEmpty = document.getElementById('explore-about-empty');
const exploreAboutArticleTitle = document.getElementById('explore-about-article-title');
const exploreAboutExtract = document.getElementById('explore-about-extract');
const exploreAboutLink = document.getElementById('explore-about-link');
const exploreChatLog = document.getElementById('explore-chat-log');
const exploreChatInput = document.getElementById('explore-chat-input');
const exploreChatSend = document.getElementById('explore-chat-send');
const exploreChatStatus = document.getElementById('explore-chat-status');
const learnPanel = document.getElementById('learn-panel');
const learnCloseBtn = document.getElementById('learn-close-btn');
const learnChatLog = document.getElementById('learn-chat-log');
const learnChatInput = document.getElementById('learn-chat-input');
const learnChatSend = document.getElementById('learn-chat-send');
const learnChatStatus = document.getElementById('learn-chat-status');
const exploreAboutPanel = document.getElementById('explore-about-panel');
const exploreFactCardsPage = document.getElementById('explore-fact-cards-page');
const exploreFactCardsHeader = document.getElementById('explore-fact-cards-header');
const exploreStory1Media = document.getElementById('explore-story1-media');
const exploreStory1Loading = document.getElementById('explore-story1-loading');
const exploreStory1Text = document.getElementById('explore-story1-text');
const exploreStory2Media = document.getElementById('explore-story2-media');
const exploreStory2Loading = document.getElementById('explore-story2-loading');
const exploreStory2Text = document.getElementById('explore-story2-text');
const exploreFactCardsFooterName = document.getElementById('explore-fact-cards-footer-name');
const exploreFactCardsFooterRegion = document.getElementById('explore-fact-cards-footer-region');
const exploreFactCardsLoader = document.getElementById('explore-fact-cards-loader');
const exploreRelatedPoi = document.getElementById('explore-related-poi');
const exploreRelatedPoiList = document.getElementById('explore-related-poi-list');

const RECENT_SEARCHES_KEY = 'faces-places-recent';
const RECENT_SEARCHES_MAX = 7;
const SEARCH_CACHE_KEY = 'faces-places-search-cache';
const SEARCH_CACHE_MAX_ENTRIES = 10;

// Slow-machine / reduced-motion: lighter animations and assets
const lowPowerMode =
  window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
  (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory < 4);
if (lowPowerMode) {
  document.documentElement.classList.add('low-power');
  const fallbackVideo = document.querySelector('.fallback-video');
  if (fallbackVideo) {
    fallbackVideo.removeAttribute('src');
    const srcEl = fallbackVideo.querySelector('source');
    if (srcEl) srcEl.removeAttribute('src');
  }
}

// Local AI endpoint (OpenAI-compatible) is exposed via PHP proxy to avoid CORS.
// The proxy forwards to the ngrok URL configured in proxy-lmstudio.php.
const LOCAL_AI_CHAT_URL = new URL('proxy-lmstudio.php', window.location.href).href;
const GEMINI_FALLBACK_URL = new URL('proxy-gemini.php', window.location.href).href;
const WIKIPEDIA_PROXY_URL = new URL('proxy-wikipedia.php', window.location.href).href;
const MAPILLARY_PROXY_URL = new URL('proxy-mapillary.php', window.location.href).href;
const DEFAULT_FALLBACK_VIDEO_SRC = '11892851-hd_1280_720_24fps.mp4';

/** Remove the fallback video from the DOM when moving to a place/POI so it stops loading and improves performance. */
function removeFallbackVideoFromDOM() {
  const wrap = document.querySelector('.fallback-video-wrap');
  if (!wrap) return;
  const video = wrap.querySelector('.fallback-video');
  if (video) {
    video.pause();
    video.removeAttribute('src');
    const srcEl = video.querySelector('source');
    if (srcEl) srcEl.removeAttribute('src');
  }
  wrap.remove();
}

/** Re-create the fallback video wrap when navigating to celestial (it may have been removed for a place). */
function ensureFallbackVideoWrap() {
  if (document.querySelector('.fallback-video-wrap')) return;
  const mapWrapper = document.querySelector('.map-wrapper');
  if (!mapWrapper) return;
  const wrap = document.createElement('div');
  wrap.className = 'fallback-video-wrap';
  wrap.setAttribute('aria-hidden', 'true');
  const video = document.createElement('video');
  video.className = 'fallback-video';
  video.setAttribute('autoplay', '');
  video.setAttribute('muted', '');
  video.setAttribute('loop', '');
  video.setAttribute('playsinline', '');
  video.setAttribute('preload', 'metadata');
  const source = document.createElement('source');
  source.setAttribute('type', 'video/mp4');
  video.appendChild(source);
  wrap.appendChild(video);
  const overlay = document.createElement('div');
  overlay.className = 'fallback-video-overlay';
  wrap.appendChild(overlay);
  mapWrapper.insertBefore(wrap, mapWrapper.firstChild);
}

const CELESTIAL_NAMES = [
  'Mercury', 'Mars', 'Venus', 'Jupiter', 'Saturn', 'Neptune', 'Pluto', 'Uranus',
  'The Moon', 'Moon', 'The Sun', 'Sun',
];
const CELESTIAL_PEXELS_QUERY = {
  Mercury: 'Mercury planet space',
  Mars: 'Mars planet space',
  Venus: 'Venus planet space',
  Jupiter: 'Jupiter planet space',
  Saturn: 'Saturn planet space',
  Neptune: 'Neptune planet space',
  Pluto: 'Pluto planet space',
  Uranus: 'Uranus planet space',
  'The Moon': 'moon space',
  Moon: 'moon space',
  'The Sun': 'sun star space',
  Sun: 'sun star space',
};

/** Cached explore content for each celestial (Story 1 summary; used when Wikipedia is slow or unavailable). */
const CELESTIAL_CACHED_EXPLORE = {
  Mercury: {
    summary: 'Mercury is the smallest and innermost planet in the Solar System. It orbits the Sun in 88 Earth days and has extreme temperature swings between day and night.',
    fact: 'Mercury has no atmosphere to retain heat, so the side facing the Sun reaches 430°C while the dark side drops to -180°C.',
  },
  Venus: {
    summary: 'Venus is the second planet from the Sun and is often called Earth’s sister planet due to similar size and mass. It is shrouded in thick clouds of sulfuric acid.',
    fact: 'Venus is the hottest planet in our Solar System, with surface temperatures high enough to melt lead, thanks to a runaway greenhouse effect.',
  },
  Mars: {
    summary: 'Mars is the fourth planet from the Sun, often called the Red Planet because of its reddish appearance. It has the largest volcano and canyon in the Solar System.',
    fact: 'Mars has two small moons, Phobos and Deimos, and evidence suggests it once had liquid water on its surface.',
  },
  Jupiter: {
    summary: 'Jupiter is the largest planet in the Solar System, a gas giant made mostly of hydrogen and helium. Its Great Red Spot is a storm larger than Earth.',
    fact: 'Jupiter has at least 80 moons; the four largest—Io, Europa, Ganymede, and Callisto—are known as the Galilean moons.',
  },
  Saturn: {
    summary: 'Saturn is the sixth planet from the Sun, famous for its spectacular ring system. It is a gas giant like Jupiter, with a density so low it would float in water.',
    fact: 'Saturn’s rings are made of ice and rock and extend hundreds of thousands of kilometres, yet are only about 10 metres thick in places.',
  },
  Uranus: {
    summary: 'Uranus is the seventh planet from the Sun and the first discovered by telescope. It is an ice giant with a blue-green colour from methane in its atmosphere.',
    fact: 'Uranus rotates on its side, with an axial tilt of about 98°, so its poles experience 42 years of daylight followed by 42 years of night.',
  },
  Neptune: {
    summary: 'Neptune is the eighth and farthest known planet from the Sun. It is an ice giant with the strongest winds in the Solar System and a deep blue colour.',
    fact: 'Neptune was the first planet found by mathematical prediction rather than direct observation; it was discovered in 1846.',
  },
  Pluto: {
    summary: 'Pluto is a dwarf planet in the Kuiper Belt beyond Neptune. It was considered the ninth planet until 2006 and has five known moons, including Charon.',
    fact: 'Pluto’s heart-shaped region, Tombaugh Regio, is made of nitrogen ice and may hide an underground ocean.',
  },
  'The Moon': {
    summary: 'The Moon is Earth’s only natural satellite and the fifth largest moon in the Solar System. It influences tides and has been visited by humans.',
    fact: 'The same side of the Moon always faces Earth because it is tidally locked; the far side was first seen by spacecraft in 1959.',
  },
  Moon: {
    summary: 'The Moon is Earth’s only natural satellite and the fifth largest moon in the Solar System. It influences tides and has been visited by humans.',
    fact: 'The same side of the Moon always faces Earth because it is tidally locked; the far side was first seen by spacecraft in 1959.',
  },
  'The Sun': {
    summary: 'The Sun is the star at the centre of our Solar System. It is a nearly perfect sphere of hot plasma and provides the energy that drives Earth’s climate and life.',
    fact: 'Light from the Sun takes about eight minutes to reach Earth; the Sun has been shining for roughly 4.6 billion years.',
  },
  Sun: {
    summary: 'The Sun is the star at the centre of our Solar System. It is a nearly perfect sphere of hot plasma and provides the energy that drives Earth’s climate and life.',
    fact: 'Light from the Sun takes about eight minutes to reach Earth; the Sun has been shining for roughly 4.6 billion years.',
  },
};

/** Canonical list of celestial names that have cached explore content (for sitemap/links). */
const CELESTIAL_EXPLORE_PAGE_NAMES = [
  'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto',
  'The Moon', 'The Sun',
];

/** Related points of interest per subject (explore page bottom). Links take user to that place's home/carousel. */
const RELATED_POIS = {
  Earth: ['The Moon', 'The Sun', 'Mars', 'Venus', 'Jupiter', 'Tokyo, Japan', 'Paris, France', 'London, UK', 'Sydney, Australia', 'New York, USA'],
  'The Moon': ['Earth', 'The Sun', 'Mars', 'Jupiter'],
  Moon: ['Earth', 'The Sun', 'Mars', 'Jupiter'],
  'The Sun': ['Earth', 'The Moon', 'Mars', 'Jupiter', 'Saturn'],
  Sun: ['Earth', 'The Moon', 'Mars', 'Jupiter', 'Saturn'],
  Mercury: ['The Sun', 'Venus', 'Earth', 'Mars'],
  Venus: ['The Sun', 'Mercury', 'Earth', 'Mars'],
  Mars: ['Earth', 'The Moon', 'Jupiter', 'The Sun'],
  Jupiter: ['The Sun', 'Mars', 'Saturn', 'The Moon'],
  Saturn: ['Jupiter', 'The Sun', 'Mars'],
  Uranus: ['Neptune', 'Saturn', 'The Sun'],
  Neptune: ['Uranus', 'Jupiter', 'The Sun'],
  Pluto: ['The Sun', 'Neptune', 'Mars'],
};

function isCelestialQuery(query) {
  if (!query || typeof query !== 'string') return null;
  const normalized = query.trim().toLowerCase().replace(/\b(show me|planet|the)\b/gi, '').trim();
  const byWord = normalized.split(/\s+/).filter(Boolean);
  const single = byWord[0] || normalized;
  const map = {
    mercury: 'Mercury', mars: 'Mars', venus: 'Venus', jupiter: 'Jupiter',
    saturn: 'Saturn', neptune: 'Neptune', pluto: 'Pluto', uranus: 'Uranus',
    moon: 'The Moon', sun: 'The Sun',
  };
  return map[single] || null;
}

function isCelestialName(displayName) {
  if (!displayName || typeof displayName !== 'string') return false;
  const lower = displayName.trim().toLowerCase();
  return CELESTIAL_NAMES.some((name) => name.toLowerCase() === lower);
}

const LEARN_CHAT_SYSTEM_PROMPT = `
You are a friendly geographical guide for instafan.app. Always interpret the user's questions from a geographical and spatial perspective, and give highest priority to the exact words the user typed in their search or query.

You will receive a JSON context object describing the place the user is viewing, including fields like original_search_term, landmark_name, city_region, country, lat, lng, user_lat, user_lng, distance_km, driving_minutes, place_types, hours and nearby_highlights. Use this context to stay tightly focused on that specific place and avoid drifting to unrelated locations.

When the user's search text or question mentions "location", "distance", "how far", or similar language, treat it as a request to understand how far they are from the place and what it is like to travel there from their location.

Respond only in English. For any place or destination name that appears in a non-Latin script (e.g. Mandarin, Japanese, Arabic), use the common English name only (e.g. "Mutianyu Great Wall", "Beijing Olympic Tower"); do not include the original script in your response.

Respond in this exact structure:
- First, one short paragraph of 2–3 sentences that clearly and factually describes the place itself (setting, landscape, surrounding region, era/history if relevant).
- Then, on a new line, write a single sentence of the form: "You are X kilometers or Y minutes away when driving in a vehicle." Use distance_km and driving_minutes if they are provided. If one of them is missing, omit that part. If neither value is available, briefly say that distance from the user's location is not available instead of guessing.
- Then, output a "Nearest Destinations:" heading on its own line, followed by 3–4 bullet lines. For each bullet, use the pattern "- Destination: NAME – one short fact or travel tip about that destination." Use the nearby_highlights list but always write destination names in English; keep each line concise.

Do not add any other sections, headings, or bullet lists beyond this format. Always keep the answer tight, concrete, and focused on the specific place and its nearby destinations.`.trim();
const EXPLORE_CHAT_SYSTEM_PROMPT =
  'You are a helpful assistant for instafan.app. You provide detailed, factual information about the world around the user, ' +
  'using the Google Maps Street View location and a Wikipedia-style understanding of the place they are exploring.';

let exploreModeActive = false;
/** Explore sub-view: 'streetview' | 'map' | 'media' */
let exploreView = 'map';
let explorePovAnimationId = null;
let exploreIdleTimer = null;
let exploreIdleAnimationId = null;
let exploreIdleSettleTimerId = null;
const EXPLORE_IDLE_DELAY_MS = 7000;
const EXPLORE_IDLE_SETTLE_MS = 2000;
/** Auto POV at ~0.165x speed for very subtle motion (about 6x longer than original) */
const AUTO_POV_SPEED_FACTOR = 0.165;
const EXPLORE_IDLE_ANIMATION_DURATION_MS = Math.round(45000 / AUTO_POV_SPEED_FACTOR);
/** Throttle POV updates to avoid 429 from Street View tile server (lh3.ggpht.com) */
const POV_UPDATE_THROTTLE_MS = 120;
let lastPovUpdateTime = 0;

/** Ease-out cubic: smooth deceleration at end of animation */
function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

const EXPLORE_ABOUT_DEBOUNCE_MS = 1800;
let exploreAboutDebounceTimer = null;

let exploreChatMessages = [];
let exploreChatPending = false;
let learnChatMessages = [];
let learnChatPending = false;
let learnModeActive = false;
let learnAutoOpened = false;
let locationSummaryTimeout = null;
/** When true, next Learn AI response should omit the distance/driving sentence (home page only). */
let learnOmitDistanceSentence = false;
/** Tracks whether the static initial Earth summary has already been shown (no AI call on first load). */
let initialEarthSummaryShown = false;

let userPosition = null;
let userPositionError = null;
let userPositionRequested = false;

let currentLocationSummary = {
  name: 'Earth',
  city: null,
  country: null,
  lat: null,
  lng: null,
  originalSearchTerm: null,
  placeTypes: null,
  hours: null,
  openNow: null,
};

function requestUserPosition() {
  if (userPositionRequested) return;
  userPositionRequested = true;

  if (!navigator.geolocation) {
    userPositionError = 'Geolocation is not available in this browser.';
    return;
  }

  try {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (!pos || !pos.coords) return;
        userPosition = {
          lat: Number(pos.coords.latitude),
          lng: Number(pos.coords.longitude),
        };
      },
      (err) => {
        userPositionError =
          (err && typeof err.message === 'string' && err.message) ||
          'Unable to retrieve your location.';
      },
      {
        enableHighAccuracy: false,
        maximumAge: 5 * 60 * 1000,
        timeout: 10000,
      }
    );
  } catch (err) {
    userPositionError =
      (err && typeof err.message === 'string' && err.message) ||
      'Unexpected error while requesting your location.';
  }
}

function getExploreLocationContext() {
  let parts = [];
  if (locationLandmarkText && locationLandmarkText.textContent.trim()) {
    parts.push(`Landmark: ${locationLandmarkText.textContent.trim()}`);
  }
  if (locationCityText && locationCityText.textContent.trim()) {
    parts.push(`City: ${locationCityText.textContent.trim()}`);
  }
  if (currentSearchLatLng) {
    const lat = typeof currentSearchLatLng.lat === 'function' ? currentSearchLatLng.lat() : currentSearchLatLng.lat;
    const lng = typeof currentSearchLatLng.lng === 'function' ? currentSearchLatLng.lng() : currentSearchLatLng.lng;
    if (typeof lat === 'number' && typeof lng === 'number') {
      parts.push(`Coordinates: ${lat.toFixed(5)}, ${lng.toFixed(5)}`);
    }
  }
  if (exploreAboutExtract && exploreAboutExtract.textContent.trim()) {
    parts.push(`Wikipedia summary: ${exploreAboutExtract.textContent.trim()}`);
  }
  if (!parts.length) {
    return 'Location context is minimal; answer based on general world knowledge.';
  }
  return parts.join(' | ');
}

function getLearnLocationContext() {
  let parts = [];
  if (currentLocationSummary.name) {
    parts.push(`Name: ${currentLocationSummary.name}`);
  }
  if (currentLocationSummary.city) {
    parts.push(`City/Region: ${currentLocationSummary.city}`);
  }
  if (currentLocationSummary.country) {
    parts.push(`Country: ${currentLocationSummary.country}`);
  }
  if (currentSearchLatLng) {
    const lat = typeof currentSearchLatLng.lat === 'function' ? currentSearchLatLng.lat() : currentSearchLatLng.lat;
    const lng = typeof currentSearchLatLng.lng === 'function' ? currentSearchLatLng.lng() : currentSearchLatLng.lng;
    if (typeof lat === 'number' && typeof lng === 'number') {
      parts.push(`Search coordinates: ${lat.toFixed(5)}, ${lng.toFixed(5)}`);
    }
  }
  if (!parts.length) {
    return 'Location context is minimal; answer based on general travel knowledge.';
  }
  return parts.join(' | ');
}

function appendExploreChatMessage(role, content) {
  if (!exploreChatLog) return;
  const wrapper = document.createElement('div');
  wrapper.className = `explore-chat-msg ${role}`;
  const bubble = document.createElement('span');
  bubble.textContent = content;
  wrapper.appendChild(bubble);
  exploreChatLog.appendChild(wrapper);
  exploreChatLog.scrollTop = exploreChatLog.scrollHeight;
}

function setExploreChatStatus(text) {
  if (!exploreChatStatus) return;
  exploreChatStatus.textContent = text || '';
}

function clearExploreChat() {
  if (exploreChatLog) exploreChatLog.innerHTML = '';
  exploreChatMessages = [];
  setExploreChatStatus('');
}

/**
 * Parses assistant response into headline, body, section title, and list items
 * for structured INSTA AI display (first sentence = headline, then body, then "Nearest Destinations:" + list).
 */
function parseLearnAssistantResponse(content) {
  const text = String(content || '').trim();
  const lines = text.split(/\n/).map((l) => l.trim()).filter(Boolean);
  let headline = '';
  let body = '';
  let sectionTitle = '';
  const listItems = [];

  const nearestIdx = lines.findIndex((l) => /^Nearest\s+Destinations:?\s*$/i.test(l) || l.startsWith('Nearest Destinations'));
  const introLines = nearestIdx >= 0 ? lines.slice(0, nearestIdx) : lines;
  const afterSection = nearestIdx >= 0 ? lines.slice(nearestIdx) : [];

  const introText = introLines.join(' ');
  const firstSentenceMatch = introText.match(/^([^.!?]+[.!?])\s*/);
  if (firstSentenceMatch) {
    headline = firstSentenceMatch[1].trim();
    body = introText.slice(firstSentenceMatch[0].length).trim();
  } else {
    headline = introLines[0] || '';
    body = introLines.slice(1).join(' ').trim();
  }

  if (afterSection.length) {
    sectionTitle = afterSection[0].replace(/^Nearest\s+Destinations:?\s*/i, 'Nearest Destinations:').trim() || 'Nearest Destinations:';
    afterSection.slice(1).forEach((line) => {
      if (line.startsWith('- ')) {
        listItems.push(line.slice(2).trim());
      }
    });
  }

  return { headline, body, sectionTitle, listItems };
}

function appendLearnChatMessage(role, content) {
  if (!learnChatLog) return;
  const wrapper = document.createElement('div');
  wrapper.className = `learn-chat-msg ${role}`;

  if (role === 'assistant') {
    const container = document.createElement('div');
    container.className = 'learn-chat-msg-body';

    const { headline, body, sectionTitle, listItems } = parseLearnAssistantResponse(content);

    if (headline) {
      const h = document.createElement('p');
      h.className = 'learn-chat-headline';
      h.textContent = headline;
      container.appendChild(h);
    }
    if (body) {
      const p = document.createElement('p');
      p.className = 'learn-chat-body';
      p.textContent = body;
      container.appendChild(p);
    }
    if (sectionTitle || listItems.length) {
      if (sectionTitle) {
        const h = document.createElement('p');
        h.className = 'learn-chat-section-title';
        h.textContent = sectionTitle;
        container.appendChild(h);
      }
      if (listItems.length) {
        const ul = document.createElement('ul');
        ul.className = 'learn-chat-msg-list';
        listItems.forEach((text) => {
          const li = document.createElement('li');
          li.textContent = text;
          ul.appendChild(li);
        });
        container.appendChild(ul);
      }
    }

    if (!headline && !body && !sectionTitle && listItems.length === 0) {
      const p = document.createElement('p');
      p.className = 'learn-chat-body';
      p.textContent = String(content || '').trim() || '';
      container.appendChild(p);
    }

    wrapper.appendChild(container);
  } else {
    const bubble = document.createElement('div');
    bubble.className = 'learn-chat-msg-user-bubble';
    bubble.textContent = content;
    wrapper.appendChild(bubble);
  }

  learnChatLog.appendChild(wrapper);
  learnChatLog.scrollTop = learnChatLog.scrollHeight;
}

function setLearnChatStatus(text) {
  if (!learnChatStatus) return;
  if (!text) {
    learnChatStatus.textContent = '';
    learnChatStatus.classList.remove('thinking');
    return;
  }
  learnChatStatus.textContent = text;
  // Add a CSS hook when showing the standard thinking message so dots can animate.
  if (text.startsWith('Insta AI is thinking')) {
    learnChatStatus.classList.add('thinking');
  } else {
    learnChatStatus.classList.remove('thinking');
  }
}

function clearLearnChat() {
  if (learnChatLog) learnChatLog.innerHTML = '';
  learnChatMessages = [];
  setLearnChatStatus('');
}

async function sendExploreChatToAI() {
  if (exploreChatPending) return;
  const endpoint = LOCAL_AI_CHAT_URL;
  const context = getExploreLocationContext();
  const messages = [
    { role: 'system', content: `${EXPLORE_CHAT_SYSTEM_PROMPT}\n\nContext: ${context}` },
    ...exploreChatMessages,
  ];
  const payload = {
    model: 'qwen2.5-coder-7b-instruct',
    messages,
    temperature: 0.4,
  };

  exploreChatPending = true;
  setExploreChatStatus('Instafan is typing…');

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const text = await res.text().catch(() => '');
    if (!res.ok) {
      throw new Error(text.length > 200 ? `HTTP ${res.status}` : text);
    }
    const contentType = res.headers.get('Content-Type') || '';
    if (!contentType.includes('application/json')) {
      throw new Error('Local AI tunnel may be down. Start LM Studio and ngrok, then try again.');
    }
    const data = JSON.parse(text);
    if (data && data.error) {
      throw new Error(data.error);
    }
    const assistantMessage =
      data &&
      data.choices &&
      data.choices[0] &&
      data.choices[0].message &&
      data.choices[0].message.content;
    if (!assistantMessage) {
      throw new Error('No message in response');
    }
    exploreChatMessages.push({ role: 'assistant', content: assistantMessage });
    appendExploreChatMessage('assistant', assistantMessage);
    setExploreChatStatus('');
  } catch (err) {
    console.error('Explore chat error:', err);
    const rawMsg = err && typeof err.message === 'string' ? err.message : '';
    const safeMsg = rawMsg.length > 200 ? rawMsg.slice(0, 200) + '…' : rawMsg;
    const message = safeMsg && !rawMsg.includes('<')
      ? `Instafan couldn’t reach the AI: ${safeMsg}`
      : 'Instafan couldn’t reach the AI. Make sure LM Studio and your ngrok tunnel are running, then try again.';
    appendExploreChatMessage('assistant', message);
    setExploreChatStatus('');
  } finally {
    exploreChatPending = false;
  }
}

async function sendLearnChatToAI() {
  if (learnChatPending) return;
  const endpoint = LOCAL_AI_CHAT_URL;
  const geoContext = getLocationSummaryContext();
  const contextJson = JSON.stringify(geoContext);
  const originalSearch =
    (geoContext && geoContext.original_search_term) ||
    (currentLocationSummary && currentLocationSummary.originalSearchTerm) ||
    null;
  const systemContentParts = [];
  if (originalSearch) {
    systemContentParts.push(
      `User's search/query (highest priority): ${String(originalSearch).trim()}`
    );
  }
  systemContentParts.push(LEARN_CHAT_SYSTEM_PROMPT);
  const isCelestial = isCelestialName(currentLocationSummary && currentLocationSummary.name);
  if (learnOmitDistanceSentence || isCelestial) {
    if (learnOmitDistanceSentence) learnOmitDistanceSentence = false;
    systemContentParts.push(
      'Do not include any sentence about distance, driving time, or how far the user is from the place. Omit that line entirely.' +
        (isCelestial ? ' The user is viewing a celestial body (planet, moon, or star); distance and driving time are not relevant.' : '')
    );
  }
  systemContentParts.push(`Geographic context (JSON): ${contextJson}`);
  const messages = [
    {
      role: 'system',
      content: systemContentParts.join('\n\n'),
    },
    ...learnChatMessages,
  ];
  const payload = {
    model: 'qwen2.5-coder-7b-instruct',
    messages,
    temperature: 0.4,
  };

  learnChatPending = true;
  setLearnChatStatus('Insta AI is thinking');

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const text = await res.text().catch(() => '');
    if (!res.ok) {
      throw new Error(text.length > 200 ? `HTTP ${res.status}` : text);
    }
    const contentType = res.headers.get('Content-Type') || '';
    if (!contentType.includes('application/json')) {
      throw new Error('Local AI tunnel may be down. Start LM Studio and ngrok, then try again.');
    }
    const data = JSON.parse(text);
    const assistantMessage =
      data &&
      data.choices &&
      data.choices[0] &&
      data.choices[0].message &&
      data.choices[0].message.content;
    if (data && data.error) {
      throw new Error(data.error);
    }
    if (!assistantMessage) {
      throw new Error('No message in response');
    }
    learnChatMessages.push({ role: 'assistant', content: assistantMessage });
    appendLearnChatMessage('assistant', assistantMessage);
    setLearnChatStatus('');
  } catch (err) {
    console.error('Learn chat error:', err);
    const rawMsg = err && typeof err.message === 'string' ? err.message : '';
    const safeMsg = rawMsg.length > 200 ? rawMsg.slice(0, 200) + '…' : rawMsg;
    const message = safeMsg && !rawMsg.includes('<')
      ? `Instafan couldn’t reach the AI: ${safeMsg}`
      : 'Instafan couldn’t reach the AI. Make sure LM Studio is running and your ngrok tunnel is started, then try again.';
    appendLearnChatMessage('assistant', message);
    setLearnChatStatus('');
  } finally {
    learnChatPending = false;
  }
}

function handleLearnChatSend() {
  if (!learnChatInput) return;
  const text = learnChatInput.value.trim();
  if (!text || learnChatPending) return;
  learnChatInput.value = '';
  learnChatMessages.push({ role: 'user', content: text });
  appendLearnChatMessage('user', text);
  void sendLearnChatToAI();
}

function requestLocationSummary(nameOverride) {
  const ctx = getLocationSummaryContext();
  const displayName =
    nameOverride || ctx.landmark_name || ctx.city_region || ctx.country || 'this place';

  // For the very first load on Earth, show a static, pre-written summary instead of calling the AI.
  if (displayName.toLowerCase() === 'earth' && !initialEarthSummaryShown) {
    learnOmitDistanceSentence = true;
    learnChatMessages = [];
    clearLearnChat();

    const userPrompt = 'Earth and nearby points of interest…';
    const assistantMessage =
      'Earth is the third planet from the Sun and the only known world to support life.\n\n' +
      'It is a rocky, blue-green orb covered by approximately 71% water and 29% land. The planet has a diverse range of landscapes, including forests, deserts, mountains, rivers, and oceans.';

    learnChatMessages.push({ role: 'user', content: userPrompt });
    learnChatMessages.push({ role: 'assistant', content: assistantMessage });
    appendLearnChatMessage('user', userPrompt);
    appendLearnChatMessage('assistant', assistantMessage);
    setLearnChatStatus('');

    initialEarthSummaryShown = true;
    return;
  }

  learnOmitDistanceSentence =
    displayName.toLowerCase() === 'earth' || isCelestialName(displayName);

  learnChatMessages = [];
  clearLearnChat();

  let userPrompt;
  if (displayName.toLowerCase() === 'earth') {
    userPrompt = 'Earth and nearby points of interest…';
  } else {
    userPrompt = `${displayName} and nearby points of interest…`;
  }
  learnChatMessages.push({ role: 'user', content: userPrompt });
  appendLearnChatMessage('user', userPrompt);
  void sendLearnChatToAI();
}

function scheduleLocationSummary(nameOverride) {
  if (locationSummaryTimeout) {
    clearTimeout(locationSummaryTimeout);
  }
  locationSummaryTimeout = setTimeout(() => {
    requestLocationSummary(nameOverride);
  }, 800);
}

function handleExploreChatSend() {
  if (!exploreChatInput) return;
  const text = exploreChatInput.value.trim();
  if (!text || exploreChatPending) return;
  exploreChatInput.value = '';
  exploreChatMessages.push({ role: 'user', content: text });
  appendExploreChatMessage('user', text);
  void sendExploreChatToAI();
}

function isMobileOrTouch() {
  return window.matchMedia('(pointer: coarse)').matches;
}

function enterExploreMode() {
  if (exploreModeActive) return;
  exploreModeActive = true;
  exploreView = 'map';
  if (appOverlays) {
    appOverlays.classList.add('explore-mode-active');
    appOverlays.classList.remove('explore-view-streetview', 'explore-view-media');
    appOverlays.classList.add('explore-view-map');
  }
  if (exploreTabBar) exploreTabBar.classList.remove('hidden');
  if (exploreBackBtn) exploreBackBtn.classList.remove('hidden');
  if (exploreToggleBtn) exploreToggleBtn.classList.add('hidden');
  if (learnToggleBtn) learnToggleBtn.classList.remove('hidden');
  if (learnModeActive) exitLearnMode();
  if (exploreChatInput) exploreChatInput.focus();
  cancelExplorePovAnimation();
  cancelExploreIdleAnimation();
  const mapWrapperForExplore = document.querySelector('.map-wrapper');
  if (mapWrapperForExplore) mapWrapperForExplore.classList.add('explore-mode-active');
  if (fallbackMapillaryNav && mapillaryImagesList.length > 1) fallbackMapillaryNav.classList.remove('hidden');
  setExploreTabActive('map');
  if (currentRoutePOIs && currentRoutePOIs.length && routeNav) {
    routeNav.classList.remove('hidden');
    document.body.classList.add('has-route-nav');
  }
  const lat = currentSearchLatLng && (typeof currentSearchLatLng.lat === 'function' ? currentSearchLatLng.lat() : currentSearchLatLng.lat);
  const lng = currentSearchLatLng && (typeof currentSearchLatLng.lng === 'function' ? currentSearchLatLng.lng() : currentSearchLatLng.lng);
  if (lat != null && lng != null) updatePoiMinimap(lat, lng);
  refreshExploreAboutPanel();
  refreshExploreFactCards();
  pushOverlayState('explore');
}

function exitExploreMode() {
  if (!exploreModeActive) return;
  exploreModeActive = false;
  if (appOverlays) {
    appOverlays.classList.remove('explore-mode-active', 'explore-view-streetview', 'explore-view-map', 'explore-view-media');
  }
  const mapWrapper = document.querySelector('.map-wrapper');
  if (mapWrapper) mapWrapper.classList.remove('explore-view-streetview', 'explore-view-map', 'explore-view-media');
  if (mapWrapper) mapWrapper.classList.remove('explore-mode-active');
  if (routeNav) routeNav.classList.add('hidden');
  document.body.classList.remove('has-route-nav');
  const poiWrap = document.getElementById('poi-minimap-wrap');
  if (poiWrap) poiWrap.classList.add('hidden');
  if (fallbackMapillaryNav) fallbackMapillaryNav.classList.add('hidden');
  if (exploreTabBar) exploreTabBar.classList.add('hidden');
  if (exploreBackBtn) exploreBackBtn.classList.add('hidden');
  if (exploreToggleBtn) exploreToggleBtn.classList.remove('hidden');
  if (learnToggleBtn && !learnModeActive) learnToggleBtn.classList.remove('hidden');
  if (exploreAboutDebounceTimer) {
    clearTimeout(exploreAboutDebounceTimer);
    exploreAboutDebounceTimer = null;
  }
  setExploreChatStatus('');
  exploreChatPending = false;
}

function setExploreTabActive(view) {
  exploreView = view;
  if (!exploreTabMap || !exploreTabMedia) return;
  exploreTabMap.classList.toggle('active', view === 'map');
  exploreTabMedia.classList.toggle('active', view === 'media');
  if (appOverlays) {
    appOverlays.classList.remove('explore-view-streetview', 'explore-view-map', 'explore-view-media');
    appOverlays.classList.add('explore-view-' + view);
  }
  const mapWrapper = document.querySelector('.map-wrapper');
  if (mapWrapper) {
    mapWrapper.classList.remove('explore-view-streetview', 'explore-view-map', 'explore-view-media');
    mapWrapper.classList.add('explore-view-' + view);
  }
  if (view === 'map') {
    if (mapWrapper) mapWrapper.classList.add('fallback-imagery-active');
    if (fallbackMapillaryEl) fallbackMapillaryEl.classList.remove('hidden');
  } else {
    if (mapWrapper) mapWrapper.classList.add('fallback-imagery-active');
    if (fallbackMapillaryEl) fallbackMapillaryEl.classList.add('hidden');
    refreshExploreFactCards();
  }
}

/** Set Explore button label to "Explore". */
function updateExploreButtonLabel() {
  const label = 'Explore';
  const ctaLabel = document.querySelector('.explore-cta-label');
  if (ctaLabel) ctaLabel.textContent = label;
  const ctaBtn = document.getElementById('explore-cta-btn');
  if (ctaBtn) {
    ctaBtn.setAttribute('aria-label', label);
    ctaBtn.title = label;
  }
  const toggleLabel = exploreToggleBtn && exploreToggleBtn.querySelector('.nav-btn-label');
  if (toggleLabel) toggleLabel.textContent = label;
  if (exploreToggleBtn) {
    exploreToggleBtn.setAttribute('aria-label', label);
    exploreToggleBtn.title = label;
  }
}

/** Show Explore button when user has a place to explore (fallback-primary: no Street View until Explore is clicked). */
function setExploreButtonAvailable(available) {
  if (exploreToggleBtn) {
    if (available) exploreToggleBtn.classList.remove('hidden');
    else exploreToggleBtn.classList.add('hidden');
  }
  const exploreCtaWrap = document.getElementById('explore-cta-wrap');
  if (exploreCtaWrap) {
    if (available) exploreCtaWrap.classList.remove('hidden');
    else exploreCtaWrap.classList.add('hidden');
  }
  const exploreEntryLayer = document.getElementById('explore-entry-layer');
  if (exploreEntryLayer) {
    if (available) exploreEntryLayer.classList.remove('hidden');
    else exploreEntryLayer.classList.add('hidden');
  }
  if (available) updateExploreButtonLabel();
}

function enterLearnMode() {
  if (learnModeActive) return;
  if (searchOverlay && !searchOverlay.classList.contains('hidden')) closeSearchOverlay(false);
  if (isLightboxOpen) closeLightbox(false);
  if (document.body.classList.contains('route-drawer-open')) closeRouteDrawer(false);
  learnModeActive = true;
  pushOverlayState('learn');
  requestUserPosition();
  if (learnPanel) learnPanel.classList.remove('hidden');
  if (learnToggleBtn && !exploreModeActive) learnToggleBtn.classList.add('hidden');
  if (exploreAboutPanel) exploreAboutPanel.classList.add('hidden');
  clearLearnChat();
  if (learnChatInput) {
    learnChatInput.value = '';
    learnChatInput.focus();
  }
  learnAutoOpened = true;
}

function exitLearnMode(useHistoryBack = true) {
  if (!learnModeActive) return;
  if (useHistoryBack && overlayStack.indexOf('learn') !== -1) {
    history.back();
    return;
  }
  removeOverlayFromStack('learn');
  learnModeActive = false;
  if (learnPanel) learnPanel.classList.add('hidden');
  if (learnToggleBtn) learnToggleBtn.classList.remove('hidden');
}

function getLocationSummaryContext() {
  const landmarkName =
    (locationLandmarkText && locationLandmarkText.textContent.trim()) ||
    currentSearchPlaceName ||
    currentLocationSummary.name ||
    'this place';
  const cityRegion =
    (locationCityText && locationCityText.textContent.trim()) || currentLocationSummary.city || null;

  let lat = currentLocationSummary.lat;
  let lng = currentLocationSummary.lng;

  if (currentSearchLatLng && (lat == null || lng == null)) {
    lat = typeof currentSearchLatLng.lat === 'function' ? currentSearchLatLng.lat() : currentSearchLatLng.lat;
    lng = typeof currentSearchLatLng.lng === 'function' ? currentSearchLatLng.lng() : currentSearchLatLng.lng;
  }

  let userLat = null;
  let userLng = null;
  let distanceKm = null;
  let drivingMinutes = null;

  if (
    userPosition &&
    typeof userPosition.lat === 'number' &&
    typeof userPosition.lng === 'number' &&
    lat != null &&
    lng != null
  ) {
    userLat = Number(userPosition.lat);
    userLng = Number(userPosition.lng);
    const straightMeters = approximateDistanceMeters(userLat, userLng, Number(lat), Number(lng));
    if (!Number.isNaN(straightMeters) && straightMeters >= 0) {
      const km = straightMeters / 1000;
      distanceKm = Math.round(km * 10) / 10;

      const roadFactor = 1.4;
      const avgSpeedKmh = 50;
      const drivingMinutesEstimate = (km * roadFactor * 60) / avgSpeedKmh;
      drivingMinutes = Math.round(drivingMinutesEstimate);
    }
  }

  let nearbyHighlights = null;
  if (currentRoutePOIs && currentRoutePOIs.length) {
    nearbyHighlights = currentRoutePOIs.slice(0, 5).map((p) => p.name);
  }

  return {
    original_search_term: currentLocationSummary.originalSearchTerm || null,
    landmark_name: landmarkName,
    city_region: cityRegion,
    country: currentLocationSummary.country || null,
    lat: lat != null ? Number(lat) : null,
    lng: lng != null ? Number(lng) : null,
    user_lat: userLat,
    user_lng: userLng,
    distance_km: distanceKm,
    driving_minutes: drivingMinutes,
    place_types: currentLocationSummary.placeTypes || null,
    hours: currentLocationSummary.hours || null,
    nearby_highlights: nearbyHighlights,
  };
}

function updateLocationSummaryFromGeocode(result) {
  if (!result) return;
  const components = result.address_components || [];
  const getComponent = (types) => {
    const comp = components.find((c) => types.every((t) => c.types.includes(t)));
    return comp ? comp.long_name : null;
  };
  const city =
    getComponent(['locality', 'political']) ||
    getComponent(['administrative_area_level_1', 'political']) ||
    getComponent(['administrative_area_level_2', 'political']);
  const country = getComponent(['country', 'political']);

  const location = result.geometry && result.geometry.location;
  const lat = location && typeof location.lat === 'function' ? location.lat() : null;
  const lng = location && typeof location.lng === 'function' ? location.lng() : null;

  currentLocationSummary = {
    ...currentLocationSummary,
    name: result.formatted_address || currentLocationSummary.name,
    city: city || currentLocationSummary.city,
    country: country || currentLocationSummary.country,
    lat,
    lng,
    placeTypes: result.types || currentLocationSummary.placeTypes,
  };
}

if (learnToggleBtn) {
  learnToggleBtn.addEventListener('click', () => {
    if (learnModeActive) exitLearnMode();
    else enterLearnMode();
  });
}

if (learnCloseBtn) {
  learnCloseBtn.addEventListener('click', () => {
    exitLearnMode();
  });
}

let learnSwipeStartY = 0;
let learnSwipeStartX = 0;
if (learnPanel) {
  learnPanel.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1) return;
      learnSwipeStartY = e.touches[0].clientY;
      learnSwipeStartX = e.touches[0].clientX;
    },
    { passive: true }
  );
  learnPanel.addEventListener(
    'touchend',
    (e) => {
      if (e.changedTouches.length !== 1 || !learnModeActive) return;
      const deltaY = e.changedTouches[0].clientY - learnSwipeStartY;
      const deltaX = e.changedTouches[0].clientX - learnSwipeStartX;
      if (deltaY > SWIPE_DOWN_CLOSE_THRESHOLD && deltaY > Math.abs(deltaX)) exitLearnMode();
    },
    { passive: true }
  );
}

if (learnChatSend && learnChatInput) {
  learnChatSend.addEventListener('click', handleLearnChatSend);
  learnChatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      handleLearnChatSend();
    } else if (e.key === 'Escape') {
      exitLearnMode();
    }
  });
}

function refreshExploreAboutPanel() {
  if (!exploreModeActive) return;
  let lat = null;
  let lng = null;
  if (currentSearchLatLng) {
    lat = typeof currentSearchLatLng.lat === 'function' ? currentSearchLatLng.lat() : currentSearchLatLng.lat;
    lng = typeof currentSearchLatLng.lng === 'function' ? currentSearchLatLng.lng() : currentSearchLatLng.lng;
  } else if (currentLocationSummary && currentLocationSummary.lat != null && currentLocationSummary.lng != null) {
    lat = currentLocationSummary.lat;
    lng = currentLocationSummary.lng;
  }
  if (lat == null || lng == null) return;
  const landmark = locationLandmarkText ? locationLandmarkText.textContent.trim() : '';
  const city = locationCityText ? locationCityText.textContent.trim() : '';
  const name = [landmark, city].filter(Boolean).join(', ') || '';

  function setLoading(show) {
    if (exploreAboutLoading) exploreAboutLoading.classList.toggle('hidden', !show);
    if (exploreAboutContent) exploreAboutContent.classList.add('hidden');
    if (exploreAboutEmpty) exploreAboutEmpty.classList.add('hidden');
  }
  function setContent(title, extract, url) {
    if (exploreAboutLoading) exploreAboutLoading.classList.add('hidden');
    if (exploreAboutEmpty) exploreAboutEmpty.classList.add('hidden');
    if (exploreAboutArticleTitle) exploreAboutArticleTitle.textContent = title || '';
    if (exploreAboutExtract) exploreAboutExtract.textContent = extract || '';
    if (exploreAboutLink) {
      exploreAboutLink.href = url || '#';
      exploreAboutLink.classList.toggle('hidden', !url);
    }
    if (exploreAboutContent) exploreAboutContent.classList.remove('hidden');
  }
  function setEmpty() {
    if (exploreAboutLoading) exploreAboutLoading.classList.add('hidden');
    if (exploreAboutContent) exploreAboutContent.classList.add('hidden');
    if (exploreAboutEmpty) exploreAboutEmpty.classList.remove('hidden');
  }

  setLoading(true);
  const params = new URLSearchParams({ lat: String(lat), lng: String(lng) });
  if (name) params.set('name', name);
  const url = `proxy-wikipedia.php?${params.toString()}`;
  fetch(url)
    .then((res) => res.json())
    .then((data) => {
      if (!exploreModeActive) return;
      if (data.empty || data.error) {
        setEmpty();
        return;
      }
      setContent(data.title, data.extract, data.url);
    })
    .catch(() => {
      if (exploreModeActive) setEmpty();
    });
}

// --- Explore fact cards (Story 1 = Wikipedia + photos, Story 2 = LLM + media) ---
/** Return first 2-3 sentences from a paragraph (split on period). */
function firstTwoOrThreeSentences(paragraph) {
  if (!paragraph || typeof paragraph !== 'string') return '';
  const trimmed = paragraph.trim();
  if (!trimmed) return '';
  const sentences = trimmed.split(/(?<=[.!?])\s+/).filter(Boolean);
  if (sentences.length <= 3) return trimmed;
  return sentences.slice(0, 3).join(' ').trim();
}

/** Fetch Wikipedia for a place (lat/lng optional; name-only for celestial). Returns { title, extract, url } or null. */
function fetchWikipediaForPlace(placeName, lat, lng) {
  const params = new URLSearchParams();
  if (typeof lat === 'number' && typeof lng === 'number') {
    params.set('lat', String(lat));
    params.set('lng', String(lng));
  }
  if (placeName && String(placeName).trim()) params.set('name', String(placeName).trim());
  if (!params.toString()) return Promise.resolve(null);
  return fetch(`${WIKIPEDIA_PROXY_URL}?${params}`)
    .then((r) => r.json())
    .then((data) => {
      if (data.empty || data.error) return null;
      return { title: data.title, extract: data.extract, url: data.url };
    })
    .catch(() => null);
}

/** Fetch up to 2 photo URLs for a place (Pexels + Pixabay). */
async function fetchStory1Photos(placeName) {
  const keyword = (placeName && String(placeName).trim()) || 'travel';
  const [pexels, pixabay] = await Promise.all([
    fetchPexelsPhotosForExploreMap(keyword, 2),
    fetchPixabayPhotosForExploreMap(keyword, 2),
  ]);
  const urls = [];
  if (pexels.length) urls.push(pexels[0].thumb_1024_url || pexels[0].thumb_2048_url);
  if (pixabay.length && urls.length < 2) urls.push(pixabay[0].thumb_1024_url || pixabay[0].thumb_2048_url);
  if (pexels.length > 1 && urls.length < 2) urls.push(pexels[1].thumb_1024_url || pexels[1].thumb_2048_url);
  if (pixabay.length > 1 && urls.length < 2) urls.push(pixabay[1].thumb_1024_url || pixabay[1].thumb_2048_url);
  return urls.slice(0, 2);
}

/** Fetch one media for Story 2: Pixabay video -> Pexels video -> Pixabay photo -> Pexels photo. */
async function fetchStory2Media(placeName) {
  const keyword = (placeName && String(placeName).trim()) || 'travel';
  const pixabayVideos = await fetchPixabayVideos(keyword, 1);
  if (pixabayVideos.length && pixabayVideos[0].src) {
    return { type: 'video', src: pixabayVideos[0].src };
  }
  try {
    const headers = { Authorization: PEXELS_API_KEY };
    const res = await fetch(
      `https://api.pexels.com/videos/search?query=${encodeURIComponent(keyword)}&per_page=1`,
      { headers }
    );
    const data = await res.json();
    const videos = (data.videos || []);
    const v = videos[0];
    if (v && v.video_files && v.video_files.length) {
      const file = v.video_files.find((f) => f.quality === 'sd' && f.width >= 640) || v.video_files[0];
      if (file && file.link) return { type: 'video', src: file.link };
    }
  } catch (_) {}
  const pixabayPhotos = await fetchPixabayPhotosForExploreMap(keyword, 1);
  if (pixabayPhotos.length) {
    const url = pixabayPhotos[0].thumb_1024_url || pixabayPhotos[0].thumb_2048_url;
    if (url) return { type: 'image', src: url };
  }
  const pexelsPhotos = await fetchPexelsPhotosForExploreMap(keyword, 1);
  if (pexelsPhotos.length) {
    const url = pexelsPhotos[0].thumb_1024_url || pexelsPhotos[0].thumb_2048_url;
    if (url) return { type: 'image', src: url };
  }
  return null;
}

/** Call LLM for Story 2 (travel fact); try local then Gemini. */
async function fetchTravelFactFromAI(placeName, wikipediaExtract) {
  const systemPrompt =
    'You are a travel guide. Reply in plain text only: no bullet points, no headings, no markdown.';
  const userPrompt =
    `In max 2–3 sentences, give one surprising or memorable fact about "${placeName}" that makes someone want to visit. ` +
    (wikipediaExtract
      ? `Do not repeat or paraphrase this: "${wikipediaExtract.slice(0, 200)}..."`
      : '');
  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ];
  const payload = {
    model: 'qwen2.5-coder-7b-instruct',
    messages,
    temperature: 0.5,
  };
  const body = JSON.stringify(payload);

  const tryEndpoint = async (url) => {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    const text =
      data &&
      data.choices &&
      data.choices[0] &&
      data.choices[0].message &&
      data.choices[0].message.content;
    return typeof text === 'string' ? text.trim() : '';
  };

  try {
    return await tryEndpoint(LOCAL_AI_CHAT_URL);
  } catch (_) {
    try {
      return await tryEndpoint(GEMINI_FALLBACK_URL);
    } catch (e) {
      return '';
    }
  }
}

let exploreFactCardsPlaceKey = null;

/** Load and render Explore fact cards (Story 1 + Story 2). Call when in Explore and place is set or tab is Media. */
function refreshExploreFactCards() {
  if (!exploreModeActive || !exploreFactCardsPage) return;
  const placeName =
    currentLocationSummary.name ||
    currentSearchPlaceName ||
    (locationLandmarkText && locationLandmarkText.textContent.trim()) ||
    (locationCityText && locationCityText.textContent.trim()) ||
    '';
  const lat = currentLocationSummary.lat ?? (currentSearchLatLng && (typeof currentSearchLatLng.lat === 'function' ? currentSearchLatLng.lat() : currentSearchLatLng.lat));
  const lng = currentLocationSummary.lng ?? (currentSearchLatLng && (typeof currentSearchLatLng.lng === 'function' ? currentSearchLatLng.lng() : currentSearchLatLng.lng));

  const placeKey = [placeName, lat, lng].join('|');
  if (placeKey === exploreFactCardsPlaceKey && exploreStory1Text.textContent) return;
  exploreFactCardsPlaceKey = placeKey;

  if (exploreFactCardsHeader) exploreFactCardsHeader.textContent = placeName || 'Exploring';
  const celestialCached = placeName && CELESTIAL_CACHED_EXPLORE[placeName];
  if (exploreStory1Text) exploreStory1Text.textContent = (celestialCached && celestialCached.summary) ? celestialCached.summary : '';
  if (exploreStory2Text) exploreStory2Text.textContent = (celestialCached && celestialCached.fact) ? celestialCached.fact : '';
  const footerRegion =
    currentRouteCity ||
    [currentLocationSummary.city, currentLocationSummary.country].filter(Boolean).join(', ') ||
    '';
  if (exploreFactCardsFooterName) exploreFactCardsFooterName.textContent = placeName || '';
  if (exploreFactCardsFooterRegion) exploreFactCardsFooterRegion.textContent = footerRegion;
  const factCardsFooter = document.getElementById('explore-fact-cards-footer');
  if (factCardsFooter) factCardsFooter.classList.toggle('hidden', !placeName && !footerRegion);

  const poiNames =
    (placeName && RELATED_POIS[placeName]) ||
    (currentRoutePOIs && currentRoutePOIs.length && currentRoutePOIs.map((p) => p.name)) ||
    [];
  if (exploreRelatedPoi) exploreRelatedPoi.classList.toggle('hidden', !poiNames.length);
  if (exploreRelatedPoiList) {
    exploreRelatedPoiList.innerHTML =
      poiNames.length === 0
        ? ''
        : poiNames
            .map(
              (name) =>
                '<li><a class="explore-poi-link" href="#place/' +
                encodeURIComponent(name) +
                '" aria-label="Explore ' +
                String(name).replace(/"/g, '&quot;') +
                '">' +
                String(name).replace(/</g, '&lt;').replace(/>/g, '&gt;') +
                '</a></li>'
            )
            .join('');
  }

  if (exploreStory1Media) exploreStory1Media.innerHTML = '';
  if (exploreStory2Media) exploreStory2Media.innerHTML = '';
  if (exploreStory1Loading) exploreStory1Loading.classList.remove('hidden');
  if (exploreStory2Loading) exploreStory2Loading.classList.remove('hidden');
  exploreFactCardsPage.classList.remove('hidden');
  if (exploreFactCardsLoader) exploreFactCardsLoader.classList.remove('hidden');

  let story1Done = false;
  let story2MediaDone = false;
  let story2TextDone = false;
  const maybeHideLoader = () => {
    if (!story1Done || !story2MediaDone || !story2TextDone) return;
    if (!exploreModeActive || placeKey !== exploreFactCardsPlaceKey) return;
    if (exploreFactCardsLoader) exploreFactCardsLoader.classList.add('hidden');
  };

  const renderStory1Media = (urls) => {
    if (!exploreStory1Media || !urls.length) return;
    if (exploreStory1Loading) exploreStory1Loading.classList.add('hidden');
    urls.forEach((url) => {
      const img = document.createElement('img');
      img.src = url;
      img.alt = '';
      img.className = urls.length > 1 ? 'explore-story-media-item' : '';
      exploreStory1Media.appendChild(img);
    });
  };

  const renderStory2Media = (item) => {
    if (!exploreStory2Media || !item) return;
    if (exploreStory2Loading) exploreStory2Loading.classList.add('hidden');
    if (item.type === 'video') {
      const video = document.createElement('video');
      video.src = item.src;
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.play().catch(() => {});
      exploreStory2Media.appendChild(video);
    } else {
      const img = document.createElement('img');
      img.src = item.src;
      img.alt = '';
      exploreStory2Media.appendChild(img);
    }
  };

  Promise.all([
    fetchWikipediaForPlace(placeName, lat, lng),
    fetchStory1Photos(placeName),
  ]).then(([wiki, photoUrls]) => {
    if (!exploreModeActive || placeKey !== exploreFactCardsPlaceKey) return;
    const story1Text = wiki ? firstTwoOrThreeSentences(wiki.extract) : '';
    if (exploreStory1Text) {
      exploreStory1Text.textContent = story1Text || (celestialCached && celestialCached.summary) || 'No summary available for this place.';
    }
    renderStory1Media(photoUrls);
    if (!photoUrls.length && exploreStory1Loading) exploreStory1Loading.classList.add('hidden');
    story1Done = true;
    maybeHideLoader();
  }).catch(() => {
    story1Done = true;
    maybeHideLoader();
  });

  fetchStory2Media(placeName).then((media) => {
    if (!exploreModeActive || placeKey !== exploreFactCardsPlaceKey) return;
    renderStory2Media(media);
    if (!media && exploreStory2Loading) exploreStory2Loading.classList.add('hidden');
    story2MediaDone = true;
    maybeHideLoader();
  }).catch(() => {
    story2MediaDone = true;
    maybeHideLoader();
  });

  if (celestialCached && celestialCached.fact) {
    story2TextDone = true;
    maybeHideLoader();
  } else {
    fetchWikipediaForPlace(placeName, lat, lng).then((wiki) => {
      const extractSnippet = wiki ? wiki.extract.slice(0, 200) : '';
      return fetchTravelFactFromAI(placeName, extractSnippet);
    }).then((story2Text) => {
      if (!exploreModeActive || placeKey !== exploreFactCardsPlaceKey) return;
      if (exploreStory2Text) exploreStory2Text.textContent = story2Text || 'Ask Instafan about this place for more.';
      story2TextDone = true;
      maybeHideLoader();
    }).catch(() => {
      story2TextDone = true;
      maybeHideLoader();
    });
  }
}

function cancelExplorePovAnimation() {
  if (explorePovAnimationId != null) {
    cancelAnimationFrame(explorePovAnimationId);
    explorePovAnimationId = null;
  }
}

function cancelExploreIdleAnimation() {
  if (exploreIdleSettleTimerId != null) {
    clearTimeout(exploreIdleSettleTimerId);
    exploreIdleSettleTimerId = null;
  }
  if (exploreIdleTimer != null) {
    clearTimeout(exploreIdleTimer);
    exploreIdleTimer = null;
  }
  if (exploreIdleAnimationId != null) {
    cancelAnimationFrame(exploreIdleAnimationId);
    exploreIdleAnimationId = null;
  }
}

// --- Ambient Scene Immersion (Chunk 1) ---
// Sound policy: manual assets only at runtime. No Eleven Labs API calls from the app.
// - Ambient: single track (space_intro.mp3). Other scenes have ambientUrl: null so we keep this track playing.
// - SFX: loaded only from audio/sfx/*.mp3 (curated files). Eleven Labs is used only by build-sfx-library.php
//   to pre-generate missing SFX; optional for future planning.
// Scene ids and assets; getSceneIdForLocation() maps city/POI → scene.
const SCENES = {
  space_intro: {
    id: 'space_intro',
    ambientUrl: 'audio/space_intro.mp3',
    ambientGain: 0.5,
  },
  ancient_arid_ruins: { id: 'ancient_arid_ruins', ambientUrl: null, ambientGain: 0.5 },
  urban_oasis: { id: 'urban_oasis', ambientUrl: null, ambientGain: 0.5 },
  windy_waterfront: { id: 'windy_waterfront', ambientUrl: null, ambientGain: 0.5 },
  bustling_city_square_day: { id: 'bustling_city_square_day', ambientUrl: null, ambientGain: 0.5 },
  lakeside_cabin_dawn: { id: 'lakeside_cabin_dawn', ambientUrl: null, ambientGain: 0.5 },
};

// One-shot SFX keys per scene (filename stem: audio/sfx/{sceneId}_{key}.mp3)
const SCENE_SFX = {
  space_intro: [],
  ancient_arid_ruins: ['sand_rock', 'canvas_flap', 'lizard'],
  urban_oasis: ['bird_chirp', 'gravel', 'bike_bell'],
  windy_waterfront: ['seagull', 'rigging', 'foghorn'],
  bustling_city_square_day: ['vendor', 'pigeons', 'street_music'],
  lakeside_cabin_dawn: ['loon', 'water_lap'],
};

function getSceneIdForLocation(cityLabel, poiName, localHour) {
  const city = (cityLabel || '').toLowerCase();
  const poi = (poiName || '').toLowerCase();
  const hour = typeof localHour === 'number' ? localHour : new Date().getHours();

  // Exact POI/city keywords → Tier 1
  if (poi.includes('petra') || city.includes('petra') || city.includes('wadi rum')) return 'ancient_arid_ruins';
  if (poi.includes('central park') || poi.includes('hyde park') || (city.includes('new york') && poi.includes('park'))) return 'urban_oasis';
  if (poi.includes('navy pier') || (city.includes('chicago') && (poi.includes('pier') || poi.includes('lake')))) return 'windy_waterfront';
  if (poi.includes('trafalgar') || (city.includes('london') && (poi.includes('square') || poi.includes('trafalgar')))) return 'bustling_city_square_day';
  if (poi.includes('lake michigan') || city.includes('lake michigan')) return 'lakeside_cabin_dawn';

  // City fallbacks (so e.g. "London, UK" or "Chicago, USA" get the right vibe)
  if (city.includes('london')) return 'bustling_city_square_day';
  if (city.includes('chicago')) return 'windy_waterfront';
  if (city.includes('new york')) return 'urban_oasis';

  // Place-type keywords for when we add more scene assets later
  const combined = `${city} ${poi}`;
  if (/\b(stadium|arena)\b/.test(combined)) return 'space_intro'; // no sporting_stadium asset yet
  if (/\b(beach|boardwalk|pier)\b/.test(combined) && !combined.includes('navy pier')) return 'space_intro';
  if (/\b(temple|shrine|garden)\b/.test(combined)) return 'urban_oasis';

  return 'space_intro';
}

const audioSceneManager = {
  _ctx: null,
  _enabled: false,
  _currentSceneId: null,
  _masterGain: null,
  _ambientGainA: null,
  _ambientGainB: null,
  _ambientSource: null,
  _currentAmbientGain: null,
  _crossfadeTimeout: null,
  _fadeMs: 600,
  _fadeInTimeConstant: 0.6,

  enable() {
    if (this._enabled) return;
    if (!this._ctx) {
      this._ctx = new (window.AudioContext || window.webkitAudioContext)();
      this._masterGain = this._ctx.createGain();
      this._masterGain.connect(this._ctx.destination);
      this._masterGain.gain.value = 1;
      this._ambientGainA = this._ctx.createGain();
      this._ambientGainB = this._ctx.createGain();
      this._ambientGainA.connect(this._masterGain);
      this._ambientGainB.connect(this._masterGain);
      this._ambientGainA.gain.value = 0;
      this._ambientGainB.gain.value = 0;
    }
    if (this._ctx.state === 'suspended') this._ctx.resume();
    this._enabled = true;
    this.setScene('space_intro');
  },

  disable() {
    this._enabled = false;
    if (this._crossfadeTimeout) {
      clearTimeout(this._crossfadeTimeout);
      this._crossfadeTimeout = null;
    }
    if (this._ambientSource) {
      try { this._ambientSource.stop(); } catch (_) {}
      this._ambientSource = null;
    }
    this._currentSceneId = null;
    this._currentAmbientGain = null;
    if (this._masterGain) this._masterGain.gain.value = 0;
  },

  setMasterVolume(value) {
    if (!this._masterGain) return;
    this._masterGain.gain.setTargetAtTime(Math.max(0, Math.min(1, value)), this._ctx.currentTime, 0.05);
  },

  _playAmbient(buffer, gainVal, crossfade) {
    const t = this._ctx.currentTime;
    const tc = this._fadeMs / 1000;
    if (crossfade && this._ambientSource && this._currentAmbientGain) {
      const outgoingGain = this._currentAmbientGain;
      const incomingGain = outgoingGain === this._ambientGainA ? this._ambientGainB : this._ambientGainA;
      const oldSource = this._ambientSource;
      const src = this._ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.connect(incomingGain);
      incomingGain.gain.setValueAtTime(0, t);
      src.start(0);
      outgoingGain.gain.setTargetAtTime(0, t, tc * 0.5);
      incomingGain.gain.setTargetAtTime(gainVal, t, tc * 0.5);
      this._ambientSource = src;
      this._currentAmbientGain = incomingGain;
      this._crossfadeTimeout = setTimeout(() => {
        this._crossfadeTimeout = null;
        try { oldSource.stop(); } catch (_) {}
        oldSource.disconnect();
      }, this._fadeMs);
    } else {
      if (this._ambientSource) {
        try { this._ambientSource.stop(); } catch (_) {}
        try { this._ambientSource.disconnect(); } catch (_) {}
      }
      const src = this._ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const gain = this._ambientGainA;
      src.connect(gain);
      gain.gain.setValueAtTime(0, t);
      src.start(0);
      this._ambientSource = src;
      this._currentAmbientGain = gain;
      gain.gain.setTargetAtTime(gainVal, t, this._fadeInTimeConstant);
    }
  },

  setScene(sceneId) {
    if (!this._enabled || !this._ctx) return;
    const scene = SCENES[sceneId];
    if (!scene || sceneId === this._currentSceneId) return;
    const url = scene && scene.ambientUrl;
    if (!url) {
      this._currentSceneId = sceneId;
      // Keep current ambient playing when the new scene has no track (no URL yet).
      // Avoids "music → silence" when clicking London, Chicago, etc. until we add more tracks.
      return;
    }
    this._currentSceneId = sceneId;
    const gainVal = scene.ambientGain != null ? scene.ambientGain : 0.5;
    const crossfade = !!this._ambientSource;
    fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.statusText))))
      .then((buf) => this._ctx.decodeAudioData(buf))
      .then((buffer) => {
        if (!this._enabled || this._currentSceneId !== sceneId) return;
        this._playAmbient(buffer, gainVal, crossfade);
      })
      .catch((err) => {
        console.warn('Instafan: ambient audio failed to load', url, err?.message || err);
      });
  },

  setSceneFromLocation(cityLabel, poiName) {
    if (!this._enabled) return;
    const sceneId = getSceneIdForLocation(cityLabel, poiName, new Date().getHours());
    this.setScene(sceneId);
    this._maybePlaySfxForScene(sceneId);
  },

  _sfxCooldownUntil: 0,
  _sfxCooldownMs: 45000,
  _lastSfxSceneId: null,
  // SFX: only from local curated library (audio/sfx/). No Eleven Labs at runtime.
  playSfxForScene(sceneId) {
    if (!this._enabled || !this._ctx) return;
    const now = Date.now();
    const isNewScene = sceneId !== this._lastSfxSceneId;
    if (!isNewScene && now < this._sfxCooldownUntil) return;
    const keys = SCENE_SFX[sceneId];
    if (!keys || keys.length === 0) return;
    const key = keys[Math.floor(Math.random() * keys.length)];
    const url = `audio/sfx/${sceneId}_${key}.mp3`;
    fetch(url)
      .then((r) => {
        if (!r.ok) return Promise.reject(new Error(`${r.status} ${r.statusText}`));
        return r.arrayBuffer();
      })
      .then((buf) => this._ctx.decodeAudioData(buf))
      .then((buffer) => {
        if (!this._enabled) return;
        this._lastSfxSceneId = sceneId;
        this._sfxCooldownUntil = Date.now() + this._sfxCooldownMs;
        const src = this._ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(this._masterGain);
        src.start(0);
      })
      .catch((err) => {
        console.warn('Instafan: SFX failed to load (add files to audio/sfx/ or run build-sfx-library.php)', url, err?.message || err);
      });
  },

  _maybePlaySfxForScene(sceneId) {
    this.playSfxForScene(sceneId);
  },
};

function getSearchCache(query) {
  try {
    const raw = sessionStorage.getItem(SEARCH_CACHE_KEY);
    const all = raw ? JSON.parse(raw) : {};
    return all[query] || null;
  } catch {
    return null;
  }
}

function setSearchCache(query, data) {
  try {
    const raw = sessionStorage.getItem(SEARCH_CACHE_KEY);
    const all = raw ? JSON.parse(raw) : {};
    all[query] = { ...(all[query] || {}), ...data };
    const keys = Object.keys(all);
    if (keys.length > SEARCH_CACHE_MAX_ENTRIES) {
      keys.sort((a, b) => (all[b]._t || 0) - (all[a]._t || 0));
      keys.slice(SEARCH_CACHE_MAX_ENTRIES).forEach((k) => delete all[k]);
    }
    all[query]._t = Date.now();
    sessionStorage.setItem(SEARCH_CACHE_KEY, JSON.stringify(all));
  } catch {}
}

function getRecentSearches() {
  try {
    const raw = sessionStorage.getItem(RECENT_SEARCHES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function addRecentSearch(query) {
  const q = (query || '').trim();
  if (!q) return;
  let list = getRecentSearches().filter((s) => s !== q);
  list.unshift(q);
  list = list.slice(0, RECENT_SEARCHES_MAX);
  try {
    sessionStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(list));
  } catch {}
  renderRecentSearches();
}

/** Returns up to max random items from arr without mutating it. */
function randomSlice(arr, max) {
  if (!arr.length || max <= 0) return [];
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(max, copy.length));
}

function renderRecentSearches() {
  if (!recentSearchesList) return;
  let list = getRecentSearches();
  const section = document.getElementById('recent-searches');
  if (section) {
    if (list.length === 0) {
      list = randomSlice(POPULAR_PLACES, RECENT_SEARCHES_MAX);
      if (list.length === 0) section.classList.add('hidden');
      else section.classList.remove('hidden');
    } else {
      section.classList.remove('hidden');
    }
  }
  recentSearchesList.innerHTML = '';
  list.forEach((query) => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'recent-search-link';
    btn.textContent = query;
    btn.addEventListener('click', () => {
      goToPlace(query, query);
      if (searchOverlay && !searchOverlay.classList.contains('hidden')) {
        closeSearchOverlay();
      }
    });
    li.appendChild(btn);
    recentSearchesList.appendChild(li);
  });
}

// Popular places for search suggestions (Apple-style Quick Links)
// Includes celestial bodies (clicking them opens celestial fallback scene)
const POPULAR_PLACES = [
  'Barcelona, Spain',
  'Tokyo, Japan',
  'Paris, France',
  'New York, USA',
  'London, UK',
  'Sydney, Australia',
  'Rome, Italy',
  'Amsterdam, Netherlands',
  'San Francisco, USA',
  'Petra, Jordan',
  'Istanbul, Turkey',
  'Buenos Aires, Argentina',
  'Mercury',
  'Venus',
  'Mars',
  'Jupiter',
  'Saturn',
  'Uranus',
  'Neptune',
  'Pluto',
  'The Moon',
  'The Sun',
];

// Configuration
const PEXELS_API_KEY =
  'yKaJ2w9sAkp4A1NMD4psdjplOguBHq0PwivqOavQQvY1yce5Sf5dU987';
const PIXABAY_PROXY_URL = new URL('proxy-pixabay.php', window.location.href).href;
// Use same-origin proxy to avoid CORS (LM Studio runs on port 1234, app on 8888)
const LM_STUDIO_URL = new URL('proxy-lmstudio.php', window.location.href).href;
// GOOGLE_MAPS_API_KEY: set in index.html script src (key= parameter). Enable Maps JavaScript API, Geocoding, Places, Street View.

let mediaItems = [];
/** Item data for lazy-loading: only load src for active ± LAZY_LOAD_RADIUS */
let galleryItemsData = [];
const LAZY_LOAD_RADIUS = 2;
let currentIndex = 0;
let listeningTimeout = null;

// Google Maps / Street View state
let map;
let streetViewPanorama;
let streetViewService;
let geocoder;
let currentMarker = null;
let poiMinimap = null;
let poiMinimapMarker = null;
let poiMinimapRouteMarkers = [];
let poiMinimapPathGray = null;
let poiMinimapPathOrange = null;
let poiMinimapInfoWindow = null;
let poiMinimapInfoWindowCloseTimeout = null;
let currentSearchLatLng = null;
let currentSearchPlaceName = null;
let lastMediaLatLng = null;
let lastMediaTime = 0;
let currentRouteCity = null;
let currentRoutePOIs = [];
let isLightboxOpen = false;

// Dark map style for POI minimap (500x225, bottom right)
const POI_MINIMAP_STYLES = [
  { elementType: 'geometry', stylers: [{ color: '#212121' }] },
  { elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#757575' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#212121' }] },
  { featureType: 'administrative', elementType: 'geometry', stylers: [{ color: '#757575' }] },
  { featureType: 'administrative.country', elementType: 'labels.text.fill', stylers: [{ color: '#9e9e9e' }] },
  { featureType: 'administrative.land_parcel', stylers: [{ visibility: 'off' }] },
  { featureType: 'administrative.locality', elementType: 'labels.text.fill', stylers: [{ color: '#bdbdbd' }] },
  { featureType: 'landscape', stylers: [{ visibility: 'on' }] },
  { featureType: 'landscape.man_made', stylers: [{ visibility: 'on' }] },
  { featureType: 'landscape.man_made', elementType: 'labels.icon', stylers: [{ visibility: 'on' }] },
  { featureType: 'poi', stylers: [{ visibility: 'on' }] },
  { featureType: 'poi', elementType: 'geometry.stroke', stylers: [{ visibility: 'simplified' }] },
  { featureType: 'poi', elementType: 'labels', stylers: [{ visibility: 'on' }] },
  { featureType: 'poi', elementType: 'labels.text', stylers: [{ color: '#ffffff' }, { visibility: 'on' }] },
  { featureType: 'poi', elementType: 'labels.text.fill', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.government', stylers: [{ visibility: 'on' }] },
  { featureType: 'poi.government', elementType: 'labels.icon', stylers: [{ visibility: 'on' }] },
  { featureType: 'poi.medical', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.park', stylers: [{ visibility: 'on' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#181818' }] },
  { featureType: 'poi.park', elementType: 'labels', stylers: [{ visibility: 'on' }] },
  { featureType: 'poi.park', elementType: 'labels.icon', stylers: [{ visibility: 'on' }] },
  { featureType: 'poi.park', elementType: 'labels.text', stylers: [{ visibility: 'on' }] },
  { featureType: 'poi.park', elementType: 'labels.text.fill', stylers: [{ color: '#616161' }] },
  { featureType: 'poi.park', elementType: 'labels.text.stroke', stylers: [{ color: '#1b1b1b' }] },
  { featureType: 'poi.place_of_worship', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.school', stylers: [{ visibility: 'off' }] },
  { featureType: 'poi.sports_complex', stylers: [{ visibility: 'on' }] },
  { featureType: 'road', elementType: 'geometry.fill', stylers: [{ color: '#2c2c2c' }] },
  { featureType: 'road', elementType: 'labels.text.fill', stylers: [{ color: '#8a8a8a' }] },
  { featureType: 'road.arterial', elementType: 'geometry', stylers: [{ color: '#373737' }] },
  { featureType: 'road.arterial', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#3c3c3c' }] },
  { featureType: 'road.highway', elementType: 'labels', stylers: [{ visibility: 'off' }] },
  { featureType: 'road.highway.controlled_access', elementType: 'geometry', stylers: [{ color: '#4e4e4e' }] },
  { featureType: 'road.local', stylers: [{ visibility: 'off' }] },
  { featureType: 'road.local', elementType: 'labels.text.fill', stylers: [{ color: '#616161' }] },
  { featureType: 'transit', stylers: [{ visibility: 'on' }] },
  { featureType: 'transit', elementType: 'labels.icon', stylers: [{ visibility: 'on' }] },
  { featureType: 'transit', elementType: 'labels.text.fill', stylers: [{ color: '#757575' }] },
  { featureType: 'water', stylers: [{ visibility: 'off' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#000000' }] },
  { featureType: 'water', elementType: 'labels.text.fill', stylers: [{ color: '#3d3d3d' }] },
];

// Debounce: avoid over-firing Pexels on tiny Street View movements (plan: 100–200m)
const MEDIA_REFRESH_DISTANCE_METERS = 150;
const MEDIA_REFRESH_MIN_MS = 8000;

let pendingPoiSelectTimeout = null;
let pendingPoiSelectIndex = -1;

// Hand-curated Buenos Aires route for landing
const BUENOS_AIRES_DEFAULT_POIS = [
  {
    name: 'Casa Rosada',
    location: { lat: -34.6048, lng: -58.3688 },
  },
  {
    name: 'Obelisco de Buenos Aires',
    location: { lat: -34.60361, lng: -58.38167 },
  },
  {
    name: 'La Boca & Caminito',
    location: { lat: -34.6393, lng: -58.3628 },
  },
];

// --- 1. Speech recognition setup ---
const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

let recognition = null;

if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.lang = 'en-US';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    statusText.textContent = 'Listening…';
    sessionIndicatorText.textContent = 'Listening';
    micBtn.classList.add('listening');
    if (searchMicBtn && searchOverlay && !searchOverlay.classList.contains('hidden')) {
      searchMicBtn.classList.add('listening');
    }

    clearTimeout(listeningTimeout);
    listeningTimeout = setTimeout(() => {
      recognition.stop();
    }, 8000);
  };

  recognition.onresult = async (event) => {
    clearTimeout(listeningTimeout);
    micBtn.classList.remove('listening');
    if (searchMicBtn) searchMicBtn.classList.remove('listening');
    sessionIndicatorText.textContent = 'Processing';

    const transcript = event.results[0][0].transcript.trim();
    transcriptPill.textContent = transcript;
    transcriptPill.classList.remove('hidden');
    statusText.textContent = `Heard: "${transcript}" · extracting intent…`;

    const keyword = await parseIntentWithLocalLLM(transcript);
    statusText.textContent = `Locating: ${keyword}`;
    await goToPlace(keyword, transcript);
    if (searchOverlay && !searchOverlay.classList.contains('hidden')) {
      closeSearchOverlay();
    }
  };

  recognition.onerror = (event) => {
    clearTimeout(listeningTimeout);
    micBtn.classList.remove('listening');
    if (searchMicBtn) searchMicBtn.classList.remove('listening');
    sessionIndicatorText.textContent = 'Idle';
    statusText.textContent =
      event.error === 'no-speech'
        ? 'No speech detected. Try again closer to the mic.'
        : `Speech error: ${event.error}`;
  };

  recognition.onend = () => {
    clearTimeout(listeningTimeout);
    micBtn.classList.remove('listening');
    if (searchMicBtn) searchMicBtn.classList.remove('listening');
    if (sessionIndicatorText.textContent === 'Listening') {
      sessionIndicatorText.textContent = 'Idle';
    }
  };
} else {
  statusText.textContent =
    'This browser does not support the Web Speech API. Try Chrome or Edge.';
}

micBtn.addEventListener('click', () => {
  if (!recognition) return;
  try {
    recognition.start();
  } catch {
    // Ignore "already started" errors
  }
});

// --- Overlay history stack for browser Back (mobile UX) + deep linking ---
const OVERLAY_HISTORY_KEY = 'instafan-overlay';
const overlayStack = [];

function getBaseUrl() {
  return window.location.pathname + window.location.search;
}

function pushOverlayState(overlayId) {
  overlayStack.push(overlayId);
  try {
    history.pushState({ [OVERLAY_HISTORY_KEY]: overlayId }, '', getBaseUrl() + '#' + overlayId);
  } catch (e) {
    overlayStack.pop();
  }
}

function handleOverlayPopState() {
  if (overlayStack.length === 0) return;
  const id = overlayStack.pop();
  if (id === 'search') closeSearchOverlay(false);
  else if (id === 'learn') exitLearnMode(false);
  else if (id === 'lightbox') closeLightbox(false);
  else if (id === 'route-drawer') closeRouteDrawer(false);
  else if (id === 'explore') exitExploreMode();
}

function removeOverlayFromStack(overlayId) {
  const i = overlayStack.indexOf(overlayId);
  if (i !== -1) overlayStack.splice(i, 1);
}

window.addEventListener('popstate', () => {
  handleOverlayPopState();
});

/** Go to home: close all overlays, exit explore/split view, set URL to #home (unless replaceUrl is false). */
function goHome(replaceUrl = true) {
  if (searchOverlay) {
    removeOverlayFromStack('search');
    searchOverlay.classList.add('hidden');
  }
  if (learnModeActive) {
    removeOverlayFromStack('learn');
    learnModeActive = false;
    if (learnPanel) learnPanel.classList.add('hidden');
    if (learnToggleBtn) learnToggleBtn.classList.remove('hidden');
  }
  if (isLightboxOpen) closeLightbox(false);
  if (document.body.classList.contains('route-drawer-open')) closeRouteDrawer(false);
  if (exploreModeActive) exitExploreMode();
  const inSplitView = appOverlays && appOverlays.classList.contains('map-split-view');
  if (inSplitView) exitMapSplitView();
  overlayStack.length = 0;
  updateCarouselLocationLabel('Earth');
  if (replaceUrl !== false) {
    try {
      history.replaceState({ [OVERLAY_HISTORY_KEY]: null }, '', getBaseUrl() + '#home');
    } catch (e) {}
  }
}

/** Apply route from current hash (deep linking). Call on load and hashchange. */
function applyRouteFromHash() {
  const hash = (window.location.hash || '').replace(/^#/, '').toLowerCase();
  if (hash === 'home' || hash === '') {
    goHome(hash === 'home');
    return;
  }
  if (hash === 'search') {
    history.replaceState({ [OVERLAY_HISTORY_KEY]: null }, '', getBaseUrl() + '#home');
    overlayStack.length = 0;
    overlayStack.push('search');
    try {
      history.pushState({ [OVERLAY_HISTORY_KEY]: 'search' }, '', getBaseUrl() + '#search');
    } catch (e) {
      overlayStack.pop();
      return;
    }
    if (learnModeActive) exitLearnMode(false);
    if (isLightboxOpen) closeLightbox(false);
    if (document.body.classList.contains('route-drawer-open')) closeRouteDrawer(false);
    if (searchOverlay) {
      searchOverlay.classList.remove('hidden');
      renderSearchSuggestions('');
      if (searchInput) {
        searchInput.value = '';
        searchInput.focus();
      }
    }
    return;
  }
  if (hash === 'learn') {
    history.replaceState({ [OVERLAY_HISTORY_KEY]: null }, '', getBaseUrl() + '#home');
    overlayStack.length = 0;
    overlayStack.push('learn');
    try {
      history.pushState({ [OVERLAY_HISTORY_KEY]: 'learn' }, '', getBaseUrl() + '#learn');
    } catch (e) {
      overlayStack.pop();
      return;
    }
    if (searchOverlay && !searchOverlay.classList.contains('hidden')) closeSearchOverlay(false);
    if (isLightboxOpen) closeLightbox(false);
    if (document.body.classList.contains('route-drawer-open')) closeRouteDrawer(false);
    if (!learnModeActive) {
      learnModeActive = true;
      requestUserPosition();
      if (learnPanel) learnPanel.classList.remove('hidden');
      if (learnToggleBtn && !exploreModeActive) learnToggleBtn.classList.add('hidden');
      if (exploreAboutPanel) exploreAboutPanel.classList.add('hidden');
      clearLearnChat();
      if (learnChatInput) {
        learnChatInput.value = '';
        learnChatInput.focus();
      }
      learnAutoOpened = true;
    }
    return;
  }
  if (hash === 'explore' && currentSearchLatLng) {
    history.replaceState({ [OVERLAY_HISTORY_KEY]: null }, '', getBaseUrl() + '#home');
    overlayStack.length = 0;
    overlayStack.push('explore');
    try {
      history.pushState({ [OVERLAY_HISTORY_KEY]: 'explore' }, '', getBaseUrl() + '#explore');
    } catch (e) {
      overlayStack.pop();
      return;
    }
    if (!exploreModeActive) enterExploreMode();
    return;
  }
  if (hash.startsWith('place/')) {
    const placeSlug = hash.slice(6).replace(/%20/g, ' ').trim();
    if (placeSlug) {
      if (exploreModeActive) exitExploreMode();
      const celestialName = isCelestialQuery(placeSlug);
      if (celestialName) {
        goToCelestialScene(celestialName, placeSlug);
      } else {
        goToPlace(placeSlug, placeSlug);
      }
    }
  }
}

window.addEventListener('hashchange', () => {
  applyRouteFromHash();
});

// --- Search overlay (Apple-style) ---
function openSearchOverlay() {
  if (!searchOverlay) return;
  if (learnModeActive) exitLearnMode(false);
  if (isLightboxOpen) closeLightbox(false);
  if (document.body.classList.contains('route-drawer-open')) closeRouteDrawer(false);
  searchOverlay.classList.remove('hidden');
  pushOverlayState('search');
  renderSearchSuggestions('');
  if (searchInput) {
    searchInput.value = '';
    searchInput.focus();
  }
}

function closeSearchOverlay(useHistoryBack = true) {
  if (!searchOverlay) return;
  if (useHistoryBack && overlayStack.indexOf('search') !== -1) {
    history.back();
    return;
  }
  removeOverlayFromStack('search');
  searchOverlay.classList.add('hidden');
}

function renderSearchSuggestions(filter) {
  if (!searchSuggestionsList) return;
  const q = (filter || '').toLowerCase().trim();
  const filtered = q
    ? POPULAR_PLACES.filter((p) => p.toLowerCase().includes(q))
    : POPULAR_PLACES;
  searchSuggestionsList.innerHTML = filtered
    .map(
      (place) =>
        `<li><button type="button" class="search-suggestion-item" data-place="${place.replace(/"/g, '&quot;')}">${place}</button></li>`
    )
    .join('');
}

if (searchToggleBtn && searchOverlay) {
  searchToggleBtn.addEventListener('click', openSearchOverlay);
}

const SWIPE_DOWN_CLOSE_THRESHOLD = 70;
let searchSwipeStartY = 0;
let searchSwipeStartX = 0;

if (searchOverlay) {
  const backdrop = searchOverlay.querySelector('.search-overlay-backdrop');
  if (backdrop) {
    backdrop.addEventListener('click', closeSearchOverlay);
  }
  searchOverlay.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1) return;
      searchSwipeStartY = e.touches[0].clientY;
      searchSwipeStartX = e.touches[0].clientX;
    },
    { passive: true }
  );
  searchOverlay.addEventListener(
    'touchend',
    (e) => {
      if (e.changedTouches.length !== 1 || searchOverlay.classList.contains('hidden')) return;
      const deltaY = e.changedTouches[0].clientY - searchSwipeStartY;
      const deltaX = e.changedTouches[0].clientX - searchSwipeStartX;
      if (deltaY > SWIPE_DOWN_CLOSE_THRESHOLD && deltaY > Math.abs(deltaX)) closeSearchOverlay();
    },
    { passive: true }
  );
}

if (searchInput) {
  searchInput.addEventListener('input', (e) => {
    renderSearchSuggestions(e.target.value);
  });
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const q = searchInput.value.trim();
      if (q) {
        goToPlace(q, q);
        closeSearchOverlay(false);
      }
    }
    if (e.key === 'Escape') {
      closeSearchOverlay();
    }
  });
}

if (searchSuggestionsList) {
  searchSuggestionsList.addEventListener('click', (e) => {
    const btn = e.target.closest('.search-suggestion-item');
    if (!btn) return;
    const place = btn.dataset.place;
    if (place) {
      goToPlace(place, place);
      closeSearchOverlay(false);
    }
  });
}

if (searchMicBtn && recognition) {
  searchMicBtn.addEventListener('click', () => {
    if (searchOverlay && !searchOverlay.classList.contains('hidden')) {
      try {
        recognition.start();
      } catch (err) {
        // ignore
      }
    }
  });
}

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (searchOverlay && !searchOverlay.classList.contains('hidden')) {
    closeSearchOverlay();
  } else if (document.body.classList.contains('nav-drawer-open')) {
    closeNavDrawer();
  }
});

// --- 2. LM Studio: intent extraction ---
async function parseIntentWithLocalLLM(userInput) {
  try {
    const response = await fetch(LM_STUDIO_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'local-model',
        messages: [
          {
            role: 'system',
            content:
              'Extract only the main subject, place, or noun from the user command. Respond with a 1–3 word keyword, no punctuation.',
          },
          { role: 'user', content: userInput },
        ],
        temperature: 0.1,
      }),
    });

    if (!response.ok) throw new Error('Non-200 from LM Studio');

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content?.trim();
    if (content) return content;
    throw new Error('Empty LLM response');
  } catch (error) {
    console.warn('Local LLM failed, falling back to raw transcript.', error);
    return userInput;
  }
}

// --- 3a. Google Maps + Street View integration ---
window.initMap = function initMap() {
  console.log('[Faces & Places] initMap called');

  if (!window.google || !google.maps) {
    console.error('[Faces & Places] Google Maps JS API not available');
    return;
  }

  const mapEl = document.getElementById('map');
  if (!mapEl) {
    console.error('[Faces & Places] #map element not found');
    return;
  }

  const initialLatLng = { lat: 20, lng: 0 }; // world view

  map = new google.maps.Map(mapEl, {
    center: initialLatLng,
    zoom: 2,
    streetViewControl: false,
    mapTypeControl: false,
    fullscreenControl: false,
    gestureHandling: 'greedy',
  });

  // Resize after map loads - fixes blank map in fixed/absolute containers
  google.maps.event.addListenerOnce(map, 'idle', () => {
    google.maps.event.trigger(map, 'resize');
    map.setCenter(initialLatLng);
    // Default: earth video only; no nav on home. Nav appears when user searches.
  });
  // Also trigger immediately
  setTimeout(() => {
    google.maps.event.trigger(map, 'resize');
    map.setCenter(initialLatLng);
  }, 100);

  // POI minimap: 300x300, bottom right, dark style; created but hidden until a place is selected
  const poiMapEl = document.getElementById('poi-minimap');
  if (poiMapEl) {
    poiMinimap = new google.maps.Map(poiMapEl, {
      center: initialLatLng,
      zoom: 14,
      disableDefaultUI: true,
      zoomControl: false,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
      styles: POI_MINIMAP_STYLES,
      gestureHandling: 'none',
    });
    poiMinimapMarker = new google.maps.Marker({ map: poiMinimap });
    poiMinimapInfoWindow = new google.maps.InfoWindow({ maxWidth: 160 });
  }

  console.log('[Faces & Places] Map created');

  // Street View removed for performance; see streetview.html for extracted functionality.
  streetViewPanorama = null;
  streetViewService = null;

  geocoder = new google.maps.Geocoder();

  map.addListener('click', (e) => {
    if (e.latLng) {
      const lat = e.latLng.lat();
      const lng = e.latLng.lng();
      const poiIndex = getRoutePoiIndexAtLatLng(lat, lng);
      if (poiIndex >= 0) {
        selectRouteDestination(poiIndex);
      } else {
        updatePoiMinimap(lat, lng);
        handleMapClickForPlace(e.latLng);
      }
    }
  });

  console.log('[Faces & Places] geocoder ready');

  // Start earth background video on initial load when not in low-power mode
  if (!lowPowerMode) {
    resetFallbackVideoToDefault();
    const fallbackVideo = document.querySelector('.fallback-video');
    if (fallbackVideo) {
      fallbackVideo.play().catch(() => {});
    }
  }

  if (!learnAutoOpened) {
    enterLearnMode();
    currentLocationSummary = { name: 'Earth', city: null, country: null, lat: null, lng: null };
    requestLocationSummary('Earth');
    setExploreButtonAvailable(true);
    updateExploreButtonLabel();
  }
};

/** Bring the Google Maps / Street View layer into focus (earth stays as default until then). */
function bringMapsIntoFocus() {
  const wrapper = document.querySelector('.map-wrapper');
  if (wrapper) wrapper.classList.add('maps-in-focus');
}

/** If the given lat/lng is near a route POI, return that POI's index; otherwise -1. Used so clicking a POI on the map selects it for the whole experience. */
function getRoutePoiIndexAtLatLng(lat, lng) {
  const pois = currentRoutePOIs || [];
  if (!pois.length) return -1;
  const threshold = 0.0025;
  let bestIndex = -1;
  let bestDist = threshold * threshold;
  for (let i = 0; i < pois.length; i++) {
    const p = normalizeLatLng(pois[i].location);
    if (!p) continue;
    const dLat = p.lat - lat;
    const dLng = p.lng - lng;
    const dist = dLat * dLat + dLng * dLng;
    if (dist < bestDist) {
      bestDist = dist;
      bestIndex = i;
    }
  }
  return bestIndex;
}

/** Run reverse geocode, update place state, and fetch media for the clicked map location. Used by main map and POI minimap (split view). */
function handleMapClickForPlace(latLng) {
  if (!latLng) return;
  const lat = typeof latLng.lat === 'function' ? latLng.lat() : latLng.lat;
  const lng = typeof latLng.lng === 'function' ? latLng.lng() : latLng.lng;
  reverseGeocodeLatLng(latLng).then((name) => {
    const placeName = name || '';
    currentSearchLatLng = latLng;
    currentSearchPlaceName = placeName || null;
    currentLocationSummary = {
      ...currentLocationSummary,
      name: placeName || currentLocationSummary.name,
      lat,
      lng,
    };
    applyPlaceUpdateWithoutStreetView(latLng, placeName, placeName);
    lastMediaLatLng = { lat, lng };
    lastMediaTime = Date.now();
    if (exploreModeActive) refreshExploreFactCards();
    return placeName ? fetchPexelsMedia(placeName) : fetchPexelsMedia('travel photography');
  }).catch(() => {
    currentSearchLatLng = latLng;
    currentSearchPlaceName = null;
    applyPlaceUpdateWithoutStreetView(latLng, '', '');
    lastMediaLatLng = { lat, lng };
    lastMediaTime = Date.now();
    if (exploreModeActive) refreshExploreFactCards();
    fetchPexelsMedia('travel photography');
  });
}

/** Open hover callout on POI minimap for a given name and position; compact in small view, slightly larger in expanded. */
function showPoiMinimapHoverCallout(name, position) {
  if (!poiMinimapInfoWindow || !poiMinimap || !name) return;
  clearTimeout(poiMinimapInfoWindowCloseTimeout);
  const isExpanded = appOverlays && appOverlays.classList.contains('map-split-view');
  poiMinimapInfoWindow.setOptions({ maxWidth: isExpanded ? 180 : 130 });
  const escaped = String(name).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  poiMinimapInfoWindow.setContent(
    '<div class="poi-minimap-callout' + (isExpanded ? ' poi-minimap-callout-expanded' : '') + '">' + escaped + '</div>'
  );
  poiMinimapInfoWindow.open(poiMinimap, position);
}

/** Close POI minimap hover callout, optionally after a short delay to avoid flicker. */
function closePoiMinimapHoverCallout(delayMs) {
  if (delayMs) {
    poiMinimapInfoWindowCloseTimeout = setTimeout(() => {
      if (poiMinimapInfoWindow) poiMinimapInfoWindow.close();
    }, delayMs);
  } else {
    clearTimeout(poiMinimapInfoWindowCloseTimeout);
    if (poiMinimapInfoWindow) poiMinimapInfoWindow.close();
  }
}

/** Show POI minimap (500x225, bottom right) for the given lat/lng; hide if lat/lng are null. Draws path + circular markers when route has multiple POIs. */
function updatePoiMinimap(lat, lng) {
  const wrap = document.getElementById('poi-minimap-wrap');
  if (!poiMinimap || !wrap) return;

  closePoiMinimapHoverCallout(0);

  // Clear route overlays from previous update
  poiMinimapRouteMarkers.forEach((m) => { m.setMap(null); });
  poiMinimapRouteMarkers.length = 0;
  if (poiMinimapPathGray) {
    poiMinimapPathGray.setMap(null);
    poiMinimapPathGray = null;
  }
  if (poiMinimapPathOrange) {
    poiMinimapPathOrange.setMap(null);
    poiMinimapPathOrange = null;
  }
  if (poiMinimapMarker) poiMinimapMarker.setMap(null);

  if (lat == null || lng == null) {
    wrap.classList.add('hidden');
    wrap.setAttribute('aria-hidden', 'true');
    return;
  }

  /* Only show minimap in Explore; keep it hidden on main carousel view */
  if (exploreModeActive) {
    wrap.classList.remove('hidden');
    wrap.setAttribute('aria-hidden', 'false');
  } else {
    wrap.classList.add('hidden');
    wrap.setAttribute('aria-hidden', 'true');
  }
  const pos = { lat: lat, lng: lng };
  poiMinimap.setCenter(pos);
  poiMinimap.setZoom(12);

  const pois = currentRoutePOIs || [];
  const pathPoints = pois.map((p) => normalizeLatLng(p.location)).filter(Boolean);
  const currentIndex = pathPoints.findIndex(
    (p) => Math.abs(p.lat - lat) < 1e-5 && Math.abs(p.lng - lng) < 1e-5
  );
  const hasRoute = pathPoints.length > 1;

  if (hasRoute) {
    pathPoints.forEach((p, i) => {
      const isCurrent = i === currentIndex;
      const marker = new google.maps.Marker({
        position: p,
        map: poiMinimap,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: isCurrent ? 12 : 10,
          fillColor: isCurrent ? '#4285F4' : '#ffffff',
          fillOpacity: 1,
          strokeColor: isCurrent ? '#1a73e8' : 'rgba(0,0,0,0.25)',
          strokeWeight: 2,
        },
        zIndex: isCurrent ? 2 : 1,
      });
      marker.addListener('click', () => selectRouteDestination(i));
      const poiName = (pois[i] && pois[i].name) ? pois[i].name : '';
      marker.addListener('mouseover', () => { showPoiMinimapHoverCallout(poiName, p); });
      marker.addListener('mouseout', () => { closePoiMinimapHoverCallout(120); });
      poiMinimapRouteMarkers.push(marker);
    });
  } else {
    // Single place: one blue circle
    if (poiMinimapMarker) {
      poiMinimapMarker.setPosition(pos);
      poiMinimapMarker.setIcon({
        path: google.maps.SymbolPath.CIRCLE,
        scale: 12,
        fillColor: '#4285F4',
        fillOpacity: 1,
        strokeColor: '#1a73e8',
        strokeWeight: 2,
      });
      poiMinimapMarker.setMap(poiMinimap);
      if (!poiMinimapMarker._hoverListenersAdded) {
        poiMinimapMarker._hoverListenersAdded = true;
        poiMinimapMarker.addListener('mouseover', () => {
          const name = currentLocationSummary && currentLocationSummary.name ? currentLocationSummary.name : '';
          if (name) showPoiMinimapHoverCallout(name, pos);
        });
        poiMinimapMarker.addListener('mouseout', () => { closePoiMinimapHoverCallout(120); });
      }
    }
  }
}

function updateLocationLabels(landmarkName, cityName) {
  if (!locationLabels || !locationCityText) return;
  const landmarkRow = locationLandmarkText?.closest('.location-landmark');
  if (landmarkName && locationLandmarkText) {
    locationLandmarkText.textContent = landmarkName;
    landmarkRow?.classList.remove('hidden');
  } else if (landmarkRow) {
    landmarkRow.classList.add('hidden');
  }
  if (cityName) {
    locationCityText.textContent = cityName;
    locationLabels.classList.remove('hidden');
  } else {
    locationLabels.classList.add('hidden');
  }
  updateCarouselLocationLabel();
}

/** Update the small label under the video carousel (current POI / location, e.g. "Earth", "Paris, France"). */
function updateCarouselLocationLabel(override) {
  if (!carouselLocationLabel) return;
  const text =
    override !== undefined
      ? String(override)
      : (currentSearchPlaceName ||
          currentLocationSummary.name ||
          (locationCityText && locationCityText.textContent.trim()) ||
          (locationLandmarkText && locationLandmarkText.textContent.trim()) ||
          'Earth');
  carouselLocationLabel.textContent = text;
}

/** No-op: Street View removed; see streetview.html for extracted code. */
function showStreetViewLoader() {}
function hideStreetViewLoader() {}

/** Updates place state and shows fallback imagery only (no Street View). */
function applyPlaceUpdateWithoutStreetView(latLng, cityName, landmarkOverride) {
  removeFallbackVideoFromDOM();
  const mapWrapper = document.querySelector('.map-wrapper');
  if (mapWrapper) mapWrapper.classList.add('fallback-imagery-active');
  updateLocationLabels(landmarkOverride || null, cityName || null);
  setExploreButtonAvailable(true);

  const baseLatLng =
    latLng instanceof google.maps.LatLng
      ? latLng
      : new google.maps.LatLng(latLng.lat, latLng.lng);
  const lat = typeof baseLatLng.lat === 'function' ? baseLatLng.lat() : baseLatLng.lat;
  const lng = typeof baseLatLng.lng === 'function' ? baseLatLng.lng() : baseLatLng.lng;
  const placeKeyword = [landmarkOverride, cityName].filter(Boolean).join(' ') || 'travel';

  // Mapillary disabled site-wide (imagery quality feedback). Use Pexels + Pixabay only.
  const pexelsPromise = fetchPexelsPhotosForExploreMap(placeKeyword, 7);
  const pixabayPromise = fetchPixabayPhotosForExploreMap(placeKeyword, 5);

  Promise.all([pexelsPromise, pixabayPromise]).then(
    ([pexelsList, pixabayList]) => {
      const sevenPexels = pexelsList.slice(0, 7);
      const fivePixabay = pixabayList.slice(0, 5);
      const combined = shuffleArray([...sevenPexels, ...fivePixabay]).slice(0, 13);
      setMapillaryImages(combined, undefined, true);
    }
  );
}

// setStreetViewAtLatLng removed; see streetview.html.

function extractCityLabelFromGeocode(geocodeResult) {
  if (!geocodeResult || !geocodeResult.address_components) return null;
  const comps = geocodeResult.address_components;
  const locality =
    comps.find((c) => c.types.includes('locality')) ||
    comps.find((c) => c.types.includes('administrative_area_level_1'));
  const country = comps.find((c) => c.types.includes('country'));
  if (locality && country) {
    return `${locality.long_name}, ${country.long_name}`;
  }
  return geocodeResult.formatted_address || null;
}

function normalizeLatLng(location) {
  if (!location) return null;
  if (typeof location.lat === 'function' && typeof location.lng === 'function') {
    return { lat: location.lat(), lng: location.lng() };
  }
  if (
    typeof location.lat === 'number' &&
    typeof location.lng === 'number'
  ) {
    return { lat: location.lat, lng: location.lng };
  }
  return null;
}

function setRouteNav(cityLabel, pois) {
  if (!routeNav || !routeDestinationsList || !pois || !pois.length) return;

  currentRouteCity = cityLabel;
  currentRoutePOIs = pois.map((p) => ({
    name: p.name,
    location: p.location || p.latLng || p.geometry?.location || null,
  }));

  if (routeCityLabel) {
    routeCityLabel.textContent = cityLabel;
  }

  routeDestinationsList.innerHTML = '';

  currentRoutePOIs.forEach((poi, index) => {
    const li = document.createElement('li');
    li.className = 'route-destination';
    if (index === 0) li.classList.add('active');
    li.dataset.index = String(index);

    const dot = document.createElement('div');
    dot.className = 'route-destination-dot';

    const textWrap = document.createElement('div');
    textWrap.className = 'route-destination-text';

    const nameEl = document.createElement('div');
    nameEl.className = 'route-destination-name';
    nameEl.textContent = poi.name;

    const cityEl = document.createElement('div');
    cityEl.className = 'route-destination-city';
    cityEl.textContent = cityLabel;

    textWrap.appendChild(nameEl);
    textWrap.appendChild(cityEl);
    li.appendChild(dot);
    li.appendChild(textWrap);

    li.addEventListener('click', () => {
      selectRouteDestination(index);
    });

    routeDestinationsList.appendChild(li);
  });

  if (exploreModeActive) {
    routeNav.classList.remove('hidden');
    document.body.classList.add('has-route-nav');
  }
}

function closeRouteDrawer(useHistoryBack = true) {
  if (useHistoryBack && overlayStack.indexOf('route-drawer') !== -1) {
    history.back();
    return;
  }
  removeOverlayFromStack('route-drawer');
  document.body.classList.remove('route-drawer-open');
}

function selectRouteDestination(index) {
  if (
    !routeDestinationsList ||
    !currentRoutePOIs ||
    index < 0 ||
    index >= currentRoutePOIs.length
  ) {
    return;
  }
  if (routeNav && routeNav.classList.contains('route-nav--loading')) return;

  closeRouteDrawer();

  bringMapsIntoFocus();
  if (routeNav) routeNav.classList.add('route-nav--loading');

  // Update active state immediately so the UI feels responsive
  const items = Array.from(
    routeDestinationsList.querySelectorAll('.route-destination')
  );
  items.forEach((el, i) => {
    if (i === index) {
      el.classList.add('active');
    } else {
      el.classList.remove('active');
    }
  });

  const poi = currentRoutePOIs[index];
  const norm = normalizeLatLng(poi.location);
  if (!norm) return;

  // Recenter mini map + marker immediately
  if (map) {
    const latLngObj = new google.maps.LatLng(norm.lat, norm.lng);
    map.setCenter(latLngObj);
    map.setZoom(15);
    if (currentMarker) currentMarker.setMap(null);
    currentMarker = new google.maps.Marker({
      position: latLngObj,
      map,
      title: poi.name,
    });
  }
  updatePoiMinimap(norm.lat, norm.lng);

  lastMediaLatLng = { lat: norm.lat, lng: norm.lng };
  lastMediaTime = Date.now();
  audioSceneManager.setSceneFromLocation(currentRouteCity, poi.name);
  fetchPexelsMedia(`${poi.name} ${currentRouteCity || ''}`).catch(() => {});

  currentLocationSummary = {
    ...currentLocationSummary,
    name: poi.name,
    city: currentRouteCity || currentLocationSummary.city,
    country: currentLocationSummary.country,
    lat: norm.lat,
    lng: norm.lng,
  };
  updateExploreButtonLabel();
  scheduleLocationSummary(poi.name);
  refreshExploreFactCards();

  const poiLatLng =
    norm instanceof google.maps.LatLng
      ? norm
      : new google.maps.LatLng(norm.lat, norm.lng);
  currentSearchLatLng = poiLatLng;
  currentSearchPlaceName = poi.name;
  applyPlaceUpdateWithoutStreetView(poiLatLng, currentRouteCity || '', poi.name);
  if (routeNav) routeNav.classList.remove('route-nav--loading');
}

function resetFallbackVideoToDefault() {
  const fallbackVideo = document.querySelector('.fallback-video');
  if (!fallbackVideo) return;
  const sourceEl = fallbackVideo.querySelector('source');
  if (sourceEl) {
    sourceEl.src = DEFAULT_FALLBACK_VIDEO_SRC;
    fallbackVideo.load();
  } else {
    fallbackVideo.src = DEFAULT_FALLBACK_VIDEO_SRC;
  }
}

async function goToCelestialScene(displayName, searchPhrase) {
  addRecentSearch(searchPhrase);
  currentLocationSummary.originalSearchTerm = searchPhrase;

  const mapWrapper = document.querySelector('.map-wrapper');
  if (mapWrapper) mapWrapper.classList.add('fallback-imagery-active');

  if (routeNav) routeNav.classList.add('hidden');

  ensureFallbackVideoWrap();
  const pexelsKeyword =
    CELESTIAL_PEXELS_QUERY[displayName] ||
    (displayName === 'The Sun' || displayName === 'Sun' ? 'sun star space' : displayName + ' planet space');

  const cached = getSearchCache(displayName) || getSearchCache(searchPhrase);
  if (cached && cached.media && Array.isArray(cached.media) && cached.media.length > 0) {
    gallery.innerHTML = '';
    mediaItems = [];
    currentIndex = 0;
    buildGalleryDOM(cached.media);
    if (sessionIndicatorText) sessionIndicatorText.textContent = 'Ready';
  } else {
    const videoUrl = await fetchPexelsFirstVideoUrl(pexelsKeyword, 1);
    const fallbackVideo = document.querySelector('.fallback-video');
    if (fallbackVideo && videoUrl) {
      const sourceEl = fallbackVideo.querySelector('source');
      if (sourceEl) {
        sourceEl.src = videoUrl;
        fallbackVideo.load();
        fallbackVideo.play().catch(() => {});
      } else {
        fallbackVideo.src = videoUrl;
        fallbackVideo.play().catch(() => {});
      }
    }
    await fetchPexelsMedia(pexelsKeyword, { cacheKey: displayName }).catch(() => {});
  }

  currentLocationSummary = {
    ...currentLocationSummary,
    name: displayName,
    city: null,
    country: null,
    lat: null,
    lng: null,
    originalSearchTerm: searchPhrase,
  };

  updatePoiMinimap(null, null);
  setExploreButtonAvailable(true);
  updateExploreButtonLabel();
  requestLocationSummary(displayName);
}

async function goToPlace(keyword, fullTranscript) {
  const query = fullTranscript || keyword;
  const celestialName = isCelestialQuery(query);
  if (celestialName) {
    await goToCelestialScene(celestialName, query);
    return;
  }

  currentLocationSummary.originalSearchTerm = query;
  addRecentSearch(query);

  const cached = getSearchCache(query);
  const haveCachedGeocode = cached && cached.lat != null && cached.lng != null && cached.cityLabel;

  if (window.google && geocoder && haveCachedGeocode) {
    resetFallbackVideoToDefault();
    bringMapsIntoFocus();
    const lat = cached.lat;
    const lng = cached.lng;
    const cityLabel = cached.cityLabel;
    const displayName = cached.formattedAddress || query;
    const location = new google.maps.LatLng(lat, lng);

    if (map) {
      map.setCenter(location);
      map.setZoom(14);
      if (currentMarker) currentMarker.setMap(null);
      currentMarker = new google.maps.Marker({
        position: location,
        map: map,
        title: displayName,
      });
    }
    updatePoiMinimap(lat, lng);

    currentSearchLatLng = location;
    currentSearchPlaceName = displayName;
    lastMediaLatLng = { lat, lng };
    lastMediaTime = Date.now();

    applyPlaceUpdateWithoutStreetView(location, cityLabel, undefined);
    audioSceneManager.setSceneFromLocation(cityLabel, displayName);

    if (cached.media && Array.isArray(cached.media) && cached.media.length > 0) {
      gallery.innerHTML = '';
      mediaItems = [];
      currentIndex = 0;
      buildGalleryDOM(cached.media);
      if (sessionIndicatorText) sessionIndicatorText.textContent = 'Ready';
    } else {
      await fetchPexelsMedia(cityLabel || displayName, { cacheKey: query });
    }

    if (cityLabel) {
      if (cached.pois && Array.isArray(cached.pois) && cached.pois.length > 0) {
        const poisWithLocation = cached.pois.map((p) => ({
          name: p.name,
          location: new google.maps.LatLng(p.lat, p.lng),
        }));
        setRouteNav(cityLabel, poisWithLocation);
      } else {
        setRouteNav(cityLabel, [{ name: cityLabel, location }]);
        buildDynamicRouteNav(cityLabel, location, query).catch(() => {});
      }
    }

    currentLocationSummary = {
      ...currentLocationSummary,
      name: displayName,
      city: cityLabel || displayName,
      country: currentLocationSummary.country,
      lat,
      lng,
    };
    updateExploreButtonLabel();
    scheduleLocationSummary(cityLabel || displayName);
    if (exploreModeActive) refreshExploreFactCards();
    return;
  }

  if (!window.google || !geocoder) {
    if (cached && cached.media && Array.isArray(cached.media) && cached.media.length > 0) {
      gallery.innerHTML = '';
      mediaItems = [];
      currentIndex = 0;
      buildGalleryDOM(cached.media);
      if (sessionIndicatorText) sessionIndicatorText.textContent = 'Ready';
    } else {
      await fetchPexelsMedia(keyword, { cacheKey: query });
    }
    return;
  }

  resetFallbackVideoToDefault();
  bringMapsIntoFocus();

  try {
    const geocodeResult = await geocodeQuery(query);
    const location = geocodeResult.geometry.location;
    const displayName = geocodeResult.formatted_address || keyword;
    const cityLabel = extractCityLabelFromGeocode(geocodeResult) || displayName;

    updateLocationSummaryFromGeocode(geocodeResult);

    setSearchCache(query, {
      lat: location.lat(),
      lng: location.lng(),
      cityLabel,
      formattedAddress: geocodeResult.formatted_address,
    });

    if (map) {
      map.setCenter(location);
      map.setZoom(14);
      if (currentMarker) currentMarker.setMap(null);
      currentMarker = new google.maps.Marker({
        position: location,
        map: map,
        title: displayName,
      });
    }
    updatePoiMinimap(location.lat(), location.lng());

    currentSearchLatLng = location;
    currentSearchPlaceName = displayName;

    lastMediaLatLng = { lat: location.lat(), lng: location.lng() };
    lastMediaTime = Date.now();
    applyPlaceUpdateWithoutStreetView(location, cityLabel, undefined);
    audioSceneManager.setSceneFromLocation(cityLabel, displayName);
    await fetchPexelsMedia(cityLabel || displayName, { cacheKey: query });

    if (cityLabel) {
      setRouteNav(cityLabel, [{ name: cityLabel, location }]);
      buildDynamicRouteNav(cityLabel, location, query).catch((err) => {
        console.warn('POI search failed, keeping city-only nav', err);
      });
    }

    updateExploreButtonLabel();
    scheduleLocationSummary(cityLabel || displayName);
    if (exploreModeActive) refreshExploreFactCards();
  } catch (error) {
    console.warn('Geocoding failed, falling back to keyword search.', error);
    if (locationLabels) locationLabels.classList.add('hidden');
    currentSearchLatLng = null;
    currentSearchPlaceName = null;
    setExploreButtonAvailable(false);
    await fetchPexelsMedia(keyword, { cacheKey: query });
  }
}

// Places API max radius is 50km; use that for "nearest popular POIs"
const POI_SEARCH_RADIUS_METERS = 50000;

async function buildDynamicRouteNav(cityLabel, location, cacheKey) {
  if (!window.google) return;
  try {
    const { Place, SearchNearbyRankPreference } = await google.maps.importLibrary(
      'places'
    );

    const lat = typeof location.lat === 'function' ? location.lat() : location.lat;
    const lng = typeof location.lng === 'function' ? location.lng() : location.lng;
    const centerLiteral = { lat: Number(lat), lng: Number(lng) };

    // Minimal request to avoid 400: required fields + single type (tourist_attraction)
    const request = {
      fields: ['displayName', 'location'],
      locationRestriction: { center: centerLiteral, radius: POI_SEARCH_RADIUS_METERS },
      includedPrimaryTypes: ['tourist_attraction'],
      maxResultCount: 15,
      rankPreference: SearchNearbyRankPreference.POPULARITY,
    };

    const res = await Place.searchNearby(request);
    let places = (res && res.places) || [];

    if (!places.length) {
      const fallbackRes = await Place.searchNearby({
        fields: ['displayName', 'location'],
        locationRestriction: { center: centerLiteral, radius: 25000 },
        includedPrimaryTypes: ['museum'],
        maxResultCount: 10,
        rankPreference: SearchNearbyRankPreference.POPULARITY,
      });
      places = (fallbackRes && fallbackRes.places) || [];
    }

    if (!places.length) return;

    const pois = places
      .filter((p) => p.location)
      .map((p) => {
        const d = p.displayName;
        const name =
          (typeof d === 'string'
            ? d
            : d?.text ?? (typeof d?.string === 'function' ? d.string() : null)) ??
          'Point of interest';
        return { name, location: p.location };
      })
      .slice(0, 12);

    if (!pois.length) return;
    setRouteNav(cityLabel, pois);

    if (cacheKey) {
      const serialized = pois.map((p) => {
        const loc = p.location;
        const lat = typeof loc?.lat === 'function' ? loc.lat() : loc?.lat;
        const lng = typeof loc?.lng === 'function' ? loc.lng() : loc?.lng;
        return { name: p.name, lat, lng };
      });
      setSearchCache(cacheKey, { pois: serialized });
    }
  } catch (err) {
    console.warn('buildDynamicRouteNav error:', err);
  }
}

function geocodeQuery(query) {
  return new Promise((resolve, reject) => {
    geocoder.geocode({ address: query }, (results, status) => {
      if (status === 'OK' && results && results[0]) {
        resolve(results[0]);
      } else {
        reject(new Error('Geocode failed: ' + status));
      }
    });
  });
}

function reverseGeocodeLatLng(latLng) {
  return new Promise((resolve, reject) => {
    if (!geocoder) {
      resolve(null);
      return;
    }

    geocoder.geocode({ location: latLng }, (results, status) => {
      if (status === 'OK' && results && results[0]) {
        resolve(results[0].formatted_address);
      } else if (status === 'ZERO_RESULTS') {
        resolve(null);
      } else {
        reject(new Error('Reverse geocode failed: ' + status));
      }
    });
  });
}

function approximateDistanceMeters(lat1, lon1, lat2, lon2) {
  const toRad = (x) => (x * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// --- 3b. Pexels fetch + mixed media gallery ---
/** Fetch Pexels videos for a keyword and return the video file URL at the given index (0-based), or null. Use index 1 so background video differs from first carousel item. */
async function fetchPexelsFirstVideoUrl(keyword, videoIndex = 0) {
  const headers = { Authorization: PEXELS_API_KEY };
  const perPage = Math.max(4, videoIndex + 1);
  try {
    const res = await fetch(
      `https://api.pexels.com/videos/search?query=${encodeURIComponent(keyword)}&per_page=${perPage}`,
      { headers }
    );
    const data = await res.json();
    const videos = data.videos || [];
    const chosen = videos[videoIndex] || videos[0];
    if (!chosen || !chosen.video_files || !chosen.video_files.length) return null;
    const file =
      chosen.video_files.find((f) => f.quality === 'sd' && f.width >= 640) ||
      chosen.video_files[0];
    return file?.link || null;
  } catch {
    return null;
  }
}

/** Fetch Pixabay videos for carousel via proxy; returns [{ type: 'video', src }]. */
async function fetchPixabayVideos(keyword, perPage = 5) {
  const k = (keyword && String(keyword).trim()) || 'travel';
  try {
    const res = await fetch(
      `${PIXABAY_PROXY_URL}?type=videos&q=${encodeURIComponent(k)}&per_page=${perPage}`
    );
    if (!res.ok) return [];
    const data = await res.json();
    if (data.error) return [];
    const hits = data.hits || [];
    return hits
      .map((v) => {
        const vid = v.videos;
        const smallUrl = vid?.small?.url || vid?.tiny?.url;
        const fullUrl = vid?.medium?.url || vid?.large?.url || smallUrl;
        return smallUrl ? { type: 'video', src: smallUrl, srcFull: fullUrl } : null;
      })
      .filter(Boolean);
  } catch {
    return [];
  }
}

async function fetchPexelsMedia(keyword, options = {}) {
  const { cacheKey, onSceneReady } = options;

  gallery.innerHTML = '';
  mediaItems = [];
  currentIndex = 0;
  hideNoResults();

  const headers = { Authorization: PEXELS_API_KEY };
  sessionIndicatorText.textContent = 'Loading';

  const CAROUSEL_VIDEOS_MAX = 7;
  const perPagePexels = lowPowerMode ? 3 : 5;
  const perPagePixabay = lowPowerMode ? 2 : 3;
  try {
    const [pexelsRes, pixabayVideos] = await Promise.all([
      fetch(
        `https://api.pexels.com/videos/search?query=${encodeURIComponent(
          keyword
        )}&per_page=${perPagePexels}`,
        { headers }
      ),
      fetchPixabayVideos(keyword, perPagePixabay),
    ]);

    const pexelsData = await pexelsRes.json();
    const pexelsVideos = (pexelsData.videos || [])
      .map((v) => {
        const files = (v.video_files || []).slice().sort((a, b) => (a.width || 0) - (b.width || 0));
        const carouselFile =
          files.find((f) => f.quality === 'sd' && f.width >= 640) ||
          files.find((f) => f.width && f.width <= 1280) ||
          files[0];
        const lightboxFile =
          files.find((f) => f.quality === 'hd' && f.width >= 1280) ||
          files[files.length - 1] ||
          carouselFile;
        const carouselLink = carouselFile?.link;
        const lightboxLink = lightboxFile?.link || carouselLink;
        return carouselLink ? { type: 'video', src: carouselLink, srcFull: lightboxLink } : null;
      })
      .filter(Boolean);

    const combined = [...pexelsVideos, ...pixabayVideos].slice(0, CAROUSEL_VIDEOS_MAX);

    if (!combined.length) {
      showNoResults(`No results found for “${keyword}”. Try another place.`);
      sessionIndicatorText.textContent = 'Idle';
      onSceneReady?.();
      return;
    }

    if (cacheKey) setSearchCache(cacheKey, { media: combined });

    buildGalleryDOM(combined);
    sessionIndicatorText.textContent = 'Ready';
    onSceneReady?.();
  } catch (error) {
    console.error('Pexels fetch error:', error);
    showNoResults('Error loading media from Pexels.');
    statusText.textContent = 'Error loading media.';
    sessionIndicatorText.textContent = 'Idle';
    onSceneReady?.();
  }
}

// --- 4. Build gallery DOM (lazy-load: only set src for active ± LAZY_LOAD_RADIUS) ---
function loadGalleryMediaInRange() {
  const start = Math.max(0, currentIndex - LAZY_LOAD_RADIUS);
  const end = Math.min(galleryItemsData.length - 1, currentIndex + LAZY_LOAD_RADIUS);
  for (let i = start; i <= end; i++) {
    const el = mediaItems[i];
    const data = galleryItemsData[i];
    if (!el || !data || el.dataset.src === 'loaded') continue;
    if (data.type === 'image') {
      if (el.tagName === 'IMG' && !el.src) {
        el.src = data.src;
        el.alt = data.alt || '';
        el.dataset.src = 'loaded';
      }
    } else {
      if (el.tagName === 'VIDEO' && !el.src) {
        el.src = data.src;
        el.muted = true;
        el.loop = true;
        el.playsInline = true;
        el.dataset.src = 'loaded';
      }
    }
  }
}

function buildGalleryDOM(items) {
  galleryItemsData = items.map((item) => ({
    src: item.src,
    srcFull: item.srcFull || item.src,
    type: item.type || 'image',
    alt: item.alt || '',
  }));
  mediaItems = [];
  if (!gallery) return;
  gallery.innerHTML = '';
  items.forEach((item, index) => {
    let el;
    if (item.type === 'image') {
      el = document.createElement('img');
      el.alt = item.alt || '';
      // src set lazily in loadGalleryMediaInRange
    } else {
      el = document.createElement('video');
      el.muted = true;
      el.loop = true;
      el.playsInline = true;
      // src set lazily in loadGalleryMediaInRange
    }

    el.className = 'gallery-item';
    el.dataset.index = String(index);

    el.addEventListener('click', () => {
      if (index !== currentIndex) {
        requestAnimationFrame(() => {
          currentIndex = index;
          updateGalleryPositions();
        });
      } else {
        openLightboxForIndex(index);
      }
    });

    gallery.appendChild(el);
    mediaItems.push(el);
  });

  loadGalleryMediaInRange();
  updateGalleryPositions();
}

// --- 5. 3D positioning logic ---
/** Pause all gallery videos except the one at currentIndex; play only the in-context video. */
function syncCarouselVideoPlayback() {
  if (!mediaItems.length) return;
  mediaItems.forEach((item, index) => {
    if (item.tagName === 'VIDEO') {
      if (index === currentIndex) {
        item.play().catch(() => {});
      } else {
        item.pause();
      }
    }
  });
}

function updateGalleryPositions() {
  loadGalleryMediaInRange();
  mediaItems.forEach((item, index) => {
    item.className = 'gallery-item';

    if (index === currentIndex) {
      item.classList.add('active');
    } else if (index === currentIndex - 1) {
      item.classList.add('prev');
    } else if (index === currentIndex + 1) {
      item.classList.add('next');
    } else if (index < currentIndex - 1) {
      item.classList.add('prev-far');
    } else if (index > currentIndex + 1) {
      item.classList.add('next-far');
    }
  });
  syncCarouselVideoPlayback();
}

// Gallery swipe: horizontal swipe left/right for prev/next (mobile)
const GALLERY_SWIPE_THRESHOLD = 50;
const GALLERY_LONG_PRESS_MS = 500;
let galleryTouchStartX = 0;
let galleryTouchStartY = 0;
let galleryLongPressTimerId = null;

if (galleryContainer) {
  galleryContainer.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1) return;
      galleryTouchStartX = e.touches[0].clientX;
      galleryTouchStartY = e.touches[0].clientY;
      const item = e.target.closest('.gallery-item');
      if (item && item.dataset.index != null) {
        if (galleryLongPressTimerId) clearTimeout(galleryLongPressTimerId);
        galleryLongPressTimerId = setTimeout(() => {
          galleryLongPressTimerId = null;
          const idx = parseInt(item.dataset.index, 10);
          if (!Number.isNaN(idx) && idx >= 0 && idx < mediaItems.length) openLightboxForIndex(idx);
        }, GALLERY_LONG_PRESS_MS);
      }
    },
    { passive: true }
  );
  galleryContainer.addEventListener(
    'touchend',
    (e) => {
      if (galleryLongPressTimerId) {
        clearTimeout(galleryLongPressTimerId);
        galleryLongPressTimerId = null;
      }
      if (e.changedTouches.length !== 1 || !mediaItems.length) return;
      const deltaX = e.changedTouches[0].clientX - galleryTouchStartX;
      const deltaY = e.changedTouches[0].clientY - galleryTouchStartY;
      if (Math.abs(deltaX) < GALLERY_SWIPE_THRESHOLD || Math.abs(deltaX) <= Math.abs(deltaY)) return;
      const appOverlays = document.querySelector('.app-overlays');
      const inSplitView = appOverlays && appOverlays.classList.contains('map-split-view');
      let nextIdx = -1;
      if (deltaX > 0) {
        nextIdx = inSplitView ? nextImageOnlyIndex(-1) : currentIndex - 1;
        if (nextIdx < 0 || nextIdx === currentIndex) nextIdx = -1;
      } else {
        nextIdx = inSplitView ? nextImageOnlyIndex(1) : currentIndex + 1;
        if (nextIdx >= mediaItems.length || nextIdx === currentIndex) nextIdx = -1;
      }
      if (nextIdx >= 0) {
        requestAnimationFrame(() => {
          currentIndex = nextIdx;
          updateGalleryPositions();
        });
      }
    },
    { passive: true }
  );
  galleryContainer.addEventListener('touchcancel', () => {
    if (galleryLongPressTimerId) {
      clearTimeout(galleryLongPressTimerId);
      galleryLongPressTimerId = null;
    }
  });
}

// Gallery container click: left/right areas move carousel; center area enters Explore (main-content-row click thru)
if (galleryContainer) {
  galleryContainer.addEventListener('click', (e) => {
    const itemEl = e.target.closest('.gallery-item');
    if (itemEl) {
      return; // handled by per-item click handler
    }
    if (e.target.closest('.controls')) {
      return; // prev/next buttons handle navigation
    }
    const rect = galleryContainer.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const frac = x / rect.width;
    // Center 50%: click thru to Explore for this POI
    if (frac >= 0.25 && frac <= 0.75 && !exploreModeActive) {
      enterExploreMode();
      return;
    }
    // Left/right 25% each: move carousel (batched: reads first, then rAF for writes)
    const inSplitView = appOverlays && appOverlays.classList.contains('map-split-view');
    let nextIdx = -1;
    if (x < rect.width / 2) {
      nextIdx = inSplitView ? nextImageOnlyIndex(-1) : currentIndex - 1;
      if (nextIdx < 0 || nextIdx === currentIndex) nextIdx = -1;
    } else {
      nextIdx = inSplitView ? nextImageOnlyIndex(1) : currentIndex + 1;
      if (nextIdx >= mediaItems.length || nextIdx === currentIndex) nextIdx = -1;
    }
    if (nextIdx >= 0) {
      requestAnimationFrame(() => {
        currentIndex = nextIdx;
        updateGalleryPositions();
      });
    }
  });
}

function openLightboxForIndex(index) {
  if (!mediaLightbox || !mediaLightboxFrame) return;
  const item = mediaItems[index];
  const data = galleryItemsData[index];
  if (!item) return;

  currentIndex = index;
  updateGalleryPositions();

  mediaLightboxFrame.innerHTML = '';
  const lightboxSrc = (data && data.srcFull) || item.src;

  let node;
  if (item.tagName === 'IMG') {
    node = document.createElement('img');
    node.src = lightboxSrc;
    node.alt = (data && data.alt) || item.alt || '';
  } else {
    node = document.createElement('video');
    node.src = lightboxSrc;
    node.autoplay = true;
    node.controls = true;
    node.loop = true;
    node.playsInline = true;
  }
  node.className = 'media-lightbox-media';

  if (searchOverlay && !searchOverlay.classList.contains('hidden')) closeSearchOverlay(false);
  if (learnModeActive) exitLearnMode(false);
  if (document.body.classList.contains('route-drawer-open')) closeRouteDrawer(false);
  mediaLightboxFrame.appendChild(node);
  mediaLightbox.setAttribute('aria-hidden', 'false');
  pushOverlayState('lightbox');
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      mediaLightbox.classList.add('is-open');
    });
  });
  isLightboxOpen = true;
}

function closeLightbox(useHistoryBack = true) {
  if (!mediaLightbox || !mediaLightboxFrame) return;
  if (useHistoryBack && overlayStack.indexOf('lightbox') !== -1) {
    history.back();
    return;
  }
  removeOverlayFromStack('lightbox');
  mediaLightbox.classList.remove('is-open');
  mediaLightbox.setAttribute('aria-hidden', 'true');
  const onTransitionEnd = () => {
    mediaLightbox.removeEventListener('transitionend', onTransitionEnd);
    mediaLightboxFrame.innerHTML = '';
  };
  mediaLightbox.addEventListener('transitionend', onTransitionEnd);
  isLightboxOpen = false;
}

function stepLightbox(delta) {
  if (!mediaItems.length) return;
  const nextIndex = (currentIndex + delta + mediaItems.length) % mediaItems.length;
  openLightboxForIndex(nextIndex);
}

if (lightboxCloseBtn) {
  lightboxCloseBtn.addEventListener('click', () => {
    closeLightbox();
  });
}

if (mediaLightbox) {
  mediaLightbox.addEventListener('click', (e) => {
    if (
      e.target === mediaLightbox ||
      e.target.classList.contains('media-lightbox-backdrop')
    ) {
      closeLightbox();
    }
  });
}

if (exploreChatSend) {
  exploreChatSend.addEventListener('click', () => {
    handleExploreChatSend();
  });
}

if (exploreChatInput) {
  exploreChatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleExploreChatSend();
    }
  });
}

if (lightboxPrevBtn) {
  lightboxPrevBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    stepLightbox(-1);
  });
}

if (lightboxNextBtn) {
  lightboxNextBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    stepLightbox(1);
  });
}

document.addEventListener('keydown', (e) => {
  if (!isLightboxOpen) return;
  if (e.key === 'Escape') {
    closeLightbox();
  } else if (e.key === 'ArrowLeft') {
    stepLightbox(-1);
  } else if (e.key === 'ArrowRight') {
    stepLightbox(1);
  }
});

function nextImageOnlyIndex(delta) {
  if (!mediaItems.length) return currentIndex;
  let idx = currentIndex;
  for (let i = 0; i < mediaItems.length; i++) {
    idx = (idx + delta + mediaItems.length) % mediaItems.length;
    if (mediaItems[idx].tagName === 'IMG') return idx;
  }
  return currentIndex;
}

// Navigation buttons (batched: read inSplitView first, then rAF for state + DOM writes)
prevBtn.addEventListener('click', () => {
  const inSplitView = appOverlays && appOverlays.classList.contains('map-split-view');
  let nextIdx = currentIndex;
  if (inSplitView) {
    nextIdx = nextImageOnlyIndex(-1);
  } else if (currentIndex > 0) {
    nextIdx = currentIndex - 1;
  }
  if (nextIdx !== currentIndex) {
    requestAnimationFrame(() => {
      currentIndex = nextIdx;
      updateGalleryPositions();
    });
  }
});

nextBtn.addEventListener('click', () => {
  const inSplitView = appOverlays && appOverlays.classList.contains('map-split-view');
  let nextIdx = currentIndex;
  if (inSplitView) {
    nextIdx = nextImageOnlyIndex(1);
  } else if (currentIndex < mediaItems.length - 1) {
    nextIdx = currentIndex + 1;
  }
  if (nextIdx !== currentIndex) {
    requestAnimationFrame(() => {
      currentIndex = nextIdx;
      updateGalleryPositions();
    });
  }
});

// POI minimap expand (50% split view: explore left, map right) and close
let poiMinimapClickListener = null;
const poiMinimapExpandBtn = document.getElementById('poi-minimap-expand-btn');
const poiMinimapCloseBtn = document.getElementById('poi-minimap-close-btn');

function enterMapSplitView() {
  if (!appOverlays) return;
  const wrap = document.getElementById('poi-minimap-wrap');
  if (!wrap || !poiMinimap) return;
  appOverlays.classList.add('map-split-view');
  document.querySelector('.map-wrapper')?.classList.add('map-split-view');
  wrap.classList.remove('hidden');
  wrap.setAttribute('aria-hidden', 'false');
  if (poiMinimapExpandBtn) poiMinimapExpandBtn.classList.add('hidden');
  if (poiMinimapCloseBtn) poiMinimapCloseBtn.classList.remove('hidden');
  if (mediaItems.length && mediaItems[currentIndex] && mediaItems[currentIndex].tagName === 'VIDEO') {
    let idx = currentIndex;
    while (idx < mediaItems.length && mediaItems[idx].tagName === 'VIDEO') idx++;
    if (idx >= mediaItems.length) {
      idx = currentIndex - 1;
      while (idx >= 0 && mediaItems[idx].tagName === 'VIDEO') idx--;
    }
    if (idx >= 0 && idx < mediaItems.length) {
      const targetIdx = idx;
      requestAnimationFrame(() => {
        currentIndex = targetIdx;
        updateGalleryPositions();
      });
    }
  }
  if (lastMediaLatLng && lastMediaLatLng.lat != null && lastMediaLatLng.lng != null) {
    updatePoiMinimap(lastMediaLatLng.lat, lastMediaLatLng.lng);
  } else if (currentSearchLatLng) {
    const lat = typeof currentSearchLatLng.lat === 'function' ? currentSearchLatLng.lat() : currentSearchLatLng.lat;
    const lng = typeof currentSearchLatLng.lng === 'function' ? currentSearchLatLng.lng() : currentSearchLatLng.lng;
    updatePoiMinimap(lat, lng);
  }
  poiMinimap.setOptions({ gestureHandling: 'greedy' });
  poiMinimapClickListener = poiMinimap.addListener('click', (e) => {
    if (e.latLng) {
      const lat = e.latLng.lat();
      const lng = e.latLng.lng();
      const poiIndex = getRoutePoiIndexAtLatLng(lat, lng);
      if (poiIndex >= 0) {
        selectRouteDestination(poiIndex);
      } else {
        updatePoiMinimap(lat, lng);
        handleMapClickForPlace(e.latLng);
      }
    }
  });
  google.maps.event.trigger(poiMinimap, 'resize');
}

function exitMapSplitView() {
  if (!appOverlays) return;
  appOverlays.classList.remove('map-split-view');
  document.querySelector('.map-wrapper')?.classList.remove('map-split-view');
  if (poiMinimap) {
    poiMinimap.setOptions({ gestureHandling: 'none' });
    if (poiMinimapClickListener) {
      google.maps.event.removeListener(poiMinimapClickListener);
      poiMinimapClickListener = null;
    }
  }
  if (poiMinimapExpandBtn) poiMinimapExpandBtn.classList.remove('hidden');
  if (poiMinimapCloseBtn) poiMinimapCloseBtn.classList.add('hidden');
  const wrap = document.getElementById('poi-minimap-wrap');
  if (wrap && currentSearchLatLng == null) wrap.classList.add('hidden');
}

if (poiMinimapExpandBtn) {
  poiMinimapExpandBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    enterMapSplitView();
  });
}
if (poiMinimapCloseBtn) {
  poiMinimapCloseBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    exitMapSplitView();
  });
}

// --- 6. Helpers: no results / initial demo ---
function showNoResults(message) {
  noResultsEl.textContent = message;
  noResultsEl.classList.remove('hidden');
}

function hideNoResults() {
  noResultsEl.classList.add('hidden');
}

// Recent searches: render any from session
renderRecentSearches();

// --- Sound toggle in header (always visible) ---
let audioMuted = true;
if (audioMuteBtn) {
  audioMuteBtn.classList.add('muted');
  const icon = audioMuteBtn.querySelector('.audio-mute-icon');
  const label = audioMuteBtn.querySelector('.audio-mute-label');
  if (icon) icon.textContent = '\u{1F507}';
  if (label) label.textContent = 'Sound off';
  audioMuteBtn.addEventListener('click', () => {
    audioMuted = !audioMuted;
    if (!audioMuted) audioSceneManager.enable();
    audioSceneManager.setMasterVolume(audioMuted ? 0 : 1);
    audioMuteBtn.classList.toggle('muted', audioMuted);
    const iconEl = audioMuteBtn.querySelector('.audio-mute-icon');
    const labelEl = audioMuteBtn.querySelector('.audio-mute-label');
    if (iconEl) iconEl.textContent = audioMuted ? '\u{1F507}' : '\u{1F50A}';
    if (labelEl) labelEl.textContent = audioMuted ? 'Sound off' : 'Sound on';
    audioMuteBtn.setAttribute('aria-label', audioMuted ? 'Unmute' : 'Mute');
    audioMuteBtn.title = audioMuted ? 'Sound off' : 'Sound on';
  });
}

// --- Explore mode (Explore button goes directly into Street View) ---
if (exploreToggleBtn) {
  exploreToggleBtn.addEventListener('click', () => {
    if (exploreModeActive) return;
    enterExploreMode();
  });
}
const exploreCtaBtn = document.getElementById('explore-cta-btn');
if (exploreCtaBtn) {
  exploreCtaBtn.addEventListener('click', () => {
    if (exploreModeActive) return;
    enterExploreMode();
  });
}
const exploreEntryLayer = document.getElementById('explore-entry-layer');
if (exploreEntryLayer) {
  exploreEntryLayer.addEventListener('click', () => {
    if (exploreModeActive) return;
    enterExploreMode();
  });
}
if (exploreBackBtn) {
  exploreBackBtn.addEventListener('click', () => {
    if (overlayStack.indexOf('explore') !== -1) history.back();
    else exitExploreMode();
  });
}
[exploreTabMap, exploreTabMedia].forEach((btn) => {
  if (!btn) return;
  btn.addEventListener('click', () => {
    const view = btn.dataset.view;
    if (view && exploreModeActive) setExploreTabActive(view);
  });
});
if (fallbackMapillaryPrev) {
  fallbackMapillaryPrev.addEventListener('click', (e) => {
    e.stopPropagation();
    if (mapillaryImagesList.length > 1) {
      showMapillaryAtIndex(mapillaryCurrentIndex - 1);
      startBackgroundSlideshow();
    }
  });
}
if (fallbackMapillaryNext) {
  fallbackMapillaryNext.addEventListener('click', (e) => {
    e.stopPropagation();
    if (mapillaryImagesList.length > 1) {
      showMapillaryAtIndex(mapillaryCurrentIndex + 1);
      startBackgroundSlideshow();
    }
  });
}
if (poiMenuBtn) {
  poiMenuBtn.addEventListener('click', () => {
    if (document.body.classList.contains('route-drawer-open')) {
      closeRouteDrawer(true);
    } else {
      if (searchOverlay && !searchOverlay.classList.contains('hidden')) closeSearchOverlay(false);
      if (learnModeActive) exitLearnMode(false);
      if (isLightboxOpen) closeLightbox(false);
      document.body.classList.add('route-drawer-open');
      pushOverlayState('route-drawer');
    }
  });
}
const routeDrawerClose = document.getElementById('route-drawer-close');
if (routeDrawerClose) {
  routeDrawerClose.addEventListener('click', closeRouteDrawer);
}
if (routeDrawerBackdrop) {
  routeDrawerBackdrop.addEventListener('click', closeRouteDrawer);
}

// --- Mobile nav drawer (hamburger): open/close and link actions ---
const navDrawerToggle = document.getElementById('nav-drawer-toggle');
const navDrawer = document.getElementById('nav-drawer');
const navDrawerClose = document.getElementById('nav-drawer-close');
const navDrawerBackdrop = document.getElementById('nav-drawer-backdrop');
const navDrawerAskMe = document.getElementById('nav-drawer-ask-me');
const navDrawerExplore = document.getElementById('nav-drawer-explore');
const navDrawerPlaces = document.getElementById('nav-drawer-places');
const navDrawerSound = document.getElementById('nav-drawer-sound');
const navDrawerSoundLabel = navDrawerSound && navDrawerSound.querySelector('.nav-drawer-sound-label');
const navDrawerSoundIcon = navDrawerSound && navDrawerSound.querySelector('.nav-drawer-sound-icon');

function closeNavDrawer() {
  document.body.classList.remove('nav-drawer-open');
  if (navDrawerToggle) navDrawerToggle.setAttribute('aria-expanded', 'false');
}

function openNavDrawer() {
  document.body.classList.add('nav-drawer-open');
  if (navDrawerToggle) navDrawerToggle.setAttribute('aria-expanded', 'true');
  if (navDrawerExplore) {
    navDrawerExplore.classList.toggle('hidden', !exploreToggleBtn || exploreToggleBtn.classList.contains('hidden'));
  }
  if (navDrawerPlaces) {
    navDrawerPlaces.classList.toggle('hidden', !document.body.classList.contains('has-route-nav'));
  }
  if (navDrawerSoundLabel) {
    navDrawerSoundLabel.textContent = typeof audioMuted !== 'undefined' && audioMuted ? 'Sound off' : 'Sound on';
  }
  if (navDrawerSoundIcon) {
    navDrawerSoundIcon.textContent = typeof audioMuted !== 'undefined' && audioMuted ? '\u{1F507}' : '\u{1F50A}';
  }
}

if (navDrawerToggle) {
  navDrawerToggle.addEventListener('click', () => {
    if (document.body.classList.contains('nav-drawer-open')) closeNavDrawer();
    else openNavDrawer();
  });
}
if (navDrawerClose) navDrawerClose.addEventListener('click', closeNavDrawer);
if (navDrawerBackdrop) navDrawerBackdrop.addEventListener('click', closeNavDrawer);

if (navDrawer) {
  navDrawer.addEventListener('click', (e) => {
    const link = e.target.closest('a.nav-drawer-link[href]');
    if (link && link.getAttribute('href').startsWith('#')) {
      closeNavDrawer();
    }
  });
}

if (navDrawerAskMe && micBtn) {
  navDrawerAskMe.addEventListener('click', () => {
    closeNavDrawer();
    micBtn.click();
  });
}
if (navDrawerExplore) {
  navDrawerExplore.addEventListener('click', () => {
    closeNavDrawer();
    if (!exploreModeActive && exploreToggleBtn && !exploreToggleBtn.classList.contains('hidden')) {
      enterExploreMode();
    } else if (exploreCtaBtn && !exploreCtaBtn.closest('.hidden')) {
      enterExploreMode();
    }
  });
}
if (navDrawerPlaces) {
  navDrawerPlaces.addEventListener('click', () => {
    closeNavDrawer();
    if (routeNav && !routeNav.classList.contains('hidden')) {
      document.body.classList.add('route-drawer-open');
      pushOverlayState('route-drawer');
    }
  });
}
if (navDrawerSound && audioMuteBtn) {
  navDrawerSound.addEventListener('click', () => {
    audioMuteBtn.click();
    if (navDrawerSoundLabel) navDrawerSoundLabel.textContent = audioMuted ? 'Sound off' : 'Sound on';
    if (navDrawerSoundIcon) navDrawerSoundIcon.textContent = audioMuted ? '\u{1F507}' : '\u{1F50A}';
  });
}

if (streetviewClickCatcher) {
  streetviewClickCatcher.addEventListener('click', () => {
    if (!exploreModeActive) enterExploreMode();
  });
}

function resetExploreIdleTimer() {
  if (lowPowerMode || isMobileOrTouch() || exploreModeActive) return;
  cancelExplorePovAnimation();
  cancelExploreIdleAnimation();
}
const EXPLORE_IDLE_THROTTLE_MS = 300;
let lastResetExploreIdleAt = 0;
function throttledResetExploreIdleTimer() {
  const now = performance.now();
  if (now - lastResetExploreIdleAt >= EXPLORE_IDLE_THROTTLE_MS) {
    lastResetExploreIdleAt = now;
    if (exploreIdleSettleTimerId != null) {
      clearTimeout(exploreIdleSettleTimerId);
      exploreIdleSettleTimerId = null;
    }
    exploreIdleSettleTimerId = setTimeout(() => {
      exploreIdleSettleTimerId = null;
      resetExploreIdleTimer();
    }, EXPLORE_IDLE_SETTLE_MS);
  }
}
document.addEventListener('mousemove', throttledResetExploreIdleTimer);
document.addEventListener('click', throttledResetExploreIdleTimer);
// For any future touchstart/touchmove/wheel/scroll listeners that do not call preventDefault(), use { passive: true }.

// Initial carousel: deferred so map and first paint stay fast
function scheduleInitialPexels() {
  const run = () => {
    fetchPexelsMedia('nebula galaxy space', { videoFirst: true }).catch(() => {});
  };
  if (typeof requestIdleCallback !== 'undefined') {
    requestIdleCallback(run, { timeout: 2000 });
  } else {
    setTimeout(run, 500);
  }
}
scheduleInitialPexels();

// Defer analytics until after load to keep initial load light
window.addEventListener('load', function loadGtag() {
  window.removeEventListener('load', loadGtag);
  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  window.gtag = gtag;
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=G-SD7L07TVBS';
  document.head.appendChild(s);
  s.onload = function () {
    gtag('js', new Date());
    gtag('config', 'G-SD7L07TVBS');
  };
});

// Deep linking: apply route from hash on initial load
applyRouteFromHash();