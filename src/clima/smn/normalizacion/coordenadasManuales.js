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
  // Forecast names: CORONEL_PRINGLES_AERO, EL_TREBOL, SANTA_TERESITA_AERO,
  // SAN_CARLOS_(MZA), SAN_MIGUEL (Observatorio San Miguel).
  'coronel-pringles': {
    provincia: 'Buenos Aires',
    lat: -37.9667,
    lon: -61.3333,
  },
  'el-trebol': {
    provincia: 'Santa Fe',
    lat: -32.2,
    lon: -61.7,
  },
  'santa-teresita': {
    provincia: 'Buenos Aires',
    lat: -36.5425,
    lon: -56.7217,
  },
  'san-carlos-mza': {
    provincia: 'Mendoza',
    lat: -33.7742,
    lon: -69.0461,
  },
  'san-miguel': {
    provincia: 'Buenos Aires',
    lat: -34.55,
    lon: -58.7333,
  },
}
