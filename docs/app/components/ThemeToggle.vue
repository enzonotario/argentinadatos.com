<script setup lang="ts">
const { isDark, toggle } = useColorTheme()
const label = computed(() =>
  isDark.value ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro',
)
</script>

<template>
  <button
    class="VPSwitch VPSwitchAppearance"
    type="button"
    role="switch"
    :title="label"
    :aria-label="label"
    :aria-checked="isDark"
    @click="toggle"
  >
    <span class="check">
      <span class="icon">
        <span class="vpi-sun sun" />
        <span class="vpi-moon moon" />
      </span>
    </span>
  </button>
</template>

<style scoped>
.VPSwitch {
  position: relative;
  border-radius: 11px;
  display: block;
  width: 40px;
  height: 22px;
  flex-shrink: 0;
  border: 1px solid var(--vp-input-border-color);
  background-color: var(--vp-input-switch-bg-color);
  transition: border-color 0.25s !important;
}

.VPSwitch:hover {
  border-color: var(--vp-c-brand-1);
}

.check {
  position: absolute;
  top: 1px;
  /*rtl:ignore*/
  left: 1px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background-color: var(--vp-c-neutral-inverse);
  box-shadow: var(--vp-shadow-1);
  transition: transform 0.25s !important;
}

.icon {
  position: relative;
  display: block;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  overflow: hidden;
}

.icon :deep([class^='vpi-']) {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 12px;
  height: 12px;
  color: var(--vp-c-text-2);
}

.dark .icon :deep([class^='vpi-']) {
  color: var(--vp-c-text-1);
  transition: opacity 0.25s !important;
}

.sun {
  opacity: 1;
}

.moon {
  opacity: 0;
}

.dark .sun {
  opacity: 0;
}

.dark .moon {
  opacity: 1;
}

.dark .VPSwitchAppearance :deep(.check) {
  /*rtl:ignore*/
  transform: translateX(18px);
}
</style>
