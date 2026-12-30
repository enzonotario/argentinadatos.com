import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { sincronizarBalances } from '@/finanzas/balances/balances.comando.js'
import { RepositorioBalances } from '@/finanzas/balances/database/repositorioBalances.js'
import {
  importarPublicados,
  publicarBalances,
} from '@/finanzas/balances/guardado/publicarBalances.js'
import { subirBalances } from '../../../apps/cafci-worker/src/r2/balancesR2.js'
import { ficha, listado } from './ayudas.js'

const A = '30500010084'
const B = '30546689979'

let directorio
let repositorio

function crearCliente(extra = {}) {
  return {
    empresas: async () => [
      { cuit: A, nombre: 'Banco Macro SA' },
      { cuit: B, nombre: 'YPF S.A.' },
    ],
    regimenes: async () => [
      { cuit: A, nombre: 'x', categoria: 'General', estado: 'Activa' },
    ],
    paginaEmpresa: async cuit =>
      cuit === A ? listado({ id: 1 }, { id: 2 }) : listado({ id: 3 }),
    ficha: vi.fn(async () => ficha()),
    ...extra,
  }
}

const sincronizar = cliente =>
  sincronizarBalances({ repositorio, cliente, desde: '2026-01-01' })

function publicado() {
  const raiz = 'datos/v1/finanzas/balances'
  return Object.fromEntries(
    fs
      .readdirSync(raiz, { recursive: true })
      .filter(f => f.endsWith('.json'))
      .sort()
      .map(f => [f, fs.readFileSync(path.join(raiz, f), 'utf8')]),
  )
}

beforeEach(() => {
  directorio = fs.mkdtempSync(path.join(os.tmpdir(), 'balances-'))
  vi.spyOn(process, 'cwd').mockReturnValue(directorio)
  const { mkdirSync, writeFileSync, readFileSync, existsSync, readdirSync } = fs
  const local = ruta =>
    String(ruta).startsWith('datos/') ? path.join(directorio, ruta) : ruta
  vi.spyOn(fs, 'mkdirSync').mockImplementation((r, o) => mkdirSync(local(r), o))
  vi.spyOn(fs, 'writeFileSync').mockImplementation((r, c) =>
    writeFileSync(local(r), c),
  )
  vi.spyOn(fs, 'readFileSync').mockImplementation((r, o) =>
    readFileSync(local(r), o),
  )
  vi.spyOn(fs, 'existsSync').mockImplementation(r => existsSync(local(r)))
  vi.spyOn(fs, 'readdirSync').mockImplementation((r, o) =>
    readdirSync(local(r), o),
  )
  vi.spyOn(console, 'log').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  repositorio = new RepositorioBalances(':memory:')
})

afterEach(() => {
  repositorio.cerrar()
  vi.restoreAllMocks()
  fs.rmSync(directorio, { recursive: true, force: true })
})

describe('sincronizarBalances', () => {
  it('descarga solo lo nuevo y reintenta lo que falló', async () => {
    const cliente = crearCliente()
    cliente.ficha.mockImplementationOnce(async () => '<html>Error</html>')

    expect(await sincronizar(cliente)).toMatchObject({
      descargadas: 2,
      errores: 1,
    })
    expect(await sincronizar(cliente)).toMatchObject({
      descargadas: 1,
      errores: 0,
    })
    expect(await sincronizar(cliente)).toMatchObject({ descargadas: 0 })
    expect(cliente.ficha).toHaveBeenCalledTimes(4)
  })

  it('aborta si falla la mayoría de las páginas', async () => {
    const cliente = crearCliente({
      paginaEmpresa: async () => {
        throw new Error('caída')
      },
    })
    await expect(sincronizar(cliente)).rejects.toThrow('de 2 páginas')
  })

  it('aborta si la mayoría de las fichas falla y conserva lo pendiente', async () => {
    const cliente = crearCliente({
      paginaEmpresa: async cuit =>
        cuit === A
          ? listado(...Array.from({ length: 40 }, (_, i) => ({ id: i + 1 })))
          : listado(),
    })
    cliente.ficha.mockImplementation(async () => '<html>Error</html>')
    await expect(sincronizar(cliente)).rejects.toThrow('presentaciones')
    expect(cliente.ficha.mock.calls.length).toBeLessThan(15)
    expect(repositorio.pendientes()).toHaveLength(40)
  })

  it('sigue sin los regímenes', async () => {
    const cliente = crearCliente({
      regimenes: async () => {
        throw new Error('caída')
      },
    })
    expect(await sincronizar(cliente)).toMatchObject({ descargadas: 3 })
  })
})

describe('publicación', () => {
  it('reconstruye la base desde los JSON sin cambiar lo publicado', async () => {
    await sincronizar(crearCliente())
    publicarBalances(repositorio)
    const original = publicado()
    expect(Object.keys(original)).toHaveLength(7)

    repositorio.cerrar()
    repositorio = new RepositorioBalances(':memory:')
    expect(importarPublicados(repositorio)).toBe(3)
    publicarBalances(repositorio)

    expect(publicado()).toEqual(original)
    expect(importarPublicados(repositorio)).toBe(0)
  })

  it('una base atrasada no quita datos publicados', async () => {
    await sincronizar(crearCliente())
    publicarBalances(repositorio)
    const original = publicado()

    repositorio.cerrar()
    repositorio = new RepositorioBalances(':memory:')
    await sincronizar(
      crearCliente({
        paginaEmpresa: async cuit =>
          cuit === A ? listado({ id: 1 }) : listado(),
      }),
    )
    importarPublicados(repositorio)
    publicarBalances(repositorio)

    expect(publicado()).toEqual(original)
  })
})

describe('respaldo en R2', () => {
  it('no pisa un respaldo existente con una base reconstruida', async () => {
    const ruta = path.join(directorio, 'db.sqlite')
    const base = new RepositorioBalances(ruta)
    const marcas = []
    const subir = vi.fn(async ({ filePath }) => {
      const copia = new RepositorioBalances(filePath)
      marcas.push(copia.db.prepare('SELECT COUNT(*) FROM meta').pluck().get())
      copia.cerrar()
      return true
    })

    await subirBalances({
      ruta,
      subir,
      configurado: true,
      existe: async () => true,
    })
    expect(subir).toHaveBeenCalledTimes(1)
    expect(subir.mock.calls[0][0].objectKey).toBe('cnv-balances/db.sqlite.gz')

    base.fijarMeta('reconstruida', 1)
    base.cerrar()
    await subirBalances({
      ruta,
      subir,
      configurado: true,
      existe: async () => true,
    })
    expect(subir).toHaveBeenCalledTimes(1)
    await subirBalances({
      ruta,
      subir,
      configurado: true,
      existe: async () => false,
    })
    expect(subir).toHaveBeenCalledTimes(2)
    expect(marcas).toEqual([0, 0])
  })
})
