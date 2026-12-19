export function normalizarNombre(texto) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[º°]/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
}

export const ALIAS_PROVINCIA = {
  'ciudad autonoma de buenos aires': '02',
  'buenos aires': '06',
  catamarca: '10',
  cordoba: '14',
  corrientes: '18',
  chaco: '22',
  chubut: '26',
  'entre rios': '30',
  formosa: '34',
  jujuy: '38',
  'la pampa': '42',
  'la rioja': '46',
  mendoza: '50',
  misiones: '54',
  neuquen: '58',
  'rio negro': '62',
  salta: '66',
  'san juan': '70',
  'san luis': '74',
  'santa cruz': '78',
  'santa fe': '82',
  'santiago del estero': '86',
  tucuman: '90',
  'tierra del fuego antartida e islas del atlantico sur': '94',
}

// PDF labels that differ from current Georef names.
export const ALIAS_DEPARTAMENTO = {
  '46|coronel felipe varela': 'general felipe varela',
  '46|general angel v penaloza': 'angel vicente penaloza',
  '46|general juan f quiroga': 'general juan facundo quiroga',
  '46|general ocampo': 'general ortiz de ocampo',
  '74|la capital': 'juan martin de pueyrredon',
  '86|juan f ibarra': 'juan felipe ibarra',
  '90|juan b alberdi': 'juan bautista alberdi',
}

export function resolverProvinciaId(texto) {
  const clave = normalizarNombre(texto)
  if (ALIAS_PROVINCIA[clave]) return ALIAS_PROVINCIA[clave]

  for (const [nombre, id] of Object.entries(ALIAS_PROVINCIA)) {
    if (clave.includes(nombre)) return id
  }

  return null
}

export function resolverNombreDepartamento(provinciaId, nombrePdf) {
  const clave = `${provinciaId}|${normalizarNombre(nombrePdf)}`
  return ALIAS_DEPARTAMENTO[clave] || normalizarNombre(nombrePdf)
}
