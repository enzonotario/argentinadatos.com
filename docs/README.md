# Documentación de ArgentinaDatos

Sitio estático construido con Nuxt 4 a partir de `public/openapi.json`.

## Ejecutar

Instala las dependencias desde la raíz del repositorio con `pnpm install`. Luego, dentro de `docs/`:

| Comando          | Acción                            |
| ---------------- | --------------------------------- |
| `pnpm dev`       | Inicia el servidor de desarrollo. |
| `pnpm build`     | Genera el sitio estático.         |
| `pnpm preview`   | Sirve el sitio generado.          |
| `pnpm typecheck` | Revisa los tipos.                 |

Desde la raíz también están disponibles `pnpm docs:dev`, `pnpm docs:build`, `pnpm docs:preview` y `pnpm docs:typecheck`.

El resultado del build queda en `docs/.output/public`. Además de las páginas, incluye `llms.txt`, `llms-full.txt`, los archivos `.md` de cada operación, `sitemap.xml`, `_redirects`, `_headers`, `_routes.json`, `404.html` y `404.md`.

Las pruebas se ejecutan desde la raíz con `npx vitest run tests/docs tests/agentic`.

## Estructura

| Qué                        | Dónde                                                                    |
| -------------------------- | ------------------------------------------------------------------------ |
| Contenido en Markdown      | `content/*.md`, publicado en `/docs/<nombre>`                            |
| Páginas                    | `app/pages/`                                                             |
| Navegación y barra lateral | `shared/navigation.ts`                                                   |
| Operaciones publicadas     | `shared/documentedOperations.ts`                                         |
| Ejemplos de cada operación | `shared/operationExamples.ts` y `app/examples/`                          |
| Búsqueda                   | `shared/search/` (sinónimos en `synonyms.ts`) y `app/components/search/` |
| Artefactos estáticos       | `shared/static/` y `modules/static-artifacts/write.ts`                   |
| Generación de rutas        | `modules/docs.ts`                                                        |

## Documentar un endpoint nuevo

1. Verifica que la operación exista en `public/openapi.json` con un `operationId` único.
2. Agrega ese `operationId` a `shared/documentedOperations.ts`.
3. Asegúrate de que algún grupo de `navigationGroups` en `shared/navigation.ts` la incluya, ya sea por sus `tags` o por `ids`. Si no coincide con ninguno, el build falla e indica el `operationId`.
4. Si corresponde, agrega widgets, gráficos o contenido adicional en `shared/operationExamples.ts`.
5. Ejecuta `pnpm build` y las pruebas. La página, la búsqueda, `llms.txt` y `sitemap.xml` se actualizan automáticamente.
