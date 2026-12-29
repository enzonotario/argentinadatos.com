import { describe, expect, it } from 'vitest'
import {
  URL_TU_PLAZO_FIJO_HOMEBANKING,
  enriquecerPlazoFijoConTuPlazoFijo,
  entidadUsaExtraccionPropiaPlazoFijo,
  extraerTuPlazoFijoHomebanking,
  parsearTasasHomebankingTuPlazoFijo,
} from '@/finanzas/tasas/plazo-fijo/extraccion/extraerTuPlazoFijo.js'

const HTML_V2_TASAS = `
<script>
window.V2_TASAS = {
  moneda: "pesos",
  esUva: false,
  inflacion: 2.1,
  plazoInicial: 30,
  montoInicial: 1000000,
  bancos: [
    {"slug":"rebanking","nombre":"Reba","ini":"RE","tipo":"Digital","tr":"down","t":{"30":24,"60":23,"90":23,"365":23}},
    {"slug":"banco-galicia","nombre":"Banco Galicia","ini":"GA","tipo":"Privado","tr":"down","t":{"30":17.75,"60":16,"90":17,"365":20.5}},
    {"slug":"brubank","nombre":"Brubank","ini":"BR","tipo":"Digital","tr":"down","t":{"30":17,"60":16.5,"90":15.5,"365":13.5}},
    {"slug":"banco-meridian","nombre":"Banco Meridian","ini":"ME","tipo":"Digital","tr":"down","t":{"30":22.5,"60":26,"90":24.5}}
  ]
};
</script>
`

describe('entidadUsaExtraccionPropiaPlazoFijo', () => {
  it('marca entidades con extractor propio (incluye Cocos, Masventas y Del Sol)', () => {
    expect(entidadUsaExtraccionPropiaPlazoFijo('Cocos')).toBe(true)
    expect(entidadUsaExtraccionPropiaPlazoFijo('UALA')).toBe(true)
    expect(entidadUsaExtraccionPropiaPlazoFijo('BANCO MASVENTAS S.A.')).toBe(
      true,
    )
    expect(entidadUsaExtraccionPropiaPlazoFijo('BANCO DEL SOL S.A.')).toBe(true)
    expect(entidadUsaExtraccionPropiaPlazoFijo('Banco Galicia')).toBe(false)
  })
})

describe('enriquecerPlazoFijoConTuPlazoFijo', () => {
  it.each([
    ['BANCO DE COMERCIO S.A.', 'Banco de Comercio'],
    ['BANCO BICA S.A.', 'Banco Bica'],
    ['BANCO CMF S.A.', 'Banco CMF'],
    ['BANCO COMAFI SOCIEDAD ANONIMA', 'Banco Comafi'],
    ['BANCO DEL CHUBUT S.A.', 'Banco del Chubut'],
    ['BANCO DINO S.A.', 'Banco Dino'],
    ['BANCO JULIO SOCIEDAD ANONIMA', 'Banco Julio'],
    ['BANCO MARIVA S.A.', 'Banco Mariva'],
    ['BANCO PATAGONIA S.A.', 'Banco Patagonia'],
    ['BANCO PROVINCIA DE TIERRA DEL FUEGO', 'Banco Tierra del Fuego'],
    ['BIBANK S.A.', 'Bibank'],
    ['CRÉDITO REGIONAL COMPAÑÍA FINANCIERA S.A.U.', 'Crédito Regional'],
    ['BANCO DE GALICIA Y BUENOS AIRES S.A.U.', 'Banco Galicia'],
    ['BANCO SANTANDER ARGENTINA SOCIEDAD ANONIMA', 'Santander'],
  ])('une %s con %s sin duplicar la entidad', (entidadBcra, nombre) => {
    const item = {
      entidad: entidadBcra,
      logo: 'https://www.bcra.gob.ar/logo.png',
      tnaClientes: 0.24,
      tnaNoClientes: 0.24,
      enlace: 'https://banco.example/',
    }
    const tramo = plazo => ({
      montoMinimo: null,
      montoMaximo: null,
      plazoMinDias: plazo,
      plazoMaxDias: plazo,
      tna: 0.24,
    })

    const resultado = enriquecerPlazoFijoConTuPlazoFijo(
      [item],
      [
        {
          entidad: nombre,
          logo: 'https://www.tuplazofijo.com.ar/logo.png',
          enlace: 'https://www.tuplazofijo.com.ar/',
          tasas: [tramo(30), tramo(60)],
        },
      ],
    )

    expect(resultado).toEqual([{ ...item, tasas: [tramo(60)] }])
  })

  it('agrega entidades de TuPlazoFijo que el BCRA no informa', () => {
    const resultado = enriquecerPlazoFijoConTuPlazoFijo(
      [{ entidad: 'BANCO DE COMERCIO S.A.', tnaClientes: 0.24 }],
      [
        {
          entidad: 'Banco Piano',
          logo: null,
          enlace: null,
          tasas: [{ plazoMinDias: 30, plazoMaxDias: 30, tna: 0.175 }],
        },
      ],
    )

    expect(resultado.map(item => item.entidad)).toEqual([
      'BANCO DE COMERCIO S.A.',
      'Banco Piano',
    ])
  })

  it('no agrega Cocos desde TuPlazoFijo si ya hay extracción propia', () => {
    const items = [
      {
        entidad: 'Cocos',
        logo: 'https://api.argentinadatos.com/static/logos/cocos.png',
        tnaClientes: 0.24,
        tnaNoClientes: 0.24,
        enlace: 'https://cocos.capital/',
        tasas: [
          {
            montoMinimo: null,
            montoMaximo: null,
            plazoMinDias: 30,
            plazoMaxDias: 30,
            tna: 0.24,
          },
        ],
      },
    ]
    const registrosTuPlazoFijo = [
      {
        entidad: 'Cocos',
        logo: 'https://www.tuplazofijo.com.ar/img/bancos/cocos-round-65x65.png',
        enlace: 'https://www.tuplazofijo.com.ar/plazos-fijos/bancos/cocos/',
        tasas: [
          {
            montoMinimo: null,
            montoMaximo: null,
            plazoMinDias: 30,
            plazoMaxDias: 30,
            tna: 0.24,
          },
          {
            montoMinimo: null,
            montoMaximo: null,
            plazoMinDias: 60,
            plazoMaxDias: 60,
            tna: 0.245,
          },
        ],
      },
    ]

    const resultado = enriquecerPlazoFijoConTuPlazoFijo(
      items,
      registrosTuPlazoFijo,
    )
    const cocos = resultado.filter(item => item.entidad === 'Cocos')

    expect(cocos).toHaveLength(1)
    expect(cocos[0].enlace).toBe('https://cocos.capital/')
  })

  it('no appendea Cocos solo desde TuPlazoFijo', () => {
    const resultado = enriquecerPlazoFijoConTuPlazoFijo(
      [],
      [
        {
          entidad: 'Cocos',
          logo: 'https://www.tuplazofijo.com.ar/img/bancos/cocos-round-65x65.png',
          enlace: 'https://www.tuplazofijo.com.ar/plazos-fijos/bancos/cocos/',
          tasas: [
            {
              montoMinimo: null,
              montoMaximo: null,
              plazoMinDias: 30,
              plazoMaxDias: 30,
              tna: 0.24,
            },
          ],
        },
      ],
    )

    expect(resultado.find(item => item.entidad === 'Cocos')).toBeUndefined()
  })
})

describe('parsearTasasHomebankingTuPlazoFijo', () => {
  it('parsea window.V2_TASAS con tasas por plazo', () => {
    const registros = parsearTasasHomebankingTuPlazoFijo(HTML_V2_TASAS)

    expect(registros).toHaveLength(4)

    const galicia = registros.find(
      registro => registro.entidad === 'Banco Galicia',
    )
    const meridian = registros.find(
      registro => registro.entidad === 'Banco Meridian',
    )
    const brubank = registros.find(registro => registro.entidad === 'Brubank')

    expect(galicia.tasas).toEqual([
      {
        montoMinimo: null,
        montoMaximo: null,
        plazoMinDias: 30,
        plazoMaxDias: 30,
        tna: 0.1775,
      },
      {
        montoMinimo: null,
        montoMaximo: null,
        plazoMinDias: 60,
        plazoMaxDias: 60,
        tna: 0.16,
      },
      {
        montoMinimo: null,
        montoMaximo: null,
        plazoMinDias: 90,
        plazoMaxDias: 90,
        tna: 0.17,
      },
      {
        montoMinimo: null,
        montoMaximo: null,
        plazoMinDias: 365,
        plazoMaxDias: 365,
        tna: 0.205,
      },
    ])
    expect(meridian.tasas.map(tramo => tramo.plazoMinDias)).toEqual([
      30, 60, 90,
    ])
    expect(brubank.enlace).toBe(
      'https://www.tuplazofijo.com.ar/plazos-fijos/bancos/brubank/',
    )
    expect(brubank.logo).toBe(
      'https://www.tuplazofijo.com.ar/img/bancos/brubank-round-65x65.png',
    )
  })

  it('devuelve vacío si no hay V2_TASAS', () => {
    expect(parsearTasasHomebankingTuPlazoFijo('<html></html>')).toEqual([])
    expect(parsearTasasHomebankingTuPlazoFijo('')).toEqual([])
    expect(parsearTasasHomebankingTuPlazoFijo(null)).toEqual([])
  })
})

describe('extraerTuPlazoFijoHomebanking', () => {
  it('extrae tasas por banco y plazo desde TuPlazoFijo homebanking', async () => {
    expect(URL_TU_PLAZO_FIJO_HOMEBANKING).toBe(
      'https://www.tuplazofijo.com.ar/plazos-fijos/tasas/homebanking/',
    )

    const registros = await extraerTuPlazoFijoHomebanking()

    expect(registros.length).toBeGreaterThan(10)

    for (const registro of registros) {
      expect(typeof registro.entidad).toBe('string')
      expect(registro.entidad).not.toBe('')
      expect(Array.isArray(registro.tasas)).toBe(true)
      expect(registro.tasas.length).toBeGreaterThan(0)

      for (const tramo of registro.tasas) {
        expect(typeof tramo.tna).toBe('number')
        expect(tramo.tna).toBeGreaterThan(0)
        expect(tramo.tna).toBeLessThan(1)
        expect(tramo.plazoMinDias).toBe(tramo.plazoMaxDias)
      }
    }

    const galicia = registros.find(
      registro => registro.entidad === 'Banco Galicia',
    )
    const reba = registros.find(registro => registro.entidad === 'Reba')
    const brubank = registros.find(registro => registro.entidad === 'Brubank')

    expect(galicia).toBeDefined()
    expect(reba).toBeDefined()
    expect(brubank).toBeDefined()

    expect(
      galicia.tasas.some(tramo => tramo.plazoMinDias === 60 && tramo.tna > 0),
    ).toBe(true)
    expect(
      galicia.tasas.some(tramo => tramo.plazoMinDias === 365 && tramo.tna > 0),
    ).toBe(true)
    expect(reba.tasas.some(tramo => tramo.plazoMinDias === 30)).toBe(true)
    expect(brubank.enlace).toMatch(/^https:\/\//)
    expect(brubank.logo).toMatch(/^https:\/\//)
  }, 30000)
})
