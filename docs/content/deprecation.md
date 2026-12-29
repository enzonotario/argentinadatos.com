---
title: 'Deprecation policy'
description: 'Cómo ArgentinaDatos versiona la API y señala deprecaciones o retiros de endpoints.'
aside: false
outline: false
sidebar: false
prev: false
next: false
---

# Deprecation policy

## Versionado

La API pública usa **versionado en la URL**: los paths estables viven bajo `/v1/...` en `https://api.argentinadatos.com`.

Mientras un path figure en el [OpenAPI](https://argentinadatos.com/openapi.json) sin marca de deprecación, los agentes pueden tratarlo como contrato vigente.

## Cómo señalamos cambios

1. **Documentación primero**: actualizamos OpenAPI y esta página con el path afectado, el reemplazo recomendado y una fecha objetivo.
2. **Headers HTTP** (cuando el edge/API lo exponga): `Deprecation: true` y, si hay fecha de retiro, `Sunset: <HTTP-date>` según RFC 8594.
3. **Período de gracia**: al menos **30 días** entre el anuncio público y el retiro o cambio incompatible de un path `/v1/*`, salvo correcciones de seguridad urgentes.

## Qué no prometemos

- Que todas las series se actualicen con la misma cadencia (depende de la fuente).
- Compatibilidad binaria de campos opcionales nuevos: podemos **agregar** propiedades JSON sin subir de versión mayor.
- Que endpoints experimentales no documentados en OpenAPI permanezcan estables.

## Migraciones tipicas

Si un path se mueve (por ejemplo renombres de finanzas), el OpenAPI listará el path nuevo y el viejo quedará marcado como deprecated hasta el Sunset.

## Contacto

Dudas sobre compatibilidad: [hi@enzonotario.me](mailto:hi@enzonotario.me) · [Contact](/docs/contact).
