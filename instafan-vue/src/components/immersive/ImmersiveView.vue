<template>
  <main class="content-area immersive-view">
    <div class="hero-header">
      <h1 class="section-title">{{ appStore.activeSearchTerm }}</h1>
      <p class="section-subtitle">
        Type any city or landmark, then let Instafan stitch together cinematic flyovers, ambient sound, and cultural context before you plan.
      </p>
    </div>

    <!-- Stage 1: Search -->
    <section class="search-section">
      <label class="field-label" for="immersive-search-input">Where to next?</label>
      <div class="search-row">
        <input
          id="immersive-search-input"
          v-model="appStore.searchQuery"
          type="text"
          class="search-input"
          placeholder="e.g. Grand Canyon, Havana, Tokyo"
          :disabled="appStore.isFetching"
          @keyup.enter="appStore.startDiscovery"
        />
        <button
          class="search-btn"
          type="button"
          :disabled="appStore.isFetching || !appStore.searchQuery"
          @click="appStore.startDiscovery"
        >
          {{ appStore.isFetching ? 'Discovering…' : 'Discover' }}
        </button>
      </div>
      <p class="search-hint">
        Powered by Google Places, Wikipedia, and cinematic media APIs. Results flow into both the Immersive and Planner modes.
      </p>
    </section>

    <!-- Stage 2: Immerse – cinematic slides synced with the flyover map component -->
    <section v-if="appStore.slides.length" class="slides-section">
      <div class="slides-header">
        <h2 class="slides-title">Cinematic overview</h2>
        <p class="slides-subtitle">Swipe through the vibe, details, and moments we found for this destination.</p>
      </div>
      <div class="slides-track">
        <article
          v-for="(slide, index) in appStore.slides"
          :key="index"
          :class="['slide-card', { active: index === appStore.currentSlide }]"
          @click="appStore.currentSlide = index"
        >
          <p class="slide-category">{{ slide.category }}</p>
          <h3 class="slide-heading">{{ slide.title }}</h3>
          <p class="slide-desc">{{ slide.desc }}</p>
        </article>
      </div>
      <div class="slides-controls">
        <button
          class="pill-btn"
          type="button"
          :disabled="appStore.currentSlide === 0"
          @click="appStore.prevSlide"
        >
          ← Previous
        </button>
        <button
          class="pill-btn"
          type="button"
          :disabled="appStore.currentSlide === appStore.slides.length - 1"
          @click="appStore.nextSlide"
        >
          Next →
        </button>
      </div>
    </section>

    <!-- Sensory component grid, including the Cesium-based FlyoverMap which uses mapTarget from the store -->
    <section class="component-grid">
      <SpatialAudioPlayer />
      <CinematicBackground />
      <CulturalOverlay />
      <FlyoverMap />
    </section>
  </main>
</template>

<script setup>
import { useAppStore } from '../../stores/app'
import SpatialAudioPlayer from './SpatialAudioPlayer.vue'
import CinematicBackground from './CinematicBackground.vue'
import CulturalOverlay from './CulturalOverlay.vue'
import FlyoverMap from './FlyoverMap.vue'

const appStore = useAppStore()
</script>

<style scoped>
.immersive-view {
  flex: 1;
  padding: 40px;
  display: flex;
  flex-direction: column;
  max-width: 1400px;
  margin: 0 auto;
  width: 100%;
  gap: 32px;
}

.hero-header {
  margin-bottom: 8px;
}

.section-title {
  font-family: 'Playfair Display', serif;
  font-size: 3.2rem;
  margin-bottom: 8px;
  line-height: 1.1;
}

.section-subtitle {
  font-size: 1.1rem;
  color: #94a3b8;
  max-width: 640px;
}

.search-section {
  padding: 20px 24px;
  border-radius: 20px;
  background: rgba(15, 23, 42, 0.72);
  border: 1px solid rgba(148, 163, 184, 0.5);
  backdrop-filter: blur(18px);
}

.field-label {
  display: block;
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: #cbd5f5;
  margin-bottom: 8px;
}

.search-row {
  display: flex;
  gap: 12px;
  align-items: center;
}

.search-input {
  flex: 1;
  padding: 14px 16px;
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.7);
  background: rgba(15, 23, 42, 0.85);
  color: #e5e7eb;
  font-size: 1rem;
  outline: none;
}

.search-input:focus-visible {
  border-color: #38bdf8;
  box-shadow: 0 0 0 1px rgba(56, 189, 248, 0.4);
}

.search-btn {
  border-radius: 999px;
  border: none;
  background: #fbbf24;
  color: #111827;
  font-weight: 600;
  padding: 12px 20px;
  cursor: pointer;
  font-size: 0.95rem;
  transition: transform 0.15s ease, box-shadow 0.15s ease, background 0.2s ease;
  white-space: nowrap;
}

.search-btn:disabled {
  opacity: 0.6;
  cursor: default;
  box-shadow: none;
}

.search-btn:not(:disabled):hover {
  transform: translateY(-1px);
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.45);
  background: #facc15;
}

.search-hint {
  margin-top: 8px;
  font-size: 0.85rem;
  color: #9ca3af;
}

.slides-section {
  padding: 16px 0 8px;
  border-top: 1px solid rgba(148, 163, 184, 0.4);
}

.slides-header {
  margin-bottom: 12px;
}

.slides-title {
  font-size: 1rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #cbd5f5;
}

.slides-subtitle {
  font-size: 0.95rem;
  color: #9ca3af;
}

.slides-track {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(220px, 1fr);
  gap: 12px;
  padding: 8px 0;
  overflow-x: auto;
}

.slide-card {
  padding: 16px 18px;
  border-radius: 18px;
  background: rgba(15, 23, 42, 0.8);
  border: 1px solid rgba(148, 163, 184, 0.5);
  cursor: pointer;
  transition: border-color 0.18s ease, background 0.18s ease, transform 0.18s ease;
}

.slide-card:hover {
  transform: translateY(-2px);
  border-color: rgba(248, 250, 252, 0.85);
}

.slide-card.active {
  border-color: #e5e7eb;
  background: rgba(15, 23, 42, 0.95);
}

.slide-category {
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.16em;
  color: #38bdf8;
  margin-bottom: 6px;
}

.slide-heading {
  font-family: 'Playfair Display', serif;
  font-size: 1.3rem;
  margin-bottom: 6px;
}

.slide-desc {
  font-size: 0.9rem;
  color: #cbd5e1;
}

.slides-controls {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 4px;
}

.pill-btn {
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.7);
  background: transparent;
  color: #e5e7eb;
  padding: 6px 14px;
  font-size: 0.85rem;
  cursor: pointer;
}

.pill-btn:disabled {
  opacity: 0.4;
  cursor: default;
}

.component-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 24px;
}
</style>
