import { defineStore } from 'pinia'
import { searchDestination, fetchNearbyPlaces, buildContextForAI } from '../services/travelData'

export const useAppStore = defineStore('app', {
  state: () => ({
    // 'immersive' or 'planner'
    mode: 'immersive',

    // Core application POI context (e.g. "Havana", "Grand Canyon")
    activeSearchTerm: 'Paris, France',

    // User-entered query for the current discovery session
    searchQuery: '',

    // Async loading flags
    isFetching: false,

    // Current map target for Cesium / maps
    mapTarget: {
      lat: 48.8566,
      lng: 2.3522,
    },

    // Cinematic slides for the Immerse stage
    slides: [],
    currentSlide: 0,

    // Places and itinerary shared with planner components
    places: [],
    itinerary: [],
    activePlaceId: null,
    activeCategory: 'hiking',
    visibleCount: 8,

    // The rich JSON context gathered from Places/Wiki to feed to LLM
    poiContext: null,
  }),
  actions: {
    toggleMode() {
      this.mode = this.mode === 'immersive' ? 'planner' : 'immersive'
    },

    /**
     * Kick off the full discovery pipeline:
     * - Places searchText + Wikipedia + media for slides
     * - Nearby places for planner / map overlays
     * - Build a context object for Learn / AI consumers
     */
    async startDiscovery() {
      const q = (this.searchQuery || '').trim()
      if (!q) return

      this.isFetching = true
      try {
        const { mapTarget, address, wikiExtract, slides } = await searchDestination(q)

        if (mapTarget && typeof mapTarget.lat === 'number' && typeof mapTarget.lng === 'number') {
          this.mapTarget = { ...mapTarget }
        }

        this.activeSearchTerm = q
        this.slides = slides || []
        this.currentSlide = 0

        // Preload nearby places for the default category
        this.activeCategory = 'hiking'
        this.visibleCount = 8
        this.places = await fetchNearbyPlaces(this.mapTarget, this.activeCategory)

        // Build a high-level context object for any Learn / AI consumers
        this.poiContext = buildContextForAI({
          originalSearchTerm: q,
          mapTarget: this.mapTarget,
          address,
          nearbyPlaces: this.places,
        })

        // Ensure we land in Immerse mode after a successful search
        this.mode = 'immersive'
      } finally {
        this.isFetching = false
      }
    },

    nextSlide() {
      if (this.currentSlide < this.slides.length - 1) {
        this.currentSlide += 1
      }
    },

    prevSlide() {
      if (this.currentSlide > 0) {
        this.currentSlide -= 1
      }
    },

    setActiveCategory(category) {
      if (this.activeCategory === category) return
      this.activeCategory = category
      this.visibleCount = 8
      this.refreshNearbyPlaces()
    },

    async refreshNearbyPlaces() {
      if (!this.mapTarget || !this.mapTarget.lat || !this.mapTarget.lng) return
      this.places = await fetchNearbyPlaces(this.mapTarget, this.activeCategory)
    },

    loadMorePlaces() {
      // Cap to 16; the service fetches up to 16 in one call
      if (this.visibleCount < 16) {
        this.visibleCount += 8
      }
    },

    focusPlace(place) {
      this.activePlaceId = place?.id || null
    },

    addToItinerary(place) {
      if (!place) return
      if (!this.itinerary.find((p) => p.id === place.id)) {
        this.itinerary.push(place)
      }
    },
  },
})

