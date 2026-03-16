<template>
  <div class="api-card flyover-map">
    <div class="card-header">
      <span class="card-category">Geography</span>
      <span class="card-source">Google 3D Tiles · Cesium</span>
    </div>
    <h2 class="card-title">&lt;FlyoverMap /&gt;</h2>
    <p class="card-desc">
      Cinematic 3D flyover anchored to the current destination. Uses Google Photorealistic Tiles to orbit, approach, and then drift above the place you just searched.
    </p>

    <div class="controls-row">
      <button
        class="control-btn"
        type="button"
        :disabled="!canFly"
        @click="toggleFlight"
      >
        {{ isFlying ? 'Stop flight' : hasFlown ? 'Replay flight' : 'Play flight' }}
      </button>
      <p class="status" v-if="!canFly">
        Enter a destination above to unlock the flyover.
      </p>
      <p class="status" v-else>
        {{ subtitle }}
      </p>
    </div>

    <div ref="containerRef" class="cesium-shell">
      <div v-if="!cesiumReady" class="cesium-placeholder">
        <p v-if="!hasCesium">Cesium is loading… if the globe does not appear, check that the Cesium script is available.</p>
        <p v-else>Preparing 3D tiles…</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useAppStore } from '../../stores/app'

const appStore = useAppStore()

const containerRef = ref(null)
const hasCesium = ref(typeof window !== 'undefined' && typeof window.Cesium !== 'undefined')
const cesiumReady = ref(false)

const isFlying = ref(false)
const hasFlown = ref(false)
let flightCanceled = false
let viewer = null

const canFly = computed(() => !!appStore.mapTarget.lat && !!appStore.mapTarget.lng)

const subtitle = computed(() => {
  if (!canFly.value) return 'Waiting for a destination.'
  if (isFlying.value) return 'Gliding above ' + (appStore.activeSearchTerm || 'this place') + ' …'
  if (hasFlown.value) return 'Replay the cinematic approach anytime.'
  return 'Preview the destination in a slow, cinematic arc.'
})

function ensureCesium() {
  if (!hasCesium.value && typeof window !== 'undefined' && window.Cesium) {
    hasCesium.value = true
  }
  return hasCesium.value
}

async function initCesium() {
  if (!ensureCesium()) return
  if (viewer || !containerRef.value) return

  const Cesium = window.Cesium

  try {
    viewer = new Cesium.Viewer(containerRef.value, {
      imageryProvider: false,
      baseLayerPicker: false,
      requestRenderMode: false,
      timeline: false,
      animation: false,
      fullscreenButton: false,
      geocoder: false,
      homeButton: false,
      infoBox: false,
      sceneModePicker: false,
      selectionIndicator: false,
      navigationHelpButton: false,
    })

    viewer.scene.globe.show = false

    const apiKey = import.meta.env.VITE_GOOGLE_MAPS_KEY
    if (apiKey) {
      const tileset = await Cesium.createGooglePhotorealistic3DTileset(apiKey)
      viewer.scene.primitives.add(tileset)
    }

    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(appStore.mapTarget.lng, appStore.mapTarget.lat, 500000),
      orientation: { heading: 0, pitch: Cesium.Math.toRadians(-90), roll: 0 },
    })

    cesiumReady.value = true
  } catch (err) {
    console.error('[FlyoverMap] Cesium init failed', err)
  }
}

function flyToAsync(options) {
  const Cesium = window.Cesium
  return new Promise((resolve) => {
    if (!viewer || flightCanceled) return resolve()
    viewer.camera.flyTo({
      ...options,
      complete: resolve,
      cancel: resolve,
    })
  })
}

async function runFlight() {
  if (!viewer || !ensureCesium() || !canFly.value) return
  const Cesium = window.Cesium

  flightCanceled = false
  isFlying.value = true
  hasFlown.value = true

  const { lat, lng } = appStore.mapTarget

  const deltaOneMile = 0.015
  const delta20mphOver40s = 0.0032

  viewer.camera.setView({
    destination: Cesium.Cartesian3.fromDegrees(lng, lat - deltaOneMile * 20, 35000),
    orientation: { heading: 0, pitch: Cesium.Math.toRadians(-10), roll: 0 },
  })

  await flyToAsync({
    destination: Cesium.Cartesian3.fromDegrees(lng, lat - deltaOneMile * 5, 15000),
    orientation: { heading: 0, pitch: Cesium.Math.toRadians(-15), roll: 0 },
    duration: 45.0,
  })
  if (flightCanceled) return

  await flyToAsync({
    destination: Cesium.Cartesian3.fromDegrees(lng, lat, 8000),
    orientation: { heading: 0, pitch: Cesium.Math.toRadians(-85), roll: 0 },
    duration: 20.0,
  })
  if (flightCanceled) return

  await flyToAsync({
    destination: Cesium.Cartesian3.fromDegrees(lng, lat + delta20mphOver40s, 8000),
    orientation: { heading: 0, pitch: Cesium.Math.toRadians(-85), roll: 0 },
    duration: 40.0,
  })
  if (flightCanceled) return

  await flyToAsync({
    destination: Cesium.Cartesian3.fromDegrees(lng, lat + deltaOneMile * 3, 12000),
    orientation: { heading: Cesium.Math.toRadians(180), pitch: Cesium.Math.toRadians(-15), roll: 0 },
    duration: 15.0,
  })

  if (!flightCanceled) {
    isFlying.value = false
  }
}

function toggleFlight() {
  if (!viewer || !canFly.value) return
  const Cesium = window.Cesium

  if (isFlying.value) {
    flightCanceled = true
    isFlying.value = false
    if (viewer && viewer.camera && typeof viewer.camera.cancelFlight === 'function') {
      viewer.camera.cancelFlight()
    }
  } else {
    runFlight()
  }
}

onMounted(() => {
  initCesium()
})

onUnmounted(() => {
  if (viewer && viewer.destroy) {
    viewer.destroy()
  }
  viewer = null
})

watch(
  () => appStore.mapTarget,
  (next) => {
    if (!viewer || !ensureCesium() || !next || !next.lat || !next.lng) return
    const Cesium = window.Cesium
    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(next.lng, next.lat, 500000),
      orientation: { heading: 0, pitch: Cesium.Math.toRadians(-90), roll: 0 },
      duration: 2.5,
    })
  },
  { deep: true },
)
</script>

<style scoped>
.cesium-shell {
  margin-top: 16px;
  border-radius: 16px;
  overflow: hidden;
  background: radial-gradient(circle at top, #0f172a, #020617);
  border: 1px solid rgba(148, 163, 184, 0.5);
  min-height: 220px;
}

.cesium-placeholder {
  min-height: 220px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  color: #9ca3af;
  font-size: 0.9rem;
  text-align: center;
}

.controls-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
}

.control-btn {
  border-radius: 999px;
  border: none;
  padding: 8px 16px;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  background: #38bdf8;
  color: #0f172a;
}

.control-btn:disabled {
  opacity: 0.5;
  cursor: default;
}

.status {
  font-size: 0.85rem;
  color: #9ca3af;
}
</style>
