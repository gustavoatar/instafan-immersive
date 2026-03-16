<template>
  <div class="api-card place-listings">
    <div class="card-header">
      <span class="card-category">Nearby Places</span>
      <span class="card-source">Google Places · searchNearby</span>
    </div>
    <h2 class="card-title">&lt;PlaceListings /&gt;</h2>
    <p class="card-desc">
      Fan-favorite stops around your anchor point. Click to focus them on the map or add them to your itinerary.
    </p>

    <div class="tabs">
      <button
        type="button"
        class="tab"
        :class="{ active: appStore.activeCategory === 'hiking' }"
        @click="appStore.setActiveCategory('hiking')"
      >
        Hiking & nature
      </button>
      <button
        type="button"
        class="tab"
        :class="{ active: appStore.activeCategory === 'sightseeing' }"
        @click="appStore.setActiveCategory('sightseeing')"
      >
        Sights & culture
      </button>
    </div>

    <div class="list" v-if="!appStore.places.length">
      <p class="empty">Loading places around {{ appStore.activeSearchTerm }}…</p>
    </div>
    <div class="list" v-else>
      <button
        v-for="place in visiblePlaces"
        :key="place.id"
        type="button"
        class="place-row"
        :class="{ active: appStore.activePlaceId === place.id }"
        @click="appStore.focusPlace(place)"
      >
        <div class="place-main">
          <p class="place-name">{{ place.name }}</p>
          <p class="place-addr">{{ place.address }}</p>
        </div>
        <button
          type="button"
          class="add-btn"
          @click.stop="appStore.addToItinerary(place)"
        >
          Add
        </button>
      </button>

      <button
        v-if="appStore.places.length > visiblePlaces.length && appStore.visibleCount < 16"
        type="button"
        class="load-more"
        @click="appStore.loadMorePlaces"
      >
        Load more spots ↓
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useAppStore } from '../../stores/app'

const appStore = useAppStore()

const visiblePlaces = computed(() => {
  return appStore.places.slice(0, appStore.visibleCount)
})
</script>

<style scoped>
.tabs {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}

.tab {
  flex: 1;
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.7);
  background: transparent;
  color: #e5e7eb;
  padding: 6px 10px;
  font-size: 0.85rem;
  cursor: pointer;
}

.tab.active {
  background: #e5e7eb;
  color: #020617;
}

.list {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.empty {
  font-size: 0.9rem;
  color: #9ca3af;
}

.place-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid rgba(148, 163, 184, 0.4);
  background: rgba(15, 23, 42, 0.7);
  cursor: pointer;
}

.place-row.active {
  border-color: #fbbf24;
}

.place-main {
  text-align: left;
}

.place-name {
  font-size: 0.95rem;
  font-weight: 600;
}

.place-addr {
  font-size: 0.8rem;
  color: #9ca3af;
}

.add-btn {
  border-radius: 999px;
  border: 1px solid rgba(148, 163, 184, 0.9);
  background: transparent;
  color: #e5e7eb;
  font-size: 0.8rem;
  padding: 4px 10px;
  cursor: pointer;
}

.load-more {
  margin-top: 6px;
  width: 100%;
  border-radius: 10px;
  border: 1px dashed rgba(148, 163, 184, 0.8);
  background: transparent;
  color: #9ca3af;
  padding: 6px 10px;
  font-size: 0.85rem;
  cursor: pointer;
}
</style>
