import { describe, expect, it } from 'vitest'
import type { Diputado } from '../src/diputados/diputados/crawlDiputados'
import {
  mapDequesetrataRowsToDiputados,
  normalizeProvinciaDequesetrata,
  parseDequesetrataMaxPage,
  parseDequesetrataPage,
  splitNombreCompleto,
} from '../src/diputados/diputados/scrapeDequesetrata'

describe('scrapeDequesetrata', () => {
  it('parsea filas, fotos de _next/image y cantidad de páginas', () => {
    const html = `
      <table><tbody>
        <tr class="hover:bg-muted/30">
          <td>
            <a href="/nacional/congreso/legisladores/uuid-1">
              <img alt="Sabrina Ajmechet" src="/_next/image?url=https%3A%2F%2Fexample.com%2Ffoto1.png&amp;w=3840&amp;q=75" />
              <span>Sabrina Ajmechet</span>
            </a>
          </td>
          <td><span></span>La Libertad Avanza</td>
          <td>Ciudad Autónoma de Buenos Aires</td>
          <td>2025<!-- --> – <!-- -->2029</td>
        </tr>
        <tr class="hover:bg-muted/30">
          <td>
            <a href="/nacional/congreso/legisladores/uuid-2">
              <img alt="Ernesto ¨Pipi¨ Alí" src="/_next/image?url=https%3A%2F%2Fexample.com%2Ffoto2.png&amp;w=64&amp;q=75" />
              <span>Ernesto ¨Pipi¨ Alí</span>
            </a>
          </td>
          <td>Primero San Luis</td>
          <td>San Luis</td>
          <td>2023 – 2027</td>
        </tr>
      </tbody></table>
      <nav>
        <a href="/nacional/congreso/diputados/diputados?page=2">2</a>
        <a href="/nacional/congreso/diputados/diputados?page=6">6</a>
      </nav>
    `

    const rows = parseDequesetrataPage(html)
    expect(rows).toEqual([
      {
        nombreCompleto: 'Sabrina Ajmechet',
        bloque: 'La Libertad Avanza',
        provincia: 'Ciudad Autónoma de Buenos Aires',
        mandato: '2025 – 2029',
        foto: 'https://example.com/foto1.png',
      },
      {
        nombreCompleto: 'Ernesto ¨Pipi¨ Alí',
        bloque: 'Primero San Luis',
        provincia: 'San Luis',
        mandato: '2023 – 2027',
        foto: 'https://example.com/foto2.png',
      },
    ])
    expect(parseDequesetrataMaxPage(html)).toBe(6)
  })

  it('reutiliza ID/metadatos de existentes, actualiza bloque si cambió y sintetiza nuevos', () => {
    const existing: Diputado[] = [
      {
        id: 'HCDN1001',
        nombre: 'Sabrina',
        apellido: 'Ajmechet',
        genero: 'F',
        provincia: 'Ciudad de Buenos Aires',
        periodoMandato: {
          inicio: '2025-12-10T00:00:00-03:00',
          fin: '2029-12-09T00:00:00-03:00',
        },
        juramentoFecha: '2025-12-07T00:00:00-03:00',
        ceseFecha: '2029-12-09T00:00:00-03:00',
        bloque: 'Pro',
        periodoBloque: {
          inicio: '2025-12-10T00:00:00-03:00',
          fin: '2029-12-09T00:00:00-03:00',
        },
        foto: 'https://api.argentinadatos.com/static/diputados/diputados/HCDN1001.jpg',
        banca: 12,
      },
    ]

    const now = new Date('2026-11-29T12:00:00Z')
    const mapped = mapDequesetrataRowsToDiputados(
      [
        {
          nombreCompleto: 'Sabrina Ajmechet',
          bloque: 'La Libertad Avanza',
          provincia: 'Ciudad Autónoma de Buenos Aires',
          mandato: '2025 – 2029',
          foto: 'https://example.com/foto1.png',
        },
        {
          nombreCompleto: 'Juan Carlos De La Fuente',
          bloque: 'Bloque Nuevo',
          provincia: 'Córdoba',
          mandato: '2025 – 2029',
          foto: 'https://example.com/nuevo.png',
        },
      ],
      existing,
      now,
    )

    expect(mapped).toHaveLength(2)
    expect(mapped[0]).toMatchObject({
      id: 'HCDN1001',
      nombre: 'Sabrina',
      apellido: 'Ajmechet',
      genero: 'F',
      provincia: 'Ciudad de Buenos Aires',
      bloque: 'La Libertad Avanza',
      foto: 'https://api.argentinadatos.com/static/diputados/diputados/HCDN1001.jpg',
      banca: 12,
    })
    expect(mapped[0]!.periodoBloque.inicio).not.toBe('2025-12-10T00:00:00-03:00')

    expect(mapped[1]).toMatchObject({
      nombre: 'Juan Carlos',
      apellido: 'De la Fuente',
      provincia: 'Córdoba',
      bloque: 'Bloque Nuevo',
      foto: 'https://example.com/nuevo.png',
    })
    expect(mapped[1]!.id).toMatch(/^HCDN-GEN-/)
  })

  it('reutiliza el inicio del mandato existente cuando coincide el año de fin y no genera fechas futuras para reemplazos nuevos', () => {
    const existing: Diputado[] = [
      {
        id: 'HCDN0646',
        nombre: 'Juan',
        apellido: 'Schiaretti',
        genero: 'M',
        provincia: 'Córdoba',
        periodoMandato: {
          inicio: '2025-12-10T00:00:00-03:00',
          fin: '2029-12-09T00:00:00-03:00',
        },
        juramentoFecha: '',
        ceseFecha: '2029-12-09T00:00:00-03:00',
        bloque: 'Provincias Unidas',
        periodoBloque: {
          inicio: '2025-12-10T00:00:00-03:00',
          fin: '2029-12-09T00:00:00-03:00',
        },
        foto: null,
      },
    ]

    const now = new Date('2026-07-01T12:00:00Z')
    const mapped = mapDequesetrataRowsToDiputados(
      [
        {
          nombreCompleto: 'Juan Schiaretti',
          bloque: 'Provincias Unidas',
          provincia: 'Córdoba',
          mandato: '2026 – 2029',
          foto: null,
        },
        {
          nombreCompleto: 'Martín Matzkin',
          bloque: 'La Libertad Avanza',
          provincia: 'La Pampa',
          mandato: '2026 – 2029',
          foto: null,
        },
      ],
      existing,
      now,
    )

    expect(mapped[0]!.periodoMandato.inicio).toBe('2025-12-10T00:00:00-03:00')
    expect(mapped[1]!.periodoMandato.inicio.startsWith('2026-01-01')).toBe(true)
  })

  it('normaliza provincias y divide apellidos compuestos', () => {
    expect(normalizeProvinciaDequesetrata('Ciudad Autónoma de Buenos Aires')).toBe('Ciudad de Buenos Aires')
    expect(normalizeProvinciaDequesetrata('Tierra del Fuego, Antártida e Islas del Atlántico Sur')).toBe('Tierra del Fuego')
    expect(splitNombreCompleto('María del Valle De Los Santos')).toEqual({
      nombre: 'María del Valle',
      apellido: 'De los Santos',
    })
  })
})
