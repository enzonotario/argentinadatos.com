<template>
  <section class="footer-section">
    <div class="banner-wrapper">
      <Ads />
    </div>

    <div class="sponsors-wrapper">
      <h2 class="section-title !border-t-0">
        <UIcon mode="svg" name="i-mdi-heart" class="text-rose-500" />
        Sponsors
      </h2>
      <SponsorsAvatars :size="52" />
    </div>

    <section class="flex justify-center">
      <a
        href="https://malvinas.argentinadatos.com/"
        target="_blank"
        rel="noreferrer"
        class="block"
      >
        <img
          src="https://malvinas.argentinadatos.com/strip.png"
          width="800"
          height="130"
          alt="Islas Malvinas Argentinas — Franja"
        />
      </a>
    </section>
  </section>
</template>

<style scoped>
.footer-section {
  display: flex;
  flex-direction: column;
  gap: 3rem;
}

.dark .footer-section {
  border-top-color: rgba(55, 65, 81, 0.6);
}

.section-title {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  font-size: 1.5rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  margin: 0 0 1.5rem;
  color: #111827;
}

.dark .section-title {
  color: #f9fafb;
}

.sponsors-wrapper {
  text-align: center;
}

.sponsors-wrapper :deep(.flex) {
  justify-content: center;
}

.banner-wrapper {
  max-width: 1200px;
  margin: 0 auto;
}
</style>
