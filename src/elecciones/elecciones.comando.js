import { extraerDine } from '@/elecciones/extraccion/extraerDine.js'
import {
  RUTA_ELECCIONES,
  resultadosPublicados,
  rutaCalendario,
  rutaEleccion,
  rutaResultados,
  rutasResultados,
} from '@/elecciones/guardado/guardarElecciones.js'
import { FUENTES_RESULTADOS } from '@/elecciones/historicas.js'
import {
  CALENDARIOS,
  cargosConResultados,
  construirCalendario,
  construirEleccion,
  registroElecciones,
  resumirEleccion,
} from '@/elecciones/normalizacion/construirElecciones.js'
import {
  construirResultados,
  resultadosVacios,
  verificarResultados,
} from '@/elecciones/normalizacion/construirResultados.js'
import { resultadosProvinciales2023 } from '@/elecciones/normalizacion/construirProvinciales.js'
import { idEleccion } from '@/elecciones/catalogo.js'
import { leerRutaSiExiste, publicarAislado } from '@/utils/publicarAislado.js'

const MAX_MALFORMADAS = 0.001

function esperados(origen) {
  return [
    ...origen.cargos.map(cargo => `${origen.id}/${cargo}`),
    ...origen.gobernaciones.map(
      slug => `${idEleccion(origen.anio, slug, origen.tipo)}/gobernador`,
    ),
  ].sort()
}

export async function resultadosEleccionComando(
  origen,
  { extraer = extraerDine, directorio, departamentosGeo, actualizado },
) {
  const nombre = `Elecciones ${origen.id}`
  return publicarAislado(nombre, async () => {
    const extraido = await extraer(origen, { directorio })
    const { informe } = extraido
    if (informe.malformadas) {
      console.warn(
        `${nombre}: ${informe.malformadas} filas malformadas ${JSON.stringify(informe.motivos)}`,
      )
      for (const ejemplo of informe.ejemplos) console.warn(`  ${ejemplo}`)
      if (informe.malformadas > informe.filas * MAX_MALFORMADAS) {
        throw new Error(`Too many malformed rows: ${informe.malformadas}`)
      }
    }

    const resultados = construirResultados(origen, extraido, {
      departamentosGeo,
      actualizado,
    })
    const obtenidos = resultados
      .map(item => `${item.eleccionId}/${item.cargo}`)
      .sort()
    const previstos = esperados(origen)
    if (obtenidos.join() !== previstos.join()) {
      throw new Error(
        `Unexpected cargos: got ${obtenidos.join(', ')}; expected ${previstos.join(', ')}`,
      )
    }

    const sinMapeo = resultados.flatMap(item => item.sinMapeo)
    for (const item of sinMapeo) {
      console.warn(
        `${nombre}: sección sin departamento ${item.cargo} ${item.distrito}/${item.seccion} ${item.nombre ?? ''}`,
      )
    }
    for (const item of resultados) verificarResultados(item)

    console.log(
      `${nombre}: ${informe.filas} filas, ${informe.malformadas} malformadas, ${resultados.length} resultados, ${sinMapeo.length} secciones sin departamento, ${informe.mesasExtranjerasExcluidas} mesas de extranjeros excluidas (${informe.votosExtranjerosExcluidos} votos)`,
    )
    if (informe.filasSinElectores) {
      console.warn(
        `${nombre}: ${informe.filasSinElectores} filas sin electores y con cero votos omitidas`,
      )
    }
    const omitidos = Object.keys(informe.cargosOmitidos)
    if (omitidos.length)
      console.log(`${nombre}: cargos omitidos: ${omitidos.join(', ')}`)

    return {
      resultado: { id: origen.id, informe, sinMapeo },
      rutas: resultados.flatMap(rutasResultados),
    }
  })
}

export async function resultadosProvincialesComando() {
  return publicarAislado('Elecciones provinciales 2023', async () => {
    const resultados = resultadosProvinciales2023()
    console.log(`Elecciones provinciales 2023: ${resultados.length} resultados`)
    return { resultado: resultados, rutas: resultados.flatMap(rutasResultados) }
  })
}

export async function registroEleccionesComando() {
  const provinciales = await resultadosProvincialesComando()
  if (provinciales.error) return provinciales
  return publicarAislado('Elecciones registro', async () => {
    const rutas = []
    const registros = registroElecciones().map(eleccion => {
      const publicados = []
      for (const cargo of cargosConResultados(eleccion)) {
        publicados.push(...resultadosPublicados(eleccion.id, cargo))
        const ruta = rutaResultados(eleccion.id, cargo)
        const vacios = resultadosVacios({
          eleccionId: eleccion.id,
          cargo,
          tipo: eleccion.tipo,
          provinciaId: eleccion.provincia?.id ?? null,
        })
        if (!leerRutaSiExiste(ruta)) rutas.push([ruta, vacios.provincias])
        if (!leerRutaSiExiste(`${ruta}/departamentos`)) {
          rutas.push([`${ruta}/departamentos`, vacios.departamentos])
        }
      }
      const registro = construirEleccion(eleccion, publicados)
      rutas.push([rutaEleccion(eleccion.id), registro])
      return registro
    })

    for (const calendario of CALENDARIOS) {
      rutas.push([
        rutaCalendario(calendario.anio),
        construirCalendario(calendario, registros),
      ])
    }
    rutas.push([RUTA_ELECCIONES, registros.map(resumirEleccion)])
    console.log(`Elecciones registro: ${registros.length} elecciones`)
    return { resultado: registros, rutas }
  })
}

export default async function eleccionesComando({
  extraer = extraerDine,
  directorio,
  solo,
  ahora = new Date(),
  fuentes = FUENTES_RESULTADOS,
} = {}) {
  const indice = leerRutaSiExiste('/geo/departamentos/indice')
  if (!indice?.departamentos?.length) {
    throw new Error('Published geo department index is required')
  }
  const departamentosGeo = new Map(
    indice.departamentos.map(item => [item.id, item]),
  )
  const actualizado = ahora.toISOString().slice(0, 10)

  const seleccionadas = solo
    ? fuentes.filter(item => item.id === solo)
    : fuentes
  if (solo && !seleccionadas.length)
    throw new Error(`Unknown results source ${solo}`)

  const importaciones = []
  for (const origen of seleccionadas) {
    importaciones.push({
      id: origen.id,
      ...(await resultadosEleccionComando(origen, {
        extraer,
        directorio,
        departamentosGeo,
        actualizado,
      })),
    })
  }

  const registro = await registroEleccionesComando()
  const fallidas = importaciones.filter(item => item.error)
  for (const item of fallidas)
    console.warn(`Elecciones ${item.id}: ${item.error}`)
  return { importaciones, registro }
}
