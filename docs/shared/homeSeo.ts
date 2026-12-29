import { SITE_URL } from './site'

export type HomeMetaTag =
  { name: string; content: string } | { property: string; content: string }

export type JsonLdValue =
  string | number | boolean | JsonLdValue[] | { [key: string]: JsonLdValue }

export interface JsonLdBlock {
  '@context': 'https://schema.org'
  '@type': string
  [key: string]: JsonLdValue
}

export interface HomeSeo {
  title: string
  canonical: string
  meta: HomeMetaTag[]
  jsonLd: JsonLdBlock[]
}

export const homeSeo: HomeSeo = {
  title: 'ArgentinaDatos',
  canonical: `${SITE_URL}/`,
  meta: [
    {
      name: 'description',
      content:
        'API pública de datos de Argentina: cotizaciones, finanzas, congreso y más. JSON sin autenticación.',
    },
    {
      name: 'keywords',
      content:
        'ArgentinaDatos api, argentina datos api, cotizaciones argentina, finanzas argentina api, diputados api, open data argentina',
    },
    {
      property: 'og:title',
      content: 'ArgentinaDatos — API pública de datos de Argentina',
    },
    {
      property: 'og:description',
      content:
        'API para obtener información actualizada sobre diferentes datos de Argentina.',
    },
    { property: 'og:url', content: `${SITE_URL}/` },
    { property: 'og:site_name', content: 'ArgentinaDatos.com' },
    { property: 'og:type', content: 'website' },
    { property: 'og:locale', content: 'es_AR' },
    { property: 'og:image', content: `${SITE_URL}/assets/og.png` },
  ],
  jsonLd: [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'ArgentinaDatos',
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Any',
      description:
        'API pública de datos de Argentina: cotizaciones, finanzas, congreso y series abiertas en JSON sin autenticación.',
      url: 'https://argentinadatos.com',
      keywords:
        'ArgentinaDatos api, cotizaciones argentina, finanzas argentina api, open data argentina',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
      author: {
        '@type': 'Person',
        name: 'Enzo Notario',
        url: 'https://enzonotario.me',
      },
      sameAs: [
        'https://github.com/enzonotario/argentinadatos.com',
        'https://twitter.com/enzonotario_',
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'ArgentinaDatos',
      url: 'https://argentinadatos.com',
      logo: 'https://argentinadatos.com/assets/logo.webp',
      email: 'hi@enzonotario.me',
      sameAs: ['https://github.com/enzonotario/argentinadatos.com'],
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        email: 'hi@enzonotario.me',
        availableLanguage: ['Spanish', 'es-AR'],
      },
      address: {
        '@type': 'PostalAddress',
        addressCountry: 'AR',
        addressLocality: 'Argentina',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Dataset',
      name: 'Datos abiertos de ArgentinaDatos',
      alternateName: ['ArgentinaDatos API', 'argentinadatos'],
      description:
        'Series públicas de Argentina servidas por ArgentinaDatos: cotizaciones, finanzas, congreso y otros indicadores en JSON, sin autenticación.',
      url: 'https://argentinadatos.com/',
      identifier: 'https://api.argentinadatos.com/',
      isAccessibleForFree: true,
      inLanguage: 'es-AR',
      license: 'https://argentinadatos.com/docs/uso.html',
      creator: {
        '@type': 'Organization',
        name: 'ArgentinaDatos',
        url: 'https://argentinadatos.com',
        email: 'hi@enzonotario.me',
      },
      publisher: {
        '@type': 'Organization',
        name: 'ArgentinaDatos',
        url: 'https://argentinadatos.com',
        logo: 'https://argentinadatos.com/assets/logo.webp',
      },
      keywords: [
        'Argentina',
        'datos abiertos',
        'cotizaciones',
        'finanzas',
        'congreso',
      ],
      spatialCoverage: {
        '@type': 'Place',
        name: 'Argentina',
      },
      distribution: [
        {
          '@type': 'DataDownload',
          name: 'API JSON',
          encodingFormat: 'application/json',
          contentUrl: 'https://api.argentinadatos.com/',
        },
      ],
    },
  ],
}
