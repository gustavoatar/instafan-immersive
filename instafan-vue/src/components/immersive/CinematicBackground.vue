<template>
  <div class="api-card cinematic-bg">
    <div class="card-header">
      <span class="card-category">Cinematic Movement</span>
      <span class="card-source">Pexels + Mapillary</span>
    </div>
    <h2 class="card-title">&lt;CinematicBackground /&gt;</h2>
    <p class="card-desc">Hooks the background to hyper-local video and crowd-sourced street imagery. Transitions smoothly as you "walk" through the digital space.</p>
    
    <div v-if="appStore.poiContext" class="mock-ui">
      Stream: Pexels API ("{{ appStore.poiContext.landmark_name || appStore.activeSearchTerm }}")<br>
      Status: Connecting...
    </div>
    <div v-else class="mock-ui">
      Awaiting POI Context...
    </div>
  </div>
</template>

<script setup>
import { useAppStore } from '../../stores/app'
const appStore = useAppStore()
</script>

<style scoped>
/* Scoped styles will inherit core API Card rules from global CSS, or can be defined here */
.cinematic-bg {
  /* specific overrides if needed */
}
</style>
