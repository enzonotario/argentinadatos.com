import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  construirSnapshotEmbalse,
  filaSerieDesdeSnapshot,
  upsertSerieDiaria,
} from '@/energia/aic/normalizacion/construirEmbalses.js'
import {
  calcularPosicion,
  parsearCaudalesProgramados,
  parsearDetalleEmbalse,
  parsearEnlaceDetalle,
  parsearListaEmbalses,
} from '@/energia/aic/normalizacion/parsearAic.js'
import {
  claveEtiqueta,
  parsearNumero,
} from '@/energia/aic/normalizacion/texto.js'

const fixtures = join(dirname(fileURLToPath(import.meta.url)), 'fixtures/aic')

function leerFixture(nombre) {
  return readFileSync(join(fixtures, nombre), 'utf8')
}

describe('AIC listado de embalses', () => {
  it('parsea enlaces de detalle con token z en tiempo de ejecución', () => {
    const lista = parsearListaEmbalses(leerFixture('embalses.html'))
    expect(lista).toHaveLength(9)

    const piedra = lista.find(fila => fila.aicId === 6)
    expect(piedra.nombre).toBe('Piedra del Águila')
    expect(piedra.token).toBe('1529784014')
    expect(piedra.url).toContain('embalses-detalle?a=6&z=1529784014')
    expect(piedra.lat).toBeCloseTo(-40.187944)
    expect(piedra.lon).toBeCloseTo(-70.00535)

    const ids = lista.map(fila => fila.aicId).sort((a, b) => a - b)
    expect(ids).toEqual([3, 6, 7, 8, 9, 12, 14, 15, 17])
  })

  it('acepta href con &amp; y no hardcodea el token', () => {
    const enlace = parsearEnlaceDetalle('embalses-detalle?a=14&amp;z=TOKENVIVO')
    expect(enlace.aicId).toBe(14)
    expect(enlace.token).toBe('TOKENVIVO')
  })
})

describe('AIC detalle por etiqueta', () => {
  it('parsea Piedra del Águila con niveles normales y caudales', () => {
    const detalle = parsearDetalleEmbalse(
      leerFixture('detalle-piedra-del-aguila.html'),
    )
    expect(detalle.nombre).toBe('Piedra del Águila')
    expect(detalle.mediciones.coronamiento).toBe(595.3)
    expect(detalle.mediciones.nivelMaximo).toBe(592)
    expect(detalle.mediciones.nivelMaximoNormal).toBe(592)
    expect(detalle.mediciones.nivelActual).toBe(591.57)
    expect(detalle.mediciones.nivelMinimoNormal).toBe(576)
    expect(detalle.mediciones.nivelMinimoExtraordinario).toBe(564)
    expect(detalle.mediciones.caudalEntrante).toBe(741)
    expect(detalle.mediciones.caudalVertido).toBe(0)
    expect(detalle.mediciones.caudalTurbinado).toBe(951)
    expect(detalle.mediciones.caudalErogado).toBe(951)
    expect(detalle.otros).toEqual({})
  })

  it('parsea Alicurá sin nivel máximo normal', () => {
    const detalle = parsearDetalleEmbalse(leerFixture('detalle-alicura.html'))
    expect(detalle.mediciones.nivelActual).toBe(698.78)
    expect(detalle.mediciones.nivelMinimoNormal).toBe(700.5)
    expect(detalle.mediciones.nivelMaximoNormal).toBeNull()
    expect(detalle.mediciones.caudalErogado).toBe(565)
  })

  it('parsea El Chocón con el juego completo de cotas', () => {
    const detalle = parsearDetalleEmbalse(leerFixture('detalle-el-chocon.html'))
    expect(detalle.nombre).toBe('El Chocón')
    expect(detalle.mediciones.nivelMaximoNormal).toBe(381)
    expect(detalle.mediciones.nivelMinimoNormal).toBe(372)
    expect(detalle.mediciones.nivelActual).toBe(380.05)
    expect(detalle.mediciones.caudalErogado).toBe(390)
  })

  it('parsea Arroyito y Pichi Picún Leufú sin cotas normales', () => {
    const arroyito = parsearDetalleEmbalse(leerFixture('detalle-arroyito.html'))
    expect(arroyito.mediciones.nivelMinimoNormal).toBeNull()
    expect(arroyito.mediciones.nivelMinimoExtraordinario).toBe(310.5)
    expect(arroyito.mediciones.caudalErogado).toBe(400)

    const pichi = parsearDetalleEmbalse(
      leerFixture('detalle-pichi-picun-leufu.html'),
    )
    expect(pichi.nombre).toBe('Pichi Picún Leufú')
    expect(pichi.mediciones.nivelActual).toBe(478.2)
    expect(pichi.mediciones.caudalTurbinado).toBe(952)
  })

  it('parsea Los Barreales: caudal a Mari Menuco como derivado', () => {
    const detalle = parsearDetalleEmbalse(
      leerFixture('detalle-los-barreales.html'),
    )
    expect(detalle.mediciones.caudalEntrante).toBe(303)
    expect(detalle.mediciones.caudalDerivado).toBe(199)
    expect(detalle.destino).toBe('Mari Menuco')
    expect(detalle.mediciones.caudalErogado).toBeNull()
  })

  it('parsea Mari Menuco: caudal entrante con horario entre paréntesis', () => {
    const detalle = parsearDetalleEmbalse(
      leerFixture('detalle-mari-menuco.html'),
    )
    expect(detalle.mediciones.caudalEntrante).toBe(199)
    expect(detalle.mediciones.caudalTurbinado).toBe(387)
    expect(detalle.mediciones.nivelActual).toBe(413.43)
  })

  it('parsea Portezuelo Grande: erogado y derivado a Los Barreales', () => {
    const detalle = parsearDetalleEmbalse(
      leerFixture('detalle-portezuelo-grande.html'),
    )
    expect(detalle.mediciones.nivelActual).toBeNull()
    expect(detalle.mediciones.caudalEntrante).toBe(321.18)
    expect(detalle.mediciones.caudalErogado).toBe(18)
    expect(detalle.mediciones.caudalDerivado).toBe(303)
    expect(detalle.destino).toBe('Los Barreales')
  })

  it('parsea El Chañar: solo caudal erogado', () => {
    const detalle = parsearDetalleEmbalse(leerFixture('detalle-el-chanar.html'))
    expect(detalle.nombre).toBe('El Chañar')
    expect(detalle.mediciones.caudalErogado).toBe(454.07)
    expect(detalle.mediciones.nivelActual).toBeNull()
  })

  it('guarda etiquetas desconocidas en otros y acepta coma decimal', () => {
    const html = `
      <span id="body_lblnombre">Prueba</span>
      <table><tbody id="body_TabSintesis_TabDatos_grilla">
        <tr><td>Nivel Actual</td><td>591,57 msnm</td></tr>
        <tr><td>Cota rara</td><td>12.5 msnm</td></tr>
      </tbody></table>`
    const detalle = parsearDetalleEmbalse(html)
    expect(detalle.mediciones.nivelActual).toBe(591.57)
    expect(detalle.otros['Cota rara']).toBe(12.5)
  })
})

describe('números y etiquetas AIC', () => {
  it('normaliza acentos, mayúsculas y notas horarias', () => {
    expect(claveEtiqueta('Caudal Entrante (8:00 hs)')).toBe('caudal entrante')
    expect(claveEtiqueta('Nivel Máximo Normal')).toBe('nivel maximo normal')
    expect(parsearNumero('454.07 m³/s')).toBe(454.07)
    expect(parsearNumero('313,51 msnm')).toBe(313.51)
  })
})

describe('posicionNormal y estado', () => {
  it('usa cotas normales cuando existen', () => {
    const resultado = calcularPosicion({
      nivelActual: 591.57,
      nivelMinimoNormal: 576,
      nivelMaximoNormal: 592,
      nivelMinimoExtraordinario: 564,
      nivelMaximo: 592,
    })
    expect(resultado.posicionBase).toBe('normal')
    expect(resultado.posicionNormal).toBe(97.31)
    expect(resultado.estado).toBe('normal')
  })

  it('cae a extraordinario/máximo si faltan cotas normales', () => {
    const resultado = calcularPosicion({
      nivelActual: 313.51,
      nivelMinimoNormal: null,
      nivelMaximoNormal: null,
      nivelMinimoExtraordinario: 310.5,
      nivelMaximo: 315.85,
    })
    expect(resultado.posicionBase).toBe('extraordinario')
    expect(resultado.posicionNormal).toBe(56.26)
    expect(resultado.estado).toBeNull()
  })

  it('marca debajo y sobre las cotas normales', () => {
    expect(
      calcularPosicion({
        nivelActual: 698.78,
        nivelMinimoNormal: 700.5,
        nivelMaximoNormal: null,
      }).estado,
    ).toBe('debajo-minimo-normal')

    expect(
      calcularPosicion({
        nivelActual: 593,
        nivelMinimoNormal: 576,
        nivelMaximoNormal: 592,
      }).estado,
    ).toBe('sobre-maximo-normal')
  })
})

describe('AIC caudales programados', () => {
  it('lee fecha de publicación, erogado y máximos/mínimos por día', () => {
    const tabla = parsearCaudalesProgramados(leerFixture('caudales.html'))
    expect(tabla.fechaPublicacion).toBe('2026-12-23')
    expect(tabla.fechaErogado).toBe('2026-12-22')
    expect(tabla.fechasProgramadas).toEqual([
      '2026-12-23',
      '2026-12-24',
      '2026-12-25',
      '2026-12-26',
      '2026-12-27',
      '2026-12-28',
    ])
    expect(tabla.embalses).toHaveLength(5)

    const portezuelo = tabla.embalses.find(
      fila => fila.id === 'portezuelo-grande',
    )
    expect(portezuelo.erogadoActual).toEqual({ fecha: '2026-12-22', valor: 18 })
    expect(portezuelo.programado[0]).toEqual({
      fecha: '2026-12-23',
      maximo: 20,
      minimo: 18,
    })
    expect(portezuelo.programado[5]).toEqual({
      fecha: '2026-12-28',
      maximo: 20,
      minimo: 18,
    })

    const chanar = tabla.embalses.find(fila => fila.id === 'el-chanar')
    expect(chanar.programado[0]).toEqual({
      fecha: '2026-12-23',
      maximo: 460,
      minimo: 450,
    })
    expect(chanar.programado[1].maximo).toBe(440)
    expect(chanar.programado[1].minimo).toBe(430)

    const combinado = tabla.embalses.find(
      fila => fila.id === 'el-chanar-arroyito',
    )
    expect(combinado.nombre).toBe('El Chañar + Arroyito')
    expect(combinado.erogadoActual.valor).toBe(820)
    expect(combinado.programado[0].maximo).toBe(870)
    expect(combinado.programado[0].minimo).toBe(840)
  })
})

describe('serie diaria de embalses', () => {
  it('upsert por fecha e id y deja ganar la última captura del día', () => {
    const detalle = parsearDetalleEmbalse(
      leerFixture('detalle-piedra-del-aguila.html'),
    )
    const manana = construirSnapshotEmbalse(
      {
        aicId: 6,
        nombre: 'Piedra del Águila',
        lat: -40.187944,
        lon: -70.00535,
      },
      detalle,
      { fecha: '2026-12-23', hora: '12:00' },
    )
    const tardeDetalle = {
      ...detalle,
      mediciones: { ...detalle.mediciones, nivelActual: 591.4 },
    }
    const tarde = construirSnapshotEmbalse(
      {
        aicId: 6,
        nombre: 'Piedra del Águila',
        lat: -40.187944,
        lon: -70.00535,
      },
      tardeDetalle,
      { fecha: '2026-12-23', hora: '18:00' },
    )

    const serie = upsertSerieDiaria(
      [filaSerieDesdeSnapshot(manana)],
      [filaSerieDesdeSnapshot(tarde)],
    )
    expect(serie).toHaveLength(1)
    expect(serie[0].nivelActual).toBe(591.4)
    expect(serie[0].id).toBe('piedra-del-aguila')
    expect(serie[0].caudalErogado).toBe(951)

    const otroDia = upsertSerieDiaria(serie, [
      filaSerieDesdeSnapshot({
        ...tarde,
        fecha: '2026-12-24',
        nivelActual: 591.2,
      }),
    ])
    expect(otroDia).toHaveLength(2)
    expect(otroDia[1].fecha).toBe('2026-12-24')
  })
})
