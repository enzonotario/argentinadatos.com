---
title: 'About'
description: 'Qué es ArgentinaDatos: API pública de datos de Argentina, mantenimiento y alcance.'
aside: false
outline: false
sidebar: false
prev: false
next: false
---

# About — ArgentinaDatos

ArgentinaDatos es una API pública y documentación asociada para consultar datos de Argentina en formato JSON, sin autenticación.

## Qué ofrecemos

El servicio concentra series y endpoints útiles para desarrolladores, analistas y agentes de IA:

- Cotizaciones de dólar y monedas.
- Finanzas: plazos fijos, fondos comunes de inversión, cauciones y créditos hipotecarios UVA.
- Congreso: información de diputados y senadores.
- Otras series públicas documentadas en el OpenAPI (clima, energía, feriados, etc.).

La mayoría de las rutas bajo `https://api.argentinadatos.com/v1/*` son JSON estático generado por scrapers y cron. Algunos endpoints (por ejemplo cauciones) se sirven de forma dinámica desde un backend con caché.

## Cómo usarlo

1. Revisá el [OpenAPI](https://argentinadatos.com/openapi.json).
2. Hacé `GET` a `https://api.argentinadatos.com/v1/...`.
3. Preferí el índice para agentes en [llms.txt](https://argentinadatos.com/llms.txt).
4. CLI: `npx argentinadatos get /v1/cotizaciones/dolares`.

## Quién lo mantiene

El proyecto es mantenido por [Enzo Notario](https://enzonotario.me). El código está en [GitHub](https://github.com/enzonotario/esjs-argentina-datos-api) bajo licencia MIT. Las series pueden provenir de fuentes de terceros; citá también la fuente original cuando corresponda.

## Contacto y políticas

- Contacto: [Contact](/docs/contact) · [hi@enzonotario.me](mailto:hi@enzonotario.me)
- Privacidad: [Privacy](/docs/privacidad)
- Uso de los datos: [Uso](/docs/uso)
- Deprecación: [Deprecation](/docs/deprecation)
