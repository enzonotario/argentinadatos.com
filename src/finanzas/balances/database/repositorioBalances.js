import Database from 'better-sqlite3'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'

const MIGRACIONES = [
  `
  CREATE TABLE meta (clave TEXT PRIMARY KEY, valor TEXT);
  CREATE TABLE entidades (
    cuit TEXT PRIMARY KEY,
    nombre TEXT NOT NULL,
    categoria TEXT,
    estado TEXT
  );
  CREATE TABLE presentaciones (
    id INTEGER PRIMARY KEY,
    cuit TEXT NOT NULL REFERENCES entidades(cuit),
    guid TEXT,
    fecha_publicacion TEXT,
    formulario TEXT NOT NULL,
    tipo TEXT,
    periodicidad TEXT,
    fecha_cierre TEXT,
    fecha_desde TEXT,
    fecha_hasta TEXT,
    moneda TEXT,
    unidad TEXT,
    norma TEXT,
    extras TEXT NOT NULL DEFAULT '{}',
    xml BLOB,
    procesamiento TEXT NOT NULL DEFAULT 'pendiente',
    error TEXT
  );
  CREATE INDEX presentaciones_cuit ON presentaciones (cuit, fecha_cierre);
  CREATE TABLE cuentas (
    presentacion_id INTEGER NOT NULL REFERENCES presentaciones(id) ON DELETE CASCADE,
    orden INTEGER NOT NULL,
    codigo TEXT NOT NULL,
    rubro TEXT,
    monto TEXT,
    PRIMARY KEY (presentacion_id, orden)
  ) WITHOUT ROWID;
  `,
]

export function rutaBaseBalances() {
  return resolve(
    process.env.CNV_BALANCES_DB_PATH || 'storage/cnv-balances/db.sqlite',
  )
}

export class RepositorioBalances {
  constructor(ruta = rutaBaseBalances()) {
    if (ruta !== ':memory:') mkdirSync(dirname(ruta), { recursive: true })
    this.db = new Database(ruta)
    this.db.pragma('journal_mode = WAL')
    this.db.pragma('foreign_keys = ON')

    const version = this.db.pragma('user_version', { simple: true })
    MIGRACIONES.slice(version).forEach((sql, i) => {
      this.db.transaction(() => {
        this.db.exec(sql)
        this.db.pragma(`user_version = ${version + i + 1}`)
      })()
    })
  }

  cerrar() {
    this.db.close()
  }

  fijarMeta(clave, valor) {
    this.db
      .prepare('INSERT OR REPLACE INTO meta (clave, valor) VALUES (?, ?)')
      .run(clave, String(valor))
  }

  /** Las empresas que dejan de figurar en la CNV se conservan. */
  guardarEntidades(entidades) {
    const consulta = this.db.prepare(`
      INSERT INTO entidades (cuit, nombre, categoria, estado)
      VALUES (@cuit, @nombre, @categoria, @estado)
      ON CONFLICT (cuit) DO UPDATE SET
        nombre = excluded.nombre,
        categoria = COALESCE(excluded.categoria, categoria),
        estado = COALESCE(excluded.estado, estado)
    `)
    this.db.transaction(() => {
      for (const entidad of entidades) {
        consulta.run({ categoria: null, estado: null, ...entidad })
      }
    })()
  }

  registrarListado(cuit, presentaciones) {
    const consulta = this.db.prepare(`
      INSERT INTO presentaciones
        (id, cuit, guid, fecha_publicacion, formulario, tipo, periodicidad, fecha_cierre, norma)
      VALUES
        (@id, @cuit, @guid, @fechaPublicacion, @formulario, @tipo, @periodicidad, @fechaCierre, @norma)
      ON CONFLICT (id) DO NOTHING
    `)
    this.db.transaction(() => {
      for (const presentacion of presentaciones) {
        consulta.run({ ...presentacion, cuit })
      }
    })()
  }

  pendientes() {
    return this.db
      .prepare(
        "SELECT id, cuit, guid FROM presentaciones WHERE procesamiento <> 'ok' ORDER BY id DESC",
      )
      .all()
  }

  /** Lo que informa la ficha tiene prioridad; el listado completa lo que falta. */
  guardarPresentacion(id, datos, xml = null) {
    this.db.transaction(() => {
      this.db
        .prepare(
          `UPDATE presentaciones SET
            tipo = COALESCE(@tipo, tipo),
            periodicidad = COALESCE(@periodicidad, periodicidad),
            fecha_cierre = COALESCE(@fechaCierre, fecha_cierre, @fechaHasta),
            fecha_desde = @fechaDesde,
            fecha_hasta = @fechaHasta,
            moneda = @moneda,
            unidad = @unidad,
            norma = COALESCE(@norma, norma),
            extras = @extras,
            xml = COALESCE(@xml, xml),
            procesamiento = 'ok',
            error = NULL
          WHERE id = @id`,
        )
        .run({
          id,
          tipo: datos.tipo,
          periodicidad: datos.periodicidad,
          fechaCierre: datos.fechaCierre,
          fechaDesde: datos.fechaDesde,
          fechaHasta: datos.fechaHasta,
          moneda: datos.moneda,
          unidad: datos.unidad,
          norma: datos.norma,
          extras: JSON.stringify(datos.extras),
          xml: xml && gzipSync(xml),
        })
      this.db.prepare('DELETE FROM cuentas WHERE presentacion_id = ?').run(id)
      const cuenta = this.db.prepare(
        'INSERT INTO cuentas (presentacion_id, orden, codigo, rubro, monto) VALUES (?, ?, ?, ?, ?)',
      )
      datos.cuentas.forEach((c, orden) =>
        cuenta.run(id, orden, c.codigo, c.rubro, c.monto),
      )
    })()
  }

  marcarError(id, mensaje) {
    this.db
      .prepare(
        "UPDATE presentaciones SET procesamiento = 'error', error = ? WHERE id = ?",
      )
      .run(String(mensaje).slice(0, 500), id)
  }

  idsProcesados() {
    return new Set(
      this.db
        .prepare("SELECT id FROM presentaciones WHERE procesamiento = 'ok'")
        .pluck()
        .all(),
    )
  }

  idsConXml() {
    return this.db
      .prepare('SELECT id FROM presentaciones WHERE xml IS NOT NULL')
      .pluck()
      .all()
  }

  leerXml(id) {
    const xml = this.db
      .prepare('SELECT xml FROM presentaciones WHERE id = ?')
      .pluck()
      .get(id)
    return xml ? gunzipSync(xml).toString('utf8') : null
  }

  entidadesConPresentaciones() {
    return this.db
      .prepare(
        `SELECT * FROM entidades WHERE cuit IN
          (SELECT cuit FROM presentaciones WHERE procesamiento = 'ok')
        ORDER BY cuit`,
      )
      .all()
  }

  presentacionesDe(cuit) {
    const cuentas = this.db.prepare(
      'SELECT codigo, rubro, monto FROM cuentas WHERE presentacion_id = ? ORDER BY orden',
    )
    return this.db
      .prepare(
        `SELECT id, guid, fecha_publicacion AS fechaPublicacion, formulario, tipo,
          periodicidad, fecha_cierre AS fechaCierre, fecha_desde AS fechaDesde,
          fecha_hasta AS fechaHasta, moneda, unidad, norma, extras
        FROM presentaciones WHERE cuit = ? AND procesamiento = 'ok'`,
      )
      .all(cuit)
      .map(fila => ({
        ...fila,
        extras: JSON.parse(fila.extras),
        cuentas: cuentas.all(fila.id),
      }))
  }
}
