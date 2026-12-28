import { extraerLibrosIngresos } from '@/eph/extraccion/extraerIngresosEph.js'
import {
  extraerCuadroMercado,
  extraerCuadroPerfil,
  extraerCuadroPobreza,
} from '@/eph/extraccion/extraerCuadrosEph.js'
import { AREAS_EPH } from '@/eph/catalogo.js'
import {
  extraerMercadoEph,
  extraerPobrezaEph,
  leerClaveIndec,
} from '@/eph/extraccion/extraerEph.js'
import {
  combinarMercado,
  combinarPobreza,
} from '@/eph/normalizacion/combinarEph.js'
import {
  aglomeradosSinMapeo,
  construirMercado,
  construirPobreza,
} from '@/eph/normalizacion/construirEph.js'
import {
  compararConSeries,
  construirPerfil,
} from '@/eph/normalizacion/construirPerfil.js'
import { construirIngresos } from '@/eph/normalizacion/construirIngresos.js'
import {
  parsearInformeIngresos,
  parsearLibroDeciles,
  parsearSerieGini,
  parsearZipIngresosAglo,
} from '@/eph/parseo/parsearIngresos.js'
import { parsearLibroMercado } from '@/eph/parseo/parsearMercado.js'
import { parsearLibroPerfil } from '@/eph/parseo/parsearPerfil.js'
import { parsearLibroPobreza } from '@/eph/parseo/parsearPobreza.js'
import {
  exigirSinRetroceso,
  leerRutaSiExiste,
  publicarAislado,
} from '@/utils/publicarAislado.js'
import { escribirRuta } from '@/utils/rutas.js'

async function filasApiSiHayClave(extractor, { env, fetchImpl }) {
  const token = leerClaveIndec(env)
  if (!token) {
    console.log(
      'EPH: no hay INDEC_API_KEY; el total 31 aglomerados sale de los cuadros oficiales',
    )
    return []
  }

  try {
    return await extractor({ token, fetchImpl })
  } catch (error) {
    console.log(
      `EPH: la API INDEC no respondió (${error.message}); el total 31 aglomerados sale de los cuadros oficiales`,
    )
    return []
  }
}

export async function pobrezaEphComando({
  env = process.env,
  fetchImpl = fetch,
  ahora = new Date(),
  cacheDir,
} = {}) {
  const cuadro = await extraerCuadroPobreza({
    fetchImpl,
    ahora,
    ...(cacheDir ? { cacheDir } : {}),
  })
  const filasCuadro = parsearLibroPobreza(cuadro.buffer)
  const filasApi = await filasApiSiHayClave(extraerPobrezaEph, {
    env,
    fetchImpl,
  })
  const filas = combinarPobreza(filasApi, filasCuadro)
  if (!filas.length) {
    throw new Error('INDEC poverty EPH extraction produced no rows')
  }

  const pobreza = construirPobreza(filas)
  escribirRuta('/eph/pobreza', pobreza.resumen, true)
  escribirRuta('/eph/pobreza/series', pobreza.series, true)

  const sinMapeo = aglomeradosSinMapeo(pobreza.resumen.aglomerados)
  console.log(
    `EPH pobreza: ${pobreza.resumen.aglomerados.length} áreas, ${pobreza.series.length} filas, último ${pobreza.resumen.aglomerados[0]?.ultimo?.periodo}, cuadro ${cuadro.archivo}`,
  )
  if (sinMapeo.length) {
    console.log(
      `EPH pobreza: aglomerados sin departamentos: ${sinMapeo.join(', ')}`,
    )
  }

  return pobreza
}

export async function mercadoEphComando({
  env = process.env,
  fetchImpl = fetch,
  ahora = new Date(),
  cacheDir,
} = {}) {
  const cuadro = await extraerCuadroMercado({
    fetchImpl,
    ahora,
    ...(cacheDir ? { cacheDir } : {}),
  })
  const filasCuadro = parsearLibroMercado(cuadro.buffer)
  const filasApi = await filasApiSiHayClave(extraerMercadoEph, {
    env,
    fetchImpl,
  })
  const filas = combinarMercado(filasApi, filasCuadro)
  if (!filas.length) {
    throw new Error('INDEC labor EPH extraction produced no rows')
  }

  const mercado = construirMercado(filas)
  escribirRuta('/eph/mercado-trabajo', mercado.resumen, true)
  escribirRuta('/eph/mercado-trabajo/series', mercado.series, true)

  const sinMapeo = aglomeradosSinMapeo(mercado.resumen.aglomerados)
  console.log(
    `EPH mercado de trabajo: ${mercado.resumen.aglomerados.length} áreas, ${mercado.series.length} filas, último ${mercado.resumen.aglomerados[0]?.ultimo?.periodo}, cuadro ${cuadro.archivo}`,
  )
  if (sinMapeo.length) {
    console.log(
      `EPH mercado de trabajo: aglomerados sin departamentos: ${sinMapeo.join(', ')}`,
    )
  }

  return mercado
}

export async function ingresosEphComando({
  fetchImpl = fetch,
  ahora = new Date(),
  cacheDir,
} = {}) {
  const libros = await extraerLibrosIngresos({
    fetchImpl,
    ahora,
    ...(cacheDir ? { cacheDir } : {}),
  })
  const perCapita = parsearLibroDeciles(
    libros.perCapita.buffer,
    'per-capita-familiar',
  )
  const individual = parsearLibroDeciles(libros.individual.buffer, 'individual')
  const gini = parsearSerieGini(libros.gini.buffer)
  const informe = parsearInformeIngresos(libros.informe.buffer)
  const total = AREAS_EPH.find(area => area.id === '00')
  const giniPorPeriodo = gini

  const regiones = []
  for (const totalFila of perCapita.totales) {
    regiones.push({
      periodo: totalFila.periodo,
      anio: totalFila.anio,
      trimestre: totalFila.trimestre,
      area: total,
      gini: giniPorPeriodo.get(totalFila.periodo)?.gini ?? null,
      ingresoMedio: totalFila.ingresoMedio,
    })
  }
  for (const zip of libros.zips) {
    regiones.push(...parsearZipIngresosAglo(zip.buffer, zip.archivo))
  }

  const publicado = construirIngresos(
    {
      deciles: [...perCapita.deciles, ...individual.deciles],
      totales: [...perCapita.totales, ...individual.totales],
      gini,
      brechas: informe.brechas,
      medianas: informe.medianas,
      regiones,
    },
    { actualizado: ahora.toISOString().slice(0, 10) },
  )

  if (!publicado.deciles.length) {
    throw new Error('INDEC income EPH extraction produced no rows')
  }

  escribirRuta('/eph/ingresos', publicado.meta, true)
  escribirRuta('/eph/ingresos/meta', publicado.meta, true)
  escribirRuta('/eph/ingresos/deciles', publicado.deciles, true)
  escribirRuta('/eph/ingresos/desigualdad', publicado.desigualdad, true)
  escribirRuta('/eph/ingresos/regiones', publicado.regiones, true)

  const ultimo = publicado.meta.ultimo.perCapitaFamiliar
  console.log(
    `EPH ingresos: ${publicado.deciles.length} deciles, ${publicado.desigualdad.length} desigualdad, ${publicado.regiones.length} regiones, último ${publicado.meta.ultimoPeriodo}, Gini ${ultimo?.gini}, brecha ${ultimo?.brecha}, medio ${ultimo?.ingresoMedio}, mediano ${ultimo?.ingresoMediano}`,
  )
  console.log(
    `EPH ingresos fuentes: ${libros.perCapita.url} | ${libros.individual.url} | ${libros.gini.url} | ${libros.informe.url}`,
  )

  return publicado
}

export async function perfilEphComando({
  fetchImpl = fetch,
  ahora = new Date(),
  cacheDir,
  extraer = extraerCuadroPerfil,
} = {}) {
  const nombre = 'EPH perfil de mercado de trabajo'
  const base = '/eph/mercado-trabajo'
  return publicarAislado(nombre, async () => {
    const cuadro = await extraer({
      fetchImpl,
      ahora,
      ...(cacheDir ? { cacheDir } : {}),
    })
    const publicado = construirPerfil(parsearLibroPerfil(cuadro.buffer), {
      actualizado: ahora.toISOString().slice(0, 10),
      fuenteUrl: cuadro.url,
    })
    exigirSinRetroceso(
      nombre,
      leerRutaSiExiste(`${base}/perfil`)?.ultimoPeriodo,
      publicado.meta.ultimoPeriodo,
    )

    const diferencias = compararConSeries(
      publicado.grupos,
      leerRutaSiExiste(`${base}/series`),
    )
    for (const item of diferencias) {
      console.warn(
        `${nombre}: ${item.periodo} ${item.campo} ${item.perfil} difiere de series ${item.series}`,
      )
    }
    console.log(
      `${nombre}: último ${publicado.meta.ultimoPeriodo}, cuadro ${cuadro.archivo}`,
    )

    return {
      resultado: publicado,
      rutas: [
        ...[
          'poblacion',
          'grupos',
          'ocupados',
          'desocupados',
          'informalidad',
        ].map(id => [`${base}/${id}`, publicado[id]]),
        [`${base}/perfil`, publicado.meta],
      ],
    }
  })
}

export default async function ephComando(opciones = {}) {
  const pobreza = await pobrezaEphComando(opciones)
  const mercado = await mercadoEphComando(opciones)
  const ingresos = await ingresosEphComando(opciones)
  return { pobreza, mercado, ingresos }
}
