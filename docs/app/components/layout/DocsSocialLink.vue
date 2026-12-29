<script setup lang="ts">
import { GITHUB_URL } from '#shared/site'
</script>

<template>
  <div class="VPSocialLinks">
    <a
      class="VPSocialLink no-icon"
      :href="GITHUB_URL"
      aria-label="GitHub"
      target="_blank"
      rel="noopener"
    >
      <span class="vpi-social-github" />
    </a>
  </div>
</template>

<style scoped>
.VPSocialLinks {
  display: flex;
  justify-content: center;
}

.VPSocialLink {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 36px;
  height: 36px;
  color: var(--vp-c-text-2);
  transition: color 0.5s;
}

.VPSocialLink:hover {
  color: var(--vp-c-text-1);
  transition: color 0.25s;
}

.VPSocialLink > :deep(svg),
.VPSocialLink > :deep([class^='vpi-social-']) {
  width: 20px;
  height: 20px;
  fill: currentColor;
}
</style>
