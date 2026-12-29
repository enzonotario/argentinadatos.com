<template>
  <DocsHeading
    as="h2"
    id="argentinadatos-—-api-publica-de-datos-de-argentina"
    title="ArgentinaDatos — API pública de datos de Argentina"
  />

  <p>
    ArgentinaDatos expone <strong>datos abiertos de Argentina en JSON</strong>
    para desarrolladores, dashboards y agentes de IA. No hace falta API key: un
    <code>GET</code> a <code>https://api.argentinadatos.com/v1/...</code>
    alcanza.
  </p>

  <DocsHeading as="h3" id="que-podes-consultar" title="Qué podés consultar" />

  <ul>
    <li><strong>Cotizaciones</strong> de dólar y monedas.</li>
    <li>
      <strong>Finanzas</strong>: plazos fijos, FCI, cauciones ARS/USD y créditos
      hipotecarios UVA.
    </li>
    <li><strong>Congreso</strong>: diputados, senadores y actas.</li>
    <li>
      Otras series documentadas en el OpenAPI (clima, energía, feriados, etc.).
    </li>
  </ul>

  <DocsHeading as="h3" id="para-agentes" title="Para agentes" />

  <ol>
    <li>Leé el contrato en <a href="/openapi.json">openapi.json</a>.</li>
    <li>
      Usá el índice <a href="/llms.txt">llms.txt</a> (incluye
      <em>When to use this</em>).
    </li>
    <li>CLI: <code>npx argentinadatos get /v1/cotizaciones/dolares</code>.</li>
    <li>
      Trust: <NuxtLink to="/docs/about" :prefetch="false">About</NuxtLink>,
      <NuxtLink to="/docs/contact" :prefetch="false">Contact</NuxtLink>,
      <NuxtLink to="/docs/privacidad" :prefetch="false">Privacy</NuxtLink>,
      <NuxtLink to="/docs/deprecation" :prefetch="false">Deprecation</NuxtLink>.
    </li>
  </ol>

  <p>
    La mayoría de los endpoints son JSON estático actualizado por cron; algunos
    (como cauciones) ya son dinámicos con caché en el servidor.
  </p>
</template>
