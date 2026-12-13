/**
 * ==============================================================================
 * Componente: JsonLd.tsx
 * ==============================================================================
 * Descripción:
 *  Inyector de datos estructurados en formato JSON-LD (Schema.org @graph) para
 *  AgenciAlquimia: ProfessionalService (LocalBusiness), OfferCatalog de servicios
 *  y FAQPage de transparencia comercial.
 * ==============================================================================
 */

import { SERVICES_CATALOG, GENERAL_TRANSPARENCY_FAQS } from '@/lib/content/servicios';

export default function JsonLd() {
  const baseUrl = 'https://agencialquimia.com';

  const schemaData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['ProfessionalService', 'LocalBusiness'],
        '@id': `${baseUrl}/#organization`,
        name: 'AgenciAlquimia',
        founder: {
          '@type': 'Person',
          '@id': `${baseUrl}/#founder`,
          name: 'Matías Idiart Viera',
          jobTitle: 'AI Engineer, LLMs, AI Agents & Full-Stack Developer',
          knowsLanguage: ['es', 'gl', 'en'],
          sameAs: [
            'https://www.linkedin.com/in/matias-idiart-viera',
            'https://github.com/KIWIONER',
          ],
        },
        description:
          'Agencia especializada en automatización con Inteligencia Artificial para pymes y negocios locales en Santiago de Compostela, Galicia y toda España.',
        image: `${baseUrl}/assets/images/og-image.jpg`,
        url: baseUrl,
        telephone: '+34604051111',
        email: 'hola@agencialquimia.com',
        priceRange: '€€',
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Santiago de Compostela',
          addressRegion: 'Galicia',
          addressCountry: 'ES',
        },
        areaServed: [
          { '@type': 'City', name: 'Santiago de Compostela' },
          { '@type': 'AdministrativeArea', name: 'A Coruña' },
          { '@type': 'AdministrativeArea', name: 'Galicia' },
          { '@type': 'Country', name: 'España' },
        ],
        openingHoursSpecification: [
          {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'],
            opens: '09:30',
            closes: '13:30',
          },
          {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'],
            opens: '16:00',
            closes: '19:00',
          },
          {
            '@type': 'OpeningHoursSpecification',
            dayOfWeek: ['Friday'],
            opens: '09:30',
            closes: '14:00',
          },
        ],
        sameAs: [
          'https://www.linkedin.com/company/agencialquimia',
          'https://www.linkedin.com/in/matias-idiart-viera',
          'https://github.com/KIWIONER',
        ],
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: 'Servicios de Automatización e IA para Pymes',
          itemListElement: SERVICES_CATALOG.map((service) => ({
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: service.title,
              description: service.summary,
              url: `${baseUrl}/servicios/${service.slug}`,
            },
          })),
        },
      },
      {
        '@type': 'WebSite',
        '@id': `${baseUrl}/#website`,
        url: baseUrl,
        name: 'AgenciAlquimia',
        inLanguage: 'es-ES',
        publisher: {
          '@id': `${baseUrl}/#organization`,
        },
      },
      {
        '@type': 'FAQPage',
        '@id': `${baseUrl}/#faq`,
        mainEntity: GENERAL_TRANSPARENCY_FAQS.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer,
          },
        })),
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(schemaData).replace(/</g, '\\u003c'),
      }}
    />
  );
}
