/**
 * Coordinates for stations that appear in SMN observation feeds but are
 * missing from the official station catalog (estaciones.txt).
 *
 * Lookup is by slugEstacion() form. Used only when catalog matching fails;
 * a catalog hit always wins.
 *
 * @type {Record<string, { provincia: string, lat: number, lon: number }>}
 */
export const COORDENADAS_MANUALES = {
  // OACI EGYP / WMO 88889
  'mount-pleasant-airport-islas-malvinas': {
    provincia: 'Tierra del Fuego',
    lat: -51.8228,
    lon: -58.4472,
  },
  cipolletti: {
    provincia: 'Río Negro',
    lat: -38.9333,
    lon: -67.9833,
  },
  'rio-colorado': {
    provincia: 'Río Negro',
    lat: -38.9833,
    lon: -64.0833,
  },
  // Santa Fe city; distinct from SAUCE VIEJO AERO in the catalog.
  'santa-fe': {
    provincia: 'Santa Fe',
    lat: -31.6333,
    lon: -60.7,
  },
}
