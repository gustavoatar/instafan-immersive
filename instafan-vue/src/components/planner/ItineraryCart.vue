<template>
  <div class="api-card itinerary-cart">
    <div class="card-header">
      <span class="card-category">Trip State</span>
      <span class="card-source">Pinia (Vue Store)</span>
    </div>
    <h2 class="card-title">&lt;ItineraryCart /&gt;</h2>
    <p class="card-desc">
      Ordered list of stops for this destination. Built from the nearby places above; shared with Learn / AI for smarter suggestions.
    </p>

    <div class="mock-ui">
      <p>Total stops: {{ appStore.itinerary.length }}</p>
      <p v-if="!appStore.itinerary.length" class="empty">
        Click “Add” on nearby places to start building your route.
      </p>
      <ol v-else class="itinerary-list">
        <li v-for="(place, index) in appStore.itinerary" :key="place.id">
          <span class="index">{{ index + 1 }}</span>
          <div class="meta">
            <span class="name">{{ place.name }}</span>
            <span class="addr">{{ place.address }}</span>
          </div>
        </li>
      </ol>
    </div>
  </div>
</template>

<script setup>
import { useAppStore } from '../../stores/app'
const appStore = useAppStore()
</script>

<style scoped>
.empty {
  font-size: 0.9rem;
  color: #9ca3af;
}

.itinerary-list {
  margin: 8px 0 0;
  padding-left: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.itinerary-list li {
  display: flex;
  gap: 8px;
  align-items: flex-start;
}

.index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 999px;
  background: rgba(56, 189, 248, 0.15);
  color: #e5e7eb;
  font-size: 0.8rem;
}

.meta {
  text-align: left;
}

.name {
  display: block;
  font-size: 0.95rem;
  font-weight: 600;
}

.addr {
  display: block;
  font-size: 0.8rem;
  color: #9ca3af;
}
</style>
