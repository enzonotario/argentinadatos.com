import { describe, expect, it } from 'vitest'
import {
  mapCaucionesPayload,
  mapTermToTitulo,
  pickCaucionQuote,
} from '../../apps/worker/src/iol/mapCaucionBook.js'

describe('pickCaucionQuote', () => {
  it('elige la mejor punta colocadora', () => {
    expect(
      pickCaucionQuote([
        {
          bid: { rate: 19, amount: 4_780_514_224 },
          ask: { rate: 19.1, amount: 145_117 },
        },
        {
          bid: { rate: 18, amount: 10_001_000_000 },
          ask: { rate: 19.9, amount: 424_124_708 },
        },
        { bid: { rate: 0, amount: 0 }, ask: { rate: 20, amount: 100 } },
      ]),
    ).toEqual({ tasa: 19, monto: 4_780_514_224, lado: 'bid' })
  })

  it('si no hay colocadora, usa la mejor tomadora', () => {
    expect(
      pickCaucionQuote([
        { bid: { rate: 0, amount: 0 }, ask: { rate: 1.6, amount: 145_055 } },
        { bid: { rate: 0, amount: 0 }, ask: { rate: 1.599, amount: 35_101 } },
      ]),
    ).toEqual({ tasa: 1.599, monto: 35_101, lado: 'ask' })
  })

  it('omite un book vacío', () => {
    expect(pickCaucionQuote([])).toBeNull()
    expect(pickCaucionQuote(null)).toBeNull()
  })

  it('descarta la punta USD al 100%', () => {
    expect(
      pickCaucionQuote(
        [{ bid: { rate: 0, amount: 0 }, ask: { rate: 100, amount: 1596 } }],
        'usd',
      ),
    ).toBeNull()
  })
})

describe('mapCaucionesPayload', () => {
  it('arma titulos por moneda sin mezclar plazos vacíos', () => {
    const quotes = new Map([
      [
        1,
        [
          {
            bid: { rate: 19, amount: 1000 },
            ask: { rate: 19.1, amount: 10 },
          },
        ],
      ],
      [4, []],
      [
        40,
        [
          {
            bid: { rate: 0.4, amount: 50 },
            ask: { rate: 0.5, amount: 80 },
          },
        ],
      ],
    ])

    expect(
      mapCaucionesPayload(
        {
          ARS: [
            { term_id: 1, term_days: 1, due_date: '2026-12-18T00:00:00' },
            { term_id: 4, term_days: 4, due_date: '2026-12-21T00:00:00' },
          ],
          USD: [{ term_id: 40, term_days: 1, due_date: '2026-12-18T00:00:00' }],
        },
        quotes,
      ),
    ).toEqual({
      titulos: [
        {
          plazo: 1,
          montoContado: 1000,
          tasaPromedio: 19,
          fechaVencimiento: '2026-12-18T00:00:00',
          moneda: 'ars',
        },
        {
          plazo: 1,
          montoContado: 50,
          tasaPromedio: 0.4,
          fechaVencimiento: '2026-12-18T00:00:00',
          moneda: 'usd',
        },
      ],
    })
  })

  it('no publica un plazo sin vencimiento', () => {
    expect(
      mapTermToTitulo(
        { term_days: 1 },
        [{ bid: { rate: 19, amount: 1 }, ask: { rate: 20, amount: 1 } }],
        'ars',
      ),
    ).toBeNull()
  })
})
