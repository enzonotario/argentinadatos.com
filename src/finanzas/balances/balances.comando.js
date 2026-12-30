import { clienteCnv } from './cnv/clienteCnv.js'
import { parsearListado } from './cnv/parsearListado.js'
import { extraerXml, parsearPresentacion } from './cnv/parsearPresentacion.js'
import { RepositorioBalances } from './database/repositorioBalances.js'
import {
  importarPublicados,
  publicarBalances,
} from './guardado/publicarBalances.js'

const CONCURRENCIA = 6
const DIAS_INCREMENTAL = 45
const INICIO_HISTORICO = '2018-01-01'
const FALLAS_TOLERADAS = 0.1
const MINIMO_ERRORES = 5

async function enParalelo(items, tarea) {
  // El iterador compartido se cierra con el primer error y detiene al resto.
  const cola = (function* () {
    yield* items
  })()
  const trabajos = Array.from({ length: CONCURRENCIA }, async () => {
    for (const item of cola) await tarea(item)
  })
  await Promise.allSettled(trabajos)
  await Promise.all(trabajos)
}

async function sincronizarEntidades(repositorio, cliente) {
  const empresas = new Map(
    (await cliente.empresas()).map(empresa => [empresa.cuit, empresa]),
  )
  if (!empresas.size) throw new Error('La CNV devolvió un listado vacío')

  try {
    for (const regimen of await cliente.regimenes()) {
      const nombre = empresas.get(regimen.cuit)?.nombre ?? regimen.nombre
      empresas.set(regimen.cuit, { ...regimen, nombre })
    }
  } catch (error) {
    console.warn('No se pudieron obtener los regímenes:', error.message)
  }

  repositorio.guardarEntidades([...empresas.values()])
  return [...empresas.keys()]
}

export async function sincronizarBalances({
  repositorio,
  cliente = clienteCnv,
  desde,
  cuit,
  limite = Infinity,
}) {
  const todas = await sincronizarEntidades(repositorio, cliente)
  const cuits = cuit ? todas.filter(c => c === cuit) : todas
  if (!cuits.length) throw new Error(`La CNV no lista la empresa ${cuit}`)

  let paginasFallidas = 0
  await enParalelo(cuits, async c => {
    try {
      const html = await cliente.paginaEmpresa(c, desde)
      repositorio.registrarListado(c, parsearListado(html))
    } catch (error) {
      paginasFallidas++
      console.warn(`Empresa ${c}: ${error.message}`)
      if (paginasFallidas > cuits.length * FALLAS_TOLERADAS) {
        throw new Error(
          `Fallaron ${paginasFallidas} de ${cuits.length} páginas de empresas`,
        )
      }
    }
  })

  const pendientes = repositorio
    .pendientes()
    .filter(p => !cuit || p.cuit === cuit)
    .slice(0, limite)
  console.log(`Presentaciones por descargar: ${pendientes.length}`)

  let procesadas = 0
  let errores = 0
  await enParalelo(pendientes, async ({ id, guid }) => {
    try {
      if (!guid) throw new Error('La presentación no tiene ficha pública')
      const xml = extraerXml(await cliente.ficha(guid))
      if (!xml) throw new Error('La ficha no contiene los datos')
      repositorio.guardarPresentacion(id, parsearPresentacion(xml), xml)
    } catch (error) {
      errores++
      repositorio.marcarError(id, error.message)
      console.warn(`Presentación ${id}: ${error.message}`)
    }
    procesadas++
    if (errores >= MINIMO_ERRORES && errores > procesadas / 2) {
      throw new Error(`Fallaron ${errores} de ${procesadas} presentaciones`)
    }
    if (procesadas % 100 === 0) {
      console.log(`${procesadas}/${pendientes.length} (${errores} con error)`)
    }
  })

  return { descargadas: procesadas - errores, errores, paginasFallidas }
}

async function conRepositorio(tarea) {
  const repositorio = new RepositorioBalances()
  try {
    const vacia = repositorio.idsProcesados().size === 0
    const importadas = importarPublicados(repositorio)
    if (vacia && importadas) repositorio.fijarMeta('reconstruida', 1)
    await tarea(repositorio)
    console.log('Publicado', publicarBalances(repositorio))
  } finally {
    repositorio.cerrar()
  }
}

export async function ejecutarBalances() {
  await conRepositorio(async repositorio => {
    if (repositorio.idsProcesados().size === 0) {
      throw new Error(
        'No hay balances cargados: ejecutar primero balances-historico',
      )
    }
    const desde = new Date(Date.now() - DIAS_INCREMENTAL * 86400000)
      .toISOString()
      .slice(0, 10)
    console.log(await sincronizarBalances({ repositorio, desde }))
  })
}

export async function ejecutarBalancesHistorico(
  argumentos = process.argv.slice(3),
) {
  const opcion = nombre =>
    argumentos.find(a => a.startsWith(`--${nombre}=`))?.split('=')[1]
  await conRepositorio(async repositorio => {
    console.log(
      await sincronizarBalances({
        repositorio,
        desde: INICIO_HISTORICO,
        cuit: opcion('cuit'),
        limite: Number(opcion('limite')) || Infinity,
      }),
    )
  })
}

/** Vuelve a interpretar los XML guardados, sin consultar a la CNV. */
export async function ejecutarBalancesReprocesar() {
  await conRepositorio(async repositorio => {
    for (const id of repositorio.idsConXml()) {
      try {
        const xml = repositorio.leerXml(id)
        repositorio.guardarPresentacion(id, parsearPresentacion(xml))
      } catch (error) {
        console.warn(`Se conserva la presentación ${id}: ${error.message}`)
      }
    }
  })
}

export default ejecutarBalances
