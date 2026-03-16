<template>
  <main class="content-area planner-view">
    <div class="hero-header">
      <h1 class="section-title">{{ appStore.activeSearchTerm }} Itinerary</h1>
      <p class="section-subtitle">You've felt the vibe. Now assemble the perfect trip. Prices, proximity, and reservations at a glance.</p>
    </div>

    <!-- The Logistics Component Grid -->
    <div class="component-grid">
      <LogisticsMap />
      <PlaceListings />
      <ItineraryCart />
    </div>
  </main>
</template>

<script setup>
import { useAppStore } from '../../stores/app'
import LogisticsMap from './LogisticsMap.vue'
import PlaceListings from './PlaceListings.vue'
import ItineraryCart from './ItineraryCart.vue'

const appStore = useAppStore()
</script>

<style scoped>
.planner-view {
  flex: 1;
  padding: 40px;
  display: flex;
  flex-direction: column;
  max-width: 1400px;
  margin: 0 auto;
  width: 100%;
}

.hero-header {
  margin-bottom: 40px;
}

.section-title {
  font-family: 'Playfair Display', serif;
  font-size: 3.5rem;
  margin-bottom: 8px;
  line-height: 1.1;
}

.section-subtitle {
  font-size: 1.2rem;
  color: #64748b; /* Slightly darker for planner mode */
  max-width: 600px;
}

.component-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 24px;
}
</style>
