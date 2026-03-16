<template>
  <div class="api-card logistics-map">
    <div class="card-header">
      <span class="card-category">Routing & Distance</span>
      <span class="card-source">Google Places (derived)</span>
    </div>
    <h2 class="card-title">&lt;LogisticsMap /&gt;</h2>
    <p class="card-desc">
      Fast, legible summary of how far your saved stops are from the trip’s anchor point. Uses straight-line distance as a planning heuristic.
    </p>

    <div class="mock-ui derived-metrics">
      <p class="metric" v-if="!appStore.itinerary.length">
        Add places to your route to see distance and rough cluster information.
      </p>
      <template v-else>
        <p class="metric">
          Anchor: <strong>{{ appStore.activeSearchTerm }}</strong>
        </p>
        <p class="metric">
          Stops: <strong>{{ appStore.itinerary.length }}</strong>
        </p>
        <p class="metric">
          Furthest stop from anchor: <strong>{{ maxDistanceKm.toFixed(1) }} km</strong>
        </p>
        <p class="metric" v-if="appStore.itinerary.length > 1">
          Approx. total hop distance: <strong>{{ hopDistanceKm.toFixed(1) }} km</strong>
        </p>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useAppStore } from '../../stores/app'

const appStore = useAppStore()

function toRad(v) {
  return (v * Math.PI) / 180
}

// Simple haversine in kilometers
function distanceKm(a, b) {
  if (!a || !b || !a.lat || !a.lng || !b.lat || !b.lng) return 0
  const R = 6371
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const lat1 = toRad(a.lat)
  const lat2 = toRad(b.lat)

  const sinLat = Math.sin(dLat / 2)
  const sinLng = Math.sin(dLng / 2)
  const h =
    sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
}

const anchor = computed(() => appStore.mapTarget)

const maxDistanceKm = computed(() => {
  if (!appStore.itinerary.length) return 0
  return appStore.itinerary.reduce((max, p) => {
    const d = distanceKm(anchor.value, p)
    return d > max ? d : max
  }, 0)
})

const hopDistanceKm = computed(() => {
  const items = appStore.itinerary
  if (items.length < 2) return 0
  let total = 0
  for (let i = 1; i < items.length; i++) {
    total += distanceKm(items[i - 1], items[i])
  }
  return total
})
</script>
