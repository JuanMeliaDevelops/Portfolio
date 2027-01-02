#!/usr/bin/env node
/**
 * Genera las versiones por idioma y los archivos para buscadores y agentes (sin dependencias).
 *
 *   node tools/build-i18n.js
 *
 * Se editan SOLO las páginas en español de la raíz (index.html, about.html, contact.html,
 * terms.html, privacy.html, banelco.html, costube.html, lena-kemna.html, cdh-series.html, perchero.html, metegol.html, aero.html, emails.html) y data/sitio.json. Los textos en inglés viven en los atributos data-en*.
 * El script:
 *   - inserta el JSON-LD de cada página entre <!-- jsonld:start --> y <!-- jsonld:end -->
 *     (reescribe las páginas en español; correrlo dos veces no cambia nada),
 *   - genera en/<página> con el HTML completo en inglés (y el español en data-es*, para el botón ES/EN),
 *   - genera index.md, en/index.md, llms.txt, robots.txt y sitemap.xml desde data/sitio.json.
 * No edites a mano nada de en/, ni los .md, llms.txt, robots.txt o sitemap.xml: se pisan.
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/sitio.json'), 'utf8'));
const S = data.site;
const P = data.person;

const PAGES = [
  { file: 'index.html',      es: '/',           en: '/en/',           kind: 'home' },
  { file: 'about.html',   es: '/about',   en: '/en/about',   kind: 'about',   crumb: { es: 'Sobre mí', en: 'About me' } },
  { file: 'contact.html', es: '/contact', en: '/en/contact', kind: 'contact', crumb: { es: 'Contacto', en: 'Contact' } },
  { file: 'terms.html',   es: '/terms',   en: '/en/terms',   kind: 'legal',   crumb: { es: 'Términos de uso', en: 'Terms of use' } },
  { file: 'privacy.html', es: '/privacy', en: '/en/privacy', kind: 'legal',   crumb: { es: 'Política de privacidad', en: 'Privacy policy' } },
  { file: 'banelco.html', es: '/banelco', en: '/en/banelco', kind: 'case',    crumb: { es: 'Cajero Banelco', en: 'Banelco ATM' }, og: '/assets/img/banelco/og.jpg?v=3' },
  { file: 'costube.html', es: '/costube', en: '/en/costube', kind: 'case',    crumb: { es: 'Costube', en: 'Costube' }, og: '/assets/img/costube/og.jpg' },
  { file: 'lena-kemna.html', es: '/lena-kemna', en: '/en/lena-kemna', kind: 'case', crumb: { es: 'Lena Kemna', en: 'Lena Kemna' }, og: '/assets/img/lena/og.jpg' },
  { file: 'cdh-series.html', unlisted: true, es: '/cdh-series', en: '/en/cdh-series', kind: 'case', crumb: { es: 'Codhino Pro Series', en: 'Codhino Pro Series' }, og: '/assets/img/cdh/og.jpg' },
  { file: 'perchero.html', es: '/perchero', en: '/en/perchero', kind: 'case', crumb: { es: 'Perchero C03', en: 'C03 coat rack' }, og: '/assets/img/perchero/og.jpg' },
  { file: 'metegol.html', es: '/metegol', en: '/en/metegol', kind: 'case', crumb: { es: 'Metegol Platinum', en: 'Metegol Platinum' }, og: '/assets/img/metegol/og.jpg' },
  { file: 'aero.html', es: '/aero', en: '/en/aero', kind: 'case', crumb: { es: 'Aero', en: 'Aero' }, og: '/assets/img/aero/og.jpg' },
  { file: 'emails.html', es: '/emails', en: '/en/emails', kind: 'case', crumb: { es: 'Emails', en: 'Emails' }, og: '/assets/img/emails/og.jpg' },
  // Borradores de la rama design: sin indexar ni listar
  { file: 'aero-2.html', unlisted: true, es: '/aero-2', en: '/en/aero-2', kind: 'case', crumb: { es: 'Aero', en: 'Aero' }, og: '/assets/img/aero-2/og.jpg' },
  { file: 'reloop.html', unlisted: true, es: '/reloop', en: '/en/reloop', kind: 'case', crumb: { es: 'Nike SB · ReLoop', en: 'Nike SB · ReLoop' }, og: '/assets/img/reloop/carta.webp' },
  { file: 'recibidor.html', unlisted: true, es: '/recibidor', en: '/en/recibidor', kind: 'case', crumb: { es: 'Recibidor', en: 'Console table' }, og: '/assets/img/recibidor/card.webp' },
  { file: 'bebedero.html', unlisted: true, es: '/bebedero', en: '/en/bebedero', kind: 'case', crumb: { es: 'Bebedero de plaza', en: 'Park drinking fountain' }, og: '/assets/img/bebedero/card.webp' },
];

const pick = (v, l) => (v && typeof v === 'object' && !Array.isArray(v) ? v[l] ?? v.es : v);
const escAttr = v => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const decode = v => v.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const write = (rel, text, eol = '\n') => {
  const out = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, text.replace(/\r?\n/g, eol));
  console.log('  escrito', rel);
};

/* ---------- JSON-LD ---------- */
function graph(page, lang, title) {
  const L = P[lang], url = S + page[lang], home = S + (lang === 'en' ? '/en/' : '/');
  const person = {
    '@type': 'Person', '@id': S + '/#person', name: P.name, alternateName: P.alternateName,
    url: home, image: S + P.image, jobTitle: L.jobTitle, description: L.summary,
    email: 'mailto:' + P.email,
    address: { '@type': 'PostalAddress', addressLocality: P.city, addressCountry: P.country },
    affiliation: { '@type': 'CollegeOrUniversity', name: P.university },
    knowsAbout: L.knowsAbout, knowsLanguage: ['es', 'en'], sameAs: P.sameAs,
  };
  const business = {
    '@type': ['Organization', 'ProfessionalService'], '@id': S + '/#business',
    name: 'Juani Melia — ' + (lang === 'en' ? 'Product design & web development' : 'Diseño de productos y desarrollo web'),
    url: home, logo: S + '/assets/img/favicon-192.png', image: S + '/assets/hero/og.jpg?v=2',
    description: L.summary + ' ' + L.availability, email: P.email,
    founder: { '@id': S + '/#person' },
    address: { '@type': 'PostalAddress', addressLocality: P.city, addressCountry: P.country },
    areaServed: lang === 'en' ? 'Worldwide (remote)' : 'Todo el mundo (remoto)',
    knowsLanguage: ['es', 'en'], sameAs: P.sameAs,
    contactPoint: {
      '@type': 'ContactPoint', contactType: lang === 'en' ? 'Projects and job offers' : 'Proyectos y propuestas de trabajo',
      email: P.email, url: home + 'contact', availableLanguage: ['Spanish', 'English'],
    },
    hasOfferCatalog: {
      '@type': 'OfferCatalog', name: lang === 'en' ? 'Services' : 'Servicios',
      itemListElement: L.services.map(s => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s, provider: { '@id': S + '/#person' } } })),
    },
  };
  const website = {
    '@type': 'WebSite', '@id': S + '/#website', url: S + '/', name: 'Juani Melia — Portfolio',
    inLanguage: ['es', 'en'], author: { '@id': S + '/#person' }, publisher: { '@id': S + '/#person' },
  };
  const webpage = {
    '@type': { about: 'ProfilePage', contact: 'ContactPage' }[page.kind] ?? 'WebPage', '@id': url + '#webpage', url, name: title,
    inLanguage: lang, isPartOf: { '@id': S + '/#website' },
    about: { '@id': S + '/#person' },
    primaryImageOfPage: { '@type': 'ImageObject', url: S + (page.og ?? '/assets/hero/og.jpg?v=2'), width: 1200, height: 630 },
  };
  const nodes = [person, business, website, webpage];
  if (page.kind === 'about') webpage.mainEntity = { '@id': S + '/#person' };
  if (page.kind === 'contact') webpage.mainEntity = { '@id': S + '/#business' };
  if (page.kind === 'home') {
    webpage.mainEntity = { '@id': S + '/#work' };
    nodes.push({
      '@type': 'ItemList', '@id': S + '/#work', name: lang === 'en' ? 'Selected work' : 'Trabajos',
      numberOfItems: data.projects.length,
      itemListElement: data.projects.map((p, i) => ({
        '@type': 'ListItem', position: i + 1,
        item: {
          '@type': 'CreativeWork', name: pick(p.name, lang), url: p.url, description: pick(p.description, lang),
          genre: pick(p.type, lang), image: S + p.image, creator: { '@id': S + '/#person' },
          ...(p.year ? { dateCreated: String(p.year) } : {}),
          ...(p.tags ? { keywords: pick(p.tags, lang).join(', ') } : {}),
          ...(p.code ? { isBasedOn: p.code } : {}),
        },
      })),
    });
  } else {
    webpage.breadcrumb = { '@id': url + '#breadcrumb' };
    nodes.push({
      '@type': 'BreadcrumbList', '@id': url + '#breadcrumb',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Juani Melia', item: home },
        { '@type': 'ListItem', position: 2, name: page.crumb[lang], item: url },
      ],
    });
  }
  return { '@context': 'https://schema.org', '@graph': nodes };
}
const JSONLD_RE = /(<!-- jsonld:start[^>]*-->)[\s\S]*?(<!-- jsonld:end -->)/;
const withJsonLd = (html, page, lang, title) => {
  if (!JSONLD_RE.test(html)) throw new Error(page.file + ': faltan los marcadores jsonld');
  const json = JSON.stringify(graph(page, lang, title), null, 2).replace(/</g, '\\u003c').replace(/\n/g, '\n  ');
  return html.replace(JSONLD_RE, (_m, a, b) => `${a}\n  <script type="application/ld+json">\n  ${json}\n  </script>\n  ${b}`);
};

/* ---------- Pasar una página a inglés ---------- */
const ATTR = String.raw`\s+[^\s=>/"']+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>"']+))?`;
const TAG_RE = new RegExp(String.raw`<([a-zA-Z][\w-]*)((?:${ATTR})*)\s*(/?)>`, 'g');
const VOID = new Set('area base br col embed hr img input link meta source track wbr'.split(' '));
const attrOf = (attrs, name) => { const m = new RegExp(String.raw`\s${name}="([^"]*)"`).exec(attrs); return m ? m[1] : null; };

function closeOf(s, tag, from) {
  const re = new RegExp(String.raw`<(/?)${tag}\b((?:${ATTR})*)\s*(/?)>`, 'gi');
  re.lastIndex = from;
  let depth = 1, m;
  while ((m = re.exec(s))) {
    if (m[1]) { if (--depth === 0) return m.index; }
    else if (!m[3]) depth++;
  }
  throw new Error('<' + tag + '> sin cerrar');
}

function toEnglish(src, page) {
  const edits = [];   // [start, end, replacement] sobre el texto original
  let m;
  TAG_RE.lastIndex = 0;
  while ((m = TAG_RE.exec(src))) {
    const [whole, tag, attrs] = m;
    if (!/\sdata-en/.test(attrs)) continue;
    const start = m.index, openEnd = start + whole.length;
    let newAttrs = attrs;
    // atributos: data-en-placeholder, -aria-label, -alt, -content, -src, -srcset, -full, -href
    for (const [suffix, attr] of [['placeholder', 'placeholder'], ['aria-label', 'aria-label'], ['alt', 'alt'], ['content', 'content'], ['src', 'src'], ['srcset', 'srcset'], ['full', 'data-full'], ['href', 'href']]) {
      const en = attrOf(attrs, 'data-en-' + suffix);
      if (en === null) continue;
      const orig = attrOf(newAttrs, attr) ?? '';
      newAttrs = new RegExp(String.raw`\s${attr}="`).test(newAttrs)
        ? newAttrs.replace(new RegExp(String.raw`(\s${attr}=")[^"]*"`), `$1${en}"`)
        : newAttrs + ` ${attr}="${en}"`;
      newAttrs += ` data-es-${suffix}="${orig}"`;
    }
    const en = attrOf(attrs, 'data-en');
    if (en !== null && !VOID.has(tag.toLowerCase())) {
      const close = closeOf(src, tag, openEnd);
      const inner = src.slice(openEnd, close);
      newAttrs += ` data-es="${escAttr(inner)}"`;
      edits.push([start, close, `<${tag}${newAttrs}>${decode(en)}`]);
      TAG_RE.lastIndex = close;          // lo de adentro ya queda reemplazado entero
    } else if (newAttrs !== attrs) {
      edits.push([start, openEnd, `<${tag}${newAttrs}${m[3] ? ' /' : ''}>`]);
    }
  }
  let s = src;
  for (const [a, b, rep] of edits.reverse()) s = s.slice(0, a) + rep + s.slice(b);

  const enURL = S + page.en, esURL = S + page.es;
  s = s.replace('<html lang="es">', '<html lang="en">')
       .replace(`<link rel="canonical" href="${esURL}">`, `<link rel="canonical" href="${enURL}">`)
       .replace(`<meta property="og:url" content="${esURL}">`, `<meta property="og:url" content="${enURL}">`)
       .replace('<meta property="og:locale" content="es_AR">', '<meta property="og:locale" content="en_US">')
       .replace('<meta property="og:locale:alternate" content="en_US">', '<meta property="og:locale:alternate" content="es_AR">')
       .replace('href="/index.md"', 'href="/en/index.md"')
       .replace('<input type="hidden" name="lang" value="es">', '<input type="hidden" name="lang" value="en">')
       .replace(/(<button type="button" data-lang="es" aria-pressed=")true"/, '$1false"')
       .replace(/(<button type="button" data-lang="en" aria-pressed=")false"/, '$1true"')
       .replace(/\/cv\/JuanMelia-CV-es\.pdf/g, '/cv/JuanMelia-CV-en.pdf');
  // control: no debería quedar texto en español sin traducir en los elementos marcados
  return s;
}

const titleOf = html => decode(/<title[^>]*>([\s\S]*?)<\/title>/.exec(html)[1].trim());

/* ---------- Versión de CSS y JS ----------
   El hosting cachea /css y /js una semana: sin ?v= un navegador puede quedarse con el
   JS viejo y el HTML nuevo (botones que no responden). El ?v= es un hash del contenido. */
const crypto = require('crypto');
const ver = rel => crypto.createHash('md5').update(fs.readFileSync(path.join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 8);
const ASSET_VER = { '/css/styles.css': ver('css/styles.css'), '/css/laminas.css': ver('css/laminas.css'), '/js/main.js': ver('js/main.js') };
const withVersions = html => html.replace(/(href|src)="(\/css\/styles\.css|\/css\/laminas\.css|\/js\/main\.js)(\?v=[\w]+)?"/g, (m, attr, url) => attr + '="' + url + '?v=' + ASSET_VER[url] + '"');

/* ---------- Páginas ---------- */
console.log('Páginas:');
for (const page of PAGES) {
  const file = path.join(ROOT, page.file);
  const raw = fs.readFileSync(file, 'utf8');
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  let es = withVersions(raw.replace(/\r\n/g, '\n'));
  es = withJsonLd(es, page, 'es', titleOf(es));
  write(page.file, es, eol);

  let en = toEnglish(es, page);
  en = withJsonLd(en, page, 'en', titleOf(en));
  write('en/' + page.file, en, eol);
}

/* ---------- Markdown de la portada (para "Accept: text/markdown") ---------- */
function markdown(lang) {
  const L = P[lang], en = lang === 'en', home = S + (en ? '/en/' : '/');
  const T = en
    ? { site: 'Site', other: 'Español', email: 'Email', base: 'Based in', cv: 'Resume (CV)', profiles: 'Profiles', services: 'Services', featured: 'Featured work', more: 'More projects', open: 'Link', code: 'Code', about: 'About', aboutTxt: 'Product Designer and Creative Technologist, finishing a Bachelor’s in Design at Universidad de Palermo. Outside of work: music, visual art, sports, video games and nature.', more2: 'More about me', contact: 'Contact', contactTxt: 'Write to ' + P.email + ' or use the form at', pages: 'Pages', terms: 'Terms of use', privacy: 'Privacy policy' }
    : { site: 'Sitio', other: 'English', email: 'Email', base: 'Base', cv: 'CV', profiles: 'Perfiles', services: 'Servicios', featured: 'Trabajos destacados', more: 'Más proyectos', open: 'Link', code: 'Código', about: 'Sobre mí', aboutTxt: 'Product Designer y Creative Technologist, terminando la Licenciatura en Diseño en la Universidad de Palermo. Fuera del trabajo: música, arte visual, deportes, videojuegos y naturaleza.', more2: 'Más sobre mí', contact: 'Contacto', contactTxt: 'Escribile a ' + P.email + ' o usá el formulario en', pages: 'Páginas', terms: 'Términos de uso', privacy: 'Política de privacidad' };
  const pre = en ? '/en' : '';
  const lines = [
    `# ${P.name} — ${L.jobTitle}`, '',
    `> ${L.summary} ${L.availability}`, '',
    `- ${T.site}: ${home} (${T.other}: ${S + (en ? '/' : '/en/')})`,
    `- ${T.email}: ${P.email}`,
    `- ${T.base}: ${P.city}, Argentina (${P.timezone})`,
    `- ${T.cv}: ${S + P.cv[lang]}`,
    `- ${T.profiles}: ${P.sameAs.join(' · ')}`, '',
    `## ${T.services}`, '', ...L.services.map(s => `- ${s}`), '',
    `## ${T.featured}`, '',
  ];
  for (const p of data.projects.filter(p => p.featured)) {
    lines.push(`### ${pick(p.name, lang)} — ${pick(p.type, lang)}${p.year ? ' · ' + p.year : ''}`, '', pick(p.description, lang), '',
      `${T.open}: ${p.url}${p.code ? ` · ${T.code}: ${p.code}` : ''}`, '');
  }
  lines.push(`## ${T.more}`, '');
  for (const p of data.projects.filter(p => !p.featured)) lines.push(`- [${pick(p.name, lang)}](${p.url}) — ${pick(p.type, lang)}: ${pick(p.description, lang)}`);
  lines.push('', `## ${T.about}`, '', T.aboutTxt, '', `[${T.more2}](${S + pre}/about)`, '',
    `## ${T.contact}`, '', `${T.contactTxt} ${home}#contact (${S + pre}/contact)`, '',
    `## ${T.pages}`, '', `- [${T.terms}](${S + pre}/terms)`, `- [${T.privacy}](${S + pre}/privacy)`, `- [llms.txt](${S}/llms.txt)`, '');
  return lines.join('\n');
}
console.log('Agentes y buscadores:');
write('index.md', markdown('es'));
write('en/index.md', markdown('en'));

/* ---------- llms.txt ---------- */
const E = P.en;
write('llms.txt', [
  `# ${P.name}`, '',
  `> ${E.summary} Based in ${P.city}, Argentina. ${E.availability} The site is bilingual: Spanish at ${S}/ and English at ${S}/en/.`, '',
  `${P.name} works across product and industrial design, UX/UI and front-end/web development, and has shipped web apps and client websites. Contact: ${P.email}.`, '',
  '## Key pages', '',
  `- [Home (English)](${S}/en/): intro, selected work and contact form`,
  `- [Home (Spanish)](${S}/): same content in Spanish`,
  `- [Home as Markdown](${S}/en/index.md): compact version for agents (Spanish: ${S}/index.md)`,
  `- [About](${S}/en/about): who ${P.name} is, studies and interests`,
  `- [Contact](${S}/en/contact): email, profiles and a link to the contact form (${S}/en/#contact)`,
  `- [Resume / CV (PDF)](${S}${P.cv.en}): in English (Spanish: ${S}${P.cv.es})`, '',
  '## Featured work', '',
  ...data.projects.filter(p => p.featured).map(p => `- [${pick(p.name, 'en')}](${p.url}): ${pick(p.type, 'en')}. ${pick(p.description, 'en')}`), '',
  '## Profiles', '',
  `- [LinkedIn](${P.sameAs[0]})`, `- [GitHub](${P.sameAs[1]})`, `- [Behance](${P.sameAs[2]})`, '',
  '## For agents', '',
  `- [Structured data (JSON)](${S}/data/sitio.json): profile and every project, in Spanish and English`,
  `- [MCP server](${S}/mcp): Streamable HTTP, read-only tools get_profile, list_projects, get_contact_info (card: ${S}/.well-known/mcp/server-card.json)`, '',
  '## Optional', '',
  `- [Terms of use](${S}/en/terms)`, `- [Privacy policy](${S}/en/privacy)`, `- [Sitemap](${S}/sitemap.xml)`, '',
].join('\n'));

/* ---------- robots.txt ---------- */
write('robots.txt', [
  'User-agent: *',
  'Content-Signal: search=yes, ai-input=yes, ai-train=no',
  'Allow: /',
  'Disallow: /correo.php',
  'Disallow: /mail/',
  'Disallow: /tools/',
  '',
  `Sitemap: ${S}/sitemap.xml`,
  '',
].join('\n'));

/* ---------- sitemap.xml ---------- */
// unlisted: página suelta, fuera del home y del sitemap (se manda por link)
const urls = PAGES.filter(p => !p.unlisted).flatMap(p => ['es', 'en'].map(l => [
  '  <url>',
  `    <loc>${S + p[l]}</loc>`,
  `    <lastmod>${data.updated}</lastmod>`,
  `    <xhtml:link rel="alternate" hreflang="es" href="${S + p.es}"/>`,
  `    <xhtml:link rel="alternate" hreflang="en" href="${S + p.en}"/>`,
  `    <xhtml:link rel="alternate" hreflang="x-default" href="${S + p.es}"/>`,
  `    <priority>${p.kind === 'home' ? '1.0' : p.kind === 'about' ? '0.8' : p.kind === 'case' ? '0.7' : p.kind === 'contact' ? '0.6' : '0.3'}</priority>`,
  '  </url>',
].join('\n')));
write('sitemap.xml', [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ...urls, '</urlset>', '',
].join('\n'));
