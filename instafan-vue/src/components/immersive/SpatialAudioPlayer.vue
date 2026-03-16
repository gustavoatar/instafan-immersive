<template>
  <div class="api-card spatial-audio">
    <div class="card-header">
      <span class="card-category">Vibe & Soundscape</span>
      <span class="card-source">ElevenLabs + SFX</span>
    </div>
    <h2 class="card-title">&lt;SpatialAudioPlayer /&gt;</h2>
    <p class="card-desc">Generates ambient spatial audio based on the locale's tags. Hear the distant salsa music, vintage car engines, and ocean breeze mixing dynamically.</p>
    
    <div v-if="appStore.poiContext" class="mock-ui">
      ▶ Playing: {{ appStore.activeSearchTerm.replace(/\s+/g, '_') }}_Vibe.mp3<br>
      Layers: Music (60%), City Sounds (40%)
    </div>
    <div v-else class="mock-ui">
       Awaiting Synthesize...
    </div>
  </div>
</template>

<script setup>
import { useAppStore } from '../../stores/app'
const appStore = useAppStore()
</script>
