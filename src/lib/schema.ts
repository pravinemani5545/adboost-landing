// Schema.org JSON-LD builders. Keep page frontmatter clean and consistent.
// All take an absolute `base` (from siteBase(Astro.site)).

const ORG_ID = (base: string) => `${base}/#org`;
// The organisation named in place, as the blog template's publisher is: a page read on its own
// gets no name or logo from a bare @id.
const orgInline = (base: string) => ({
  '@type': 'Organization',
  '@id': ORG_ID(base),
  name: 'AdBoost Health',
  url: `${base}/`,
  logo: { '@type': 'ImageObject', url: `${base}/logos/adboost-mark.png` },
});

export function organizationNode(base: string) {
  return {
    // Also a ProfessionalService (a LocalBusiness subtype) so the Toronto NAP
    // anchors a local/knowledge-panel entity, not just a generic Organization.
    '@type': ['Organization', 'ProfessionalService'],
    '@id': ORG_ID(base),
    name: 'AdBoost Health',
    url: `${base}/`,
    // AdBoost, the company: emitted on the home page of www.adboost.media (adboost-media src/lib/schema.ts).
    parentOrganization: { '@type': 'Organization', '@id': 'https://www.adboost.media/#adboost', name: 'AdBoost', url: 'https://www.adboost.media/' },
    logo: { '@type': 'ImageObject', url: `${base}/logos/adboost-mark.png`, width: 332, height: 379 },
    email: 'hello@adboost.health',
    description: 'Growth marketing built exclusively for health, telehealth, GLP-1, supplement & wellness brands.',
    address: { '@type': 'PostalAddress', addressLocality: 'Toronto', addressCountry: 'CA' },
    areaServed: 'US',
    founder: [
      { '@type': 'Person', name: 'Amir Salihovic', sameAs: ['https://www.linkedin.com/in/amir-salihovic-7b2844157/'] },
      { '@type': 'Person', name: 'Pira Ahilan', sameAs: ['https://www.linkedin.com/in/piraahilan/', 'https://www.youtube.com/@piraahilan'] },
    ],
    knowsAbout: ['health marketing', 'telehealth advertising', 'GLP-1 advertising compliance', 'paid media', 'CAC optimization'],
    sameAs: [
      'https://www.linkedin.com/company/adboosthealth/',
      'https://share.google/jcPw0NY1bzWFdGCqV',
      'https://clutch.co/profile/adboost-health',
      'https://www.instagram.com/adboost.health/',
    ],
  };
}

export function breadcrumb(base: string, items: { label: string; href?: string }[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.label,
      ...(it.href ? { item: `${base}${it.href}` } : {}),
    })),
  };
}

export function faqPage(qa: { q: string; a: string }[]) {
  return {
    '@type': 'FAQPage',
    mainEntity: qa.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  };
}

export function serviceNode(base: string, opts: { name: string; description: string; path: string; area?: string }) {
  return {
    '@type': 'Service',
    name: opts.name,
    description: opts.description,
    url: `${base}${opts.path}`,
    serviceType: opts.name,
    provider: {
      '@id': ORG_ID(base),
      '@type': 'Organization',
      name: 'AdBoost Health',
      url: `${base}/`,
      logo: { '@type': 'ImageObject', url: `${base}/logos/adboost-mark.png`, width: 332, height: 379 },
    },
    areaServed: opts.area ?? 'US',
    audience: { '@type': 'Audience', audienceType: 'Health, telehealth, supplement and wellness brands' },
  };
}

export function definedTerm(base: string, opts: { term: string; description: string; path: string }) {
  return {
    '@type': 'DefinedTerm',
    name: opts.term,
    description: opts.description,
    url: `${base}${opts.path}`,
    inDefinedTermSet: {
      '@type': 'DefinedTermSet',
      name: 'AdBoost Health - Health & Performance Marketing Glossary',
      url: `${base}/glossary/`,
    },
  };
}

export function articleNode(base: string, opts: {
  headline: string; description?: string; path: string; datePublished: string; dateModified?: string;
  author?: string; authorPath?: string; authorIsOrg?: boolean; image?: string;
}) {
  return {
    '@type': 'Article',
    headline: opts.headline,
    description: opts.description,
    url: `${base}${opts.path}`,
    mainEntityOfPage: `${base}${opts.path}`,
    datePublished: opts.datePublished,
    dateModified: opts.dateModified ?? opts.datePublished,
    // authorIsOrg: YMYL policy pages with no approved visible byline credit the
    // Organization, not a hidden Person (health plan O1, N2, N3).
    author: opts.authorIsOrg ? orgInline(base) : {
      '@type': 'Person',
      name: opts.author ?? 'Amir Salihovic',
      ...(opts.authorPath ? { url: `${base}${opts.authorPath}` } : {}),
    },
    publisher: orgInline(base),
    ...(opts.image ? { image: opts.image.startsWith('http') ? opts.image : `${base}${opts.image}` } : {}),
  };
}

export function personNode(base: string, opts: {
  name: string; jobTitle: string; path: string; bio: string; image?: string; sameAs?: string[];
}) {
  const frag = opts.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  return {
    '@type': 'Person',
    '@id': `${base}${opts.path}#${frag}`,
    name: opts.name,
    jobTitle: opts.jobTitle,
    url: `${base}${opts.path}`,
    description: opts.bio,
    worksFor: { '@id': ORG_ID(base) },
    ...(opts.image ? { image: `${base}${opts.image}` } : {}),
    ...(opts.sameAs && opts.sameAs.length ? { sameAs: opts.sameAs } : {}),
  };
}
