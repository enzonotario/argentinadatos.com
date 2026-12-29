<script setup lang="ts">
defineProps<{ visible: boolean }>()

interface OrbitSource {
  name: string
  logo: string
  url: string
  transparent: boolean
}

// Fuentes de datos de la API (ordenadas según importancia)
// Logos en datos/static/logos, servidos por api.argentinadatos.com
// transparent: true = solo logo sin fondo, false/undefined = con fondo blanco
const STATIC_LOGO = (name: string) =>
  `https://api.argentinadatos.com/static/logos/${name}`

const dataSources: Record<'inner' | 'outer', OrbitSource[]> = {
  inner: [
    {
      name: 'BCRA',
      logo: STATIC_LOGO('bcra.png'),
      url: 'https://www.bcra.gob.ar/',
      transparent: true,
    },
    {
      name: 'INDEC',
      logo: STATIC_LOGO('indec.png'),
      url: 'https://www.indec.gob.ar/',
      transparent: false,
    },
    {
      name: 'CNV',
      logo: STATIC_LOGO('cnv.png'),
      url: 'https://www.cnv.gov.ar/',
      transparent: true,
    },
  ],
  outer: [
    {
      name: 'Diputados',
      logo: STATIC_LOGO('diputados.png'),
      url: 'https://www.hcdn.gob.ar/',
      transparent: false,
    },
    {
      name: 'Senado',
      logo: STATIC_LOGO('senado.png'),
      url: 'https://www.senado.gob.ar/',
      transparent: false,
    },
    {
      name: 'UTDT',
      logo: STATIC_LOGO('utdt.png'),
      url: 'https://www.utdt.edu/icg',
      transparent: true,
    },
    {
      name: 'Ministerio de Economía',
      logo: STATIC_LOGO('economia.png'),
      url: 'https://www.argentina.gob.ar/economia',
      transparent: true,
    },
    {
      name: 'JP Morgan',
      logo: STATIC_LOGO('jpmorgan.svg'),
      url: 'https://www.jpmorgan.com/',
      transparent: false,
    },
    {
      name: 'Ámbito',
      logo: STATIC_LOGO('ambito.png'),
      url: 'https://www.ambito.com/',
      transparent: true,
    },
    {
      name: 'La Nación',
      logo: STATIC_LOGO('lanacion.png'),
      url: 'https://www.lanacion.com.ar/',
      transparent: true,
    },
  ],
}

const rings = [
  {
    key: 'inner',
    sources: dataSources.inner,
    radius: 120,
    duration: 35,
    direction: 'normal' as const,
    small: false,
  },
  {
    key: 'outer',
    sources: dataSources.outer,
    radius: 190,
    duration: 50,
    direction: 'reverse' as const,
    small: true,
  },
]
</script>

<template>
  <div class="orbit-system" :class="{ 'is-visible': visible }">
    <template v-for="ring in rings" :key="ring.key">
      <Orbit
        v-for="(source, index) in ring.sources"
        :key="`${ring.key}-${index}`"
        :radius="ring.radius"
        :duration="ring.duration"
        :delay="index * -(ring.duration / ring.sources.length)"
        :direction="ring.direction"
        :path="index === 0"
      >
        <a
          :href="source.url"
          target="_blank"
          rel="noreferrer"
          class="orbit-logo"
          :class="{
            'orbit-logo-sm': ring.small,
            'orbit-logo-transparent': source.transparent,
          }"
          :title="source.name"
        >
          <img :src="source.logo" :alt="source.name" class="orbit-logo-img" />
        </a>
      </Orbit>
    </template>

    <div class="center-logo">
      <img src="/assets/logo.png" alt="ArgentinaDatos" class="argentina-logo" />
      <div class="center-glow" />
    </div>
  </div>
</template>

<style scoped>
.orbit-system {
  position: relative;
  width: 450px;
  height: 450px;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transform: scale(0.9);
  transition: all 1s cubic-bezier(0.16, 1, 0.3, 1);
}

.orbit-system.is-visible {
  opacity: 1;
  transform: scale(1);
}

@media (max-width: 768px) {
  .orbit-system {
    width: 320px;
    height: 320px;
    transform: scale(0.75);
  }

  .orbit-system.is-visible {
    transform: scale(0.75);
  }
}

@media (max-width: 480px) {
  .orbit-system {
    width: 280px;
    height: 280px;
    transform: scale(0.6);
  }

  .orbit-system.is-visible {
    transform: scale(0.6);
  }
}

/* Center Logo */
.center-logo {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}

.argentina-logo {
  width: 80px;
  height: 80px;
  object-fit: contain;
  position: relative;
  z-index: 2;
  filter: drop-shadow(0 8px 24px rgba(99, 102, 241, 0.35));
  pointer-events: auto;
}

.dark .argentina-logo {
  filter: drop-shadow(0 8px 24px rgba(139, 92, 246, 0.4));
}

.center-glow {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 120px;
  height: 120px;
  background: radial-gradient(
    circle,
    rgba(99, 102, 241, 0.4) 0%,
    rgba(139, 92, 246, 0.2) 40%,
    transparent 70%
  );
  animation: center-pulse 3s ease-in-out infinite;
  z-index: 1;
  pointer-events: none;
}

.dark .center-glow {
  background: radial-gradient(
    circle,
    rgba(139, 92, 246, 0.5) 0%,
    rgba(99, 102, 241, 0.25) 40%,
    transparent 70%
  );
}

@keyframes center-pulse {
  0%,
  100% {
    transform: translate(-50%, -50%) scale(1);
    opacity: 0.8;
  }
  50% {
    transform: translate(-50%, -50%) scale(1.2);
    opacity: 1;
  }
}

/* Orbit Logos */
.orbit-logo {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  padding: 4px;
  background: rgba(255, 255, 255, 0.98);
  border: 1px solid rgba(229, 231, 235, 0.8);
  border-radius: 12px;
  text-decoration: none !important;
  transition: all 0.3s ease;
  box-shadow:
    0 4px 12px -2px rgba(0, 0, 0, 0.1),
    0 0 0 1px rgba(255, 255, 255, 0.5);
}

.dark .orbit-logo {
  background: rgba(255, 255, 255, 0.95);
  border-color: rgba(229, 231, 235, 0.6);
  box-shadow:
    0 4px 12px -2px rgba(0, 0, 0, 0.3),
    0 0 0 1px rgba(255, 255, 255, 0.1);
}

.orbit-logo:hover {
  transform: scale(1.2) !important;
  border-color: rgba(99, 102, 241, 0.5);
  box-shadow:
    0 8px 24px -4px rgba(0, 0, 0, 0.2),
    0 0 0 2px rgba(99, 102, 241, 0.3);
  z-index: 100;
}

.orbit-logo-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  border-radius: 4px;
}

.orbit-logo-sm {
  width: 44px;
  height: 44px;
  padding: 6px;
  border-radius: 10px;
}

/* Transparent mode - solo logo sin fondo */
.orbit-logo-transparent {
  background: transparent;
  border: none;
  box-shadow: none;
  padding: 0;
}

.dark .orbit-logo-transparent {
  background: transparent;
  border: none;
  box-shadow: none;
}

.orbit-logo-transparent:hover {
  background: transparent;
  border: none;
  box-shadow: none;
  transform: scale(1.25) !important;
}

.orbit-logo-transparent .orbit-logo-img {
  filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.15));
}

.dark .orbit-logo-transparent .orbit-logo-img {
  filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.4));
}
</style>
