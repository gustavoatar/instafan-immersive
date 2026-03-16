<template>
  <div id="instafan-app" :class="[themeClass]">
    <!-- Ambient Background -->
    <video 
      class="hero-bg" 
      autoplay muted loop playsinline
      src="/11892851-hd_1280_720_24fps.mp4"
      poster="/faces-plces.png"
    ></video>
    <div class="overlay"></div>
    
    <!-- Top Navigation / Toggle Controller -->
    <header class="top-nav">
      <div class="brand">
        <img src="./assets/insta-fan-logo-white.svg" alt="Instafan" class="brand-logo" />
      </div>
      
      <div class="mode-switch">
        <button 
          @click="appStore.mode = 'immersive'" 
          :class="['mode-btn', { active: appStore.mode === 'immersive' }]"
        >
          Immersive
        </button>
        <button 
          @click="appStore.mode = 'planner'" 
          :class="['mode-btn', { active: appStore.mode === 'planner' }]"
        >
          Planner
        </button>
      </div>
    </header>

    <!-- Context Switcher Area -->
    <transition name="view" mode="out-in">
      <ImmersiveView v-if="appStore.mode === 'immersive'" />
      <PlannerView v-else />
    </transition>
    
  </div>
</template>

<script setup>
import { computed, watch } from 'vue'
import { useAppStore } from './stores/app'
import ImmersiveView from './components/immersive/ImmersiveView.vue'
import PlannerView from './components/planner/PlannerView.vue'

const appStore = useAppStore()

const themeClass = computed(() => {
  return appStore.mode === 'planner' ? 'planner-theme' : 'immersive-theme'
})

// Ensures the body receives the theme class dynamically to trigger background styling
watch(themeClass, (newClass, oldClass) => {
  if (oldClass) document.body.classList.remove(oldClass)
  document.body.classList.add(newClass)
}, { immediate: true })
</script>

<style scoped>
#instafan-app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.top-nav {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 24px 40px;
  position: sticky;
  top: 0;
  z-index: 100;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
}
.brand-logo {
  height: 36px;
  width: auto;
  display: block;
}

.mode-switch {
  display: flex;
  background: rgba(0,0,0,0.4);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 40px;
  padding: 4px;
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.mode-btn {
  background: transparent;
  border: none;
  color: #94a3b8;
  padding: 10px 24px;
  border-radius: 30px;
  font-family: 'Outfit', sans-serif;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.25, 1, 0.5, 1);
}

.mode-btn.active {
  background: #f8fafc;
  color: #09090b;
  box-shadow: 0 4px 12px rgba(255,255,255,0.1);
}

.view-enter-active, .view-leave-active {
  transition: opacity 0.5s cubic-bezier(0.25, 1, 0.5, 1), transform 0.5s cubic-bezier(0.25, 1, 0.5, 1);
}
.view-enter-from { opacity: 0; transform: translateY(20px); }
.view-leave-to { opacity: 0; transform: translateY(-20px); }
</style>
