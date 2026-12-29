<script setup lang="ts">
interface HomeCardAction {
  href: string
  icon: string
  label?: string
  ariaLabel?: string
}

defineProps<{
  title: string
  icon: string
  size: 'lg' | 'md'
  visible: boolean
  badge?: string
  decoration?: boolean
  primary: HomeCardAction
  secondary: HomeCardAction
}>()
</script>

<template>
  <div
    class="bento-card"
    :class="[`bento-card-${size}`, { 'is-visible': visible }]"
  >
    <div class="card-icon">
      <UIcon mode="svg" :name="icon" />
    </div>
    <div class="card-content">
      <h2 class="!border-t-0 !pt-0" :class="{ 'card-title': badge }">
        {{ title }}
        <span v-if="badge" class="new-badge">{{ badge }}</span>
      </h2>
      <p><slot /></p>
    </div>
    <div class="card-actions">
      <template
        v-for="(action, variant) in { primary, ghost: secondary }"
        :key="variant"
      >
        <NuxtLink
          v-if="action.href.startsWith('/')"
          class="btn"
          :class="`btn-${variant}`"
          :to="action.href"
          :prefetch="false"
        >
          <UIcon mode="svg" :name="action.icon" />
          {{ action.label }}
        </NuxtLink>
        <a
          v-else
          class="btn"
          :class="`btn-${variant}`"
          :href="action.href"
          target="_blank"
          rel="noreferrer"
          :aria-label="action.ariaLabel"
        >
          <UIcon mode="svg" :name="action.icon" />
          {{ action.label }}
        </a>
      </template>
    </div>
    <div v-if="decoration" class="card-decoration" />
  </div>
</template>

<style scoped>
.bento-card {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: 1.75rem;
  background: rgba(250, 250, 250, 0.6);
  border: 1px solid rgba(228, 228, 231, 0.8);
  border-radius: 1.25rem;
  overflow: hidden;
  transition: all 0.4s cubic-bezier(0.16, 1, 0.3, 1);
  opacity: 0;
  transform: translateY(30px);
}

.bento-card.is-visible {
  opacity: 1;
  transform: translateY(0);
}

.dark .bento-card {
  background: rgba(39, 39, 42, 0.6);
  border-color: rgba(82, 82, 91, 0.5);
}

.bento-card:hover {
  transform: translateY(-4px);
  box-shadow:
    0 20px 40px -12px rgba(0, 0, 0, 0.12),
    0 0 0 1px rgba(0, 0, 0, 0.06);
  border-color: rgba(0, 0, 0, 0.15);
}

.dark .bento-card:hover {
  box-shadow:
    0 20px 40px -12px rgba(0, 0, 0, 0.5),
    0 0 0 1px rgba(113, 113, 122, 0.2);
  border-color: rgba(113, 113, 122, 0.4);
}

/* Card Sizes */
.bento-card-lg {
  grid-column: span 2;
}

.bento-card-md {
  grid-column: span 2;
}

.bento-card-sm {
  grid-column: span 1;
}

@media (max-width: 600px) {
  .bento-card-lg,
  .bento-card-md,
  .bento-card-sm {
    grid-column: span 1;
  }
}

.card-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  margin-bottom: 1rem;
  border-radius: 12px;
  font-size: 1.5rem;
}

.card-icon {
  background: linear-gradient(135deg, rgba(0, 0, 0, 0.08), rgba(0, 0, 0, 0.03));
  color: #18181b;
}

.dark .card-icon {
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.12),
    rgba(255, 255, 255, 0.05)
  );
  color: #fafafa;
}

.card-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.new-badge {
  padding: 0.125rem 0.5rem;
  font-size: 0.6875rem;
  font-weight: 600;
  line-height: 1.25rem;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #047857;
  background: rgba(16, 185, 129, 0.12);
  border: 1px solid rgba(16, 185, 129, 0.35);
  border-radius: 9999px;
}

.dark .new-badge {
  color: #6ee7b7;
  background: rgba(16, 185, 129, 0.15);
  border-color: rgba(16, 185, 129, 0.4);
}

.card-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.card-content h2 {
  font-size: 1.375rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  margin: 0;
  color: #111827;
}

.dark .card-content h2 {
  color: #f9fafb;
}

.card-content p {
  font-size: 0.9375rem;
  color: #6b7280;
  margin: 0;
  line-height: 1.5;
}

.dark .card-content p {
  color: #9ca3af;
}

.card-content :deep(a) {
  color: #18181b;
  text-decoration: none;
  font-weight: 600;
}

.dark .card-content :deep(a) {
  color: #fafafa;
}

.card-content :deep(a:hover) {
  text-decoration: underline;
}

.card-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin-top: 1.25rem;
}

.card-decoration {
  position: absolute;
  top: 0;
  right: 0;
  width: 150px;
  height: 150px;
  background: radial-gradient(
    circle at top right,
    rgba(0, 0, 0, 0.03),
    transparent 70%
  );
  pointer-events: none;
}

.dark .card-decoration {
  background: radial-gradient(
    circle at top right,
    rgba(255, 255, 255, 0.04),
    transparent 70%
  );
}

/* Buttons */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.625rem 1.25rem;
  font-size: 0.875rem;
  font-weight: 600;
  border-radius: 9999px;
  text-decoration: none !important;
  transition: all 0.2s ease;
  cursor: pointer;
}

.btn-primary {
  background: #18181b;
  color: white !important;
  box-shadow: 0 4px 14px -4px rgba(0, 0, 0, 0.25);
}

.dark .btn-primary {
  background: #fafafa;
  color: #18181b !important;
  box-shadow: 0 4px 14px -4px rgba(255, 255, 255, 0.15);
}

.btn-primary:hover {
  box-shadow: 0 6px 20px -4px rgba(0, 0, 0, 0.35);
  transform: translateY(-1px);
}

.dark .btn-primary:hover {
  box-shadow: 0 6px 20px -4px rgba(255, 255, 255, 0.25);
}

.btn-ghost {
  background: rgba(107, 114, 128, 0.1);
  color: #4b5563 !important;
}

.dark .btn-ghost {
  background: rgba(156, 163, 175, 0.1);
  color: #d1d5db !important;
}

.btn-ghost:hover {
  background: rgba(107, 114, 128, 0.2);
}

.dark .btn-ghost:hover {
  background: rgba(156, 163, 175, 0.2);
}
</style>
