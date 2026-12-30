import Database from 'better-sqlite3'
import { HeadObjectCommand } from '@aws-sdk/client-s3'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { getR2Config, isR2BackupConfigured } from '../config.js'
import { downloadDatabaseBackupFromR2 } from './downloadDatabaseBackupFromR2.js'
import { createR2Client } from './r2Client.js'
import { uploadFileToR2 } from './uploadDatabaseBackupToR2.js'

// Clave propia: nunca debe coincidir con la del respaldo de CAFCI.
export const BALANCES_OBJECT_KEY = 'cnv-balances/db.sqlite.gz'

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..')

export function rutaBalances() {
  return resolve(
    raiz,
    process.env.CNV_BALANCES_DB_PATH || 'storage/cnv-balances/db.sqlite',
  )
}

async function existeRespaldo() {
  try {
    await createR2Client().send(
      new HeadObjectCommand({
        Bucket: getR2Config().bucket,
        Key: BALANCES_OBJECT_KEY,
      }),
    )
    return true
  } catch (error) {
    if (error?.$metadata?.httpStatusCode === 404) return false
    throw error
  }
}

export function descargarBalances() {
  return downloadDatabaseBackupFromR2({
    destinationPath: rutaBalances(),
    objectKey: BALANCES_OBJECT_KEY,
  })
}

export async function subirBalances({
  ruta = rutaBalances(),
  existe = existeRespaldo,
  subir = uploadFileToR2,
  configurado = isR2BackupConfigured(),
} = {}) {
  if (!configurado) {
    console.log('[balances] R2 no configurado, se omite el respaldo')
    return false
  }
  if (!existsSync(ruta)) throw new Error(`No existe la base ${ruta}`)

  const db = new Database(ruta, { readonly: true })
  const temporal = mkdtempSync(join(tmpdir(), 'cnv-balances-'))
  try {
    const reconstruida = db
      .prepare("SELECT 1 FROM meta WHERE clave = 'reconstruida'")
      .get()
    // Una base reconstruida perdió los XML: no debe pisar un respaldo completo.
    if (reconstruida && (await existe())) {
      console.warn(
        '[balances] Base reconstruida: se conserva el respaldo de R2',
      )
      return false
    }
    const copia = join(temporal, 'db.sqlite')
    await db.backup(copia)
    // La marca vale solo para esta base: el respaldo pasa a ser la referencia.
    const respaldo = new Database(copia)
    respaldo.prepare("DELETE FROM meta WHERE clave = 'reconstruida'").run()
    respaldo.close()
    return await subir({
      filePath: copia,
      objectKey: BALANCES_OBJECT_KEY,
      metadata: { source: 'cnv-balances' },
    })
  } finally {
    db.close()
    rmSync(temporal, { recursive: true, force: true })
  }
}
