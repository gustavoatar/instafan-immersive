<template>
  <div class="api-card cultural-overlay">
    <div class="card-header">
      <span class="card-category">History & Culture</span>
      <span class="card-source">Wikipedia + LM Studio</span>
    </div>
    <h2 class="card-title">&lt;CulturalOverlay /&gt;</h2>
    <p class="card-desc">LM Studio takes Wikipedia data and structures it into digestible, poetic "Taste", "History", and "Rhythm" cards. Ask it "What is the food like here?"</p>
    
    <div v-if="appStore.poiContext" class="mock-ui">
      Insta AI Context Loaded: {{ appStore.poiContext.city_region || 'Unknown' }}<br>
      "Expect robust flavors and local history..."
    </div>
    <div v-else class="mock-ui">
       Connecting to Local LLM...
    </div>
  </div>
</template>

<script setup>
import { useAppStore } from '../../stores/app'
const appStore = useAppStore()
</script>
