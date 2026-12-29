<script setup lang="ts">
defineProps<{ visible: boolean }>()
</script>

<template>
  <section class="hero-section">
    <div class="hero-glow" />

    <div class="hero-content" :class="{ 'is-visible': visible }">
      <h1 class="hero-title">
        <span>ArgentinaDatos</span>
      </h1>

      <p class="hero-subtitle">API y Visualizaciones de Datos de Argentina</p>

      <HomeOrbitSystem :visible="visible" />
    </div>
  </section>
</template>

<style scoped>
.hero-section {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 1rem 0;
  overflow: hidden;
}

.hero-glow {
  position: absolute;
  top: 30%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 700px;
  height: 700px;
  background: radial-gradient(
    circle,
    rgba(99, 102, 241, 0.1) 0%,
    rgba(139, 92, 246, 0.06) 30%,
    transparent 70%
  );
  pointer-events: none;
  z-index: 0;
}

.dark .hero-glow {
  background: radial-gradient(
    circle,
    rgba(99, 102, 241, 0.15) 0%,
    rgba(139, 92, 246, 0.1) 30%,
    transparent 70%
  );
}

.hero-content {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
  opacity: 0;
  transform: translateY(20px);
  transition: all 0.8s cubic-bezier(0.16, 1, 0.3, 1);
  transition-delay: 0.3s;
}

.hero-content.is-visible {
  opacity: 1;
  transform: translateY(0);
}

.hero-title {
  font-size: 3rem;
  font-weight: 800;
  letter-spacing: -0.04em;
  line-height: 1;
  margin: 0;
}

@media (max-width: 640px) {
  .hero-title {
    font-size: 2.25rem;
  }
}

.hero-subtitle {
  font-size: 1.125rem;
  color: #6b7280;
  text-align: center;
  margin: 0;
  max-width: 400px;
}

.dark .hero-subtitle {
  color: #9ca3af;
}
</style>
