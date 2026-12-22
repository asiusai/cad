/** SEO metadata, Open Graph / Twitter cards, JSON-LD, robots.txt, and sitemap.xml for cad.asius.ai. */
import type { Project } from './projects.ts'

export const SITE_ORIGIN = 'https://cad.asius.ai'
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/assets/og.png`

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const escapeXml = (value: string) =>
  escapeHtml(value).replace(/'/g, '&apos;')

const serializeJsonLd = (data: Record<string, unknown>) =>
  JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')

const encodeId = (id: string) => id.split('/').map(encodeURIComponent).join('/')

const KIND_LABELS: Record<NonNullable<Project['kind']>, string> = {
  pcb: 'PCB',
  assembly: '3D assembly',
  part: '3D CAD part',
  component: '3D component',
  harness: 'car harness',
}

function projectDescription(project: Project) {
  const kind = KIND_LABELS[project.kind || 'part']
  const fileNames = new Set((project.files || []).map((file) => file.name))
  const extras: string[] = []
  if (!project.document) extras.push('interactive 3D model')
  if (fileNames.has('schematic.svg')) extras.push('schematic')
  if (fileNames.has('placement.svg')) extras.push('PCB placement map')
  if (project.document) extras.push('bill of materials')
  const detail = extras.length ? ` Includes ${extras.join(', ')}.` : ''
  return `Open-source ${kind} for Asius v0 (${project.id}).${detail} View and export in your browser at cad.asius.ai.`
}

function headMeta(options: {
  title: string
  description: string
  canonicalUrl: string
  imageUrl: string
  imageWidth: number
  imageHeight: number
  imageAlt: string
  jsonLd: Record<string, unknown>
}) {
  const t = escapeHtml(options.title)
  const d = escapeHtml(options.description)
  const u = escapeHtml(options.canonicalUrl)
  const img = escapeHtml(options.imageUrl)
  const alt = escapeHtml(options.imageAlt)
  return [
    `<title>${t}</title>`,
    `<meta name="description" content="${d}">`,
    `<link rel="canonical" href="${u}">`,
    `<meta property="og:site_name" content="Asius CAD">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${t}">`,
    `<meta property="og:description" content="${d}">`,
    `<meta property="og:url" content="${u}">`,
    `<meta property="og:image" content="${img}">`,
    `<meta property="og:image:type" content="image/png">`,
    `<meta property="og:image:width" content="${options.imageWidth}">`,
    `<meta property="og:image:height" content="${options.imageHeight}">`,
    `<meta property="og:image:alt" content="${alt}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:site" content="@asius_ai">`,
    `<meta name="twitter:title" content="${t}">`,
    `<meta name="twitter:description" content="${d}">`,
    `<meta name="twitter:image" content="${img}">`,
    `<meta name="twitter:image:alt" content="${alt}">`,
    `<script type="application/ld+json">${serializeJsonLd(options.jsonLd)}</script>`,
  ].join('')
}

function organizationSchema() {
  return {
    '@type': 'Organization',
    '@id': 'https://asius.ai/#organization',
    name: 'Asius',
    url: 'https://asius.ai',
    sameAs: ['https://github.com/asiusai/cad', 'https://x.com/asius_ai'],
  }
}

export function renderHomeHtml(projects: Project[], homeRevision: string) {
  const title = 'Asius CAD - Open schematics, PCB placements, and 3D models'
  const description = `Open-source hardware for Asius v0: ${projects.length} interactive 3D CAD models, PCB schematics, component placements, and car harness files in your browser.`
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE_ORIGIN}/#website`,
        name: 'Asius CAD',
        url: `${SITE_ORIGIN}/`,
        publisher: organizationSchema(),
      },
      {
        '@type': 'CollectionPage',
        name: title,
        description,
        url: `${SITE_ORIGIN}/`,
        isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
        numberOfItems: projects.length,
      },
    ],
  }
  const meta = headMeta({
    title,
    description,
    canonicalUrl: `${SITE_ORIGIN}/`,
    imageUrl: DEFAULT_OG_IMAGE,
    imageWidth: 1200,
    imageHeight: 630,
    imageAlt: 'Asius CAD: open schematics, PCB placements, and 3D models for Asius v0.',
    jsonLd,
  })
  const links = projects
    .map((project) => `<li><a href="/${encodeId(project.id)}">${escapeHtml(project.id)}</a></li>`)
    .join('')
  return (
    `<!doctype html><html lang="en"><head>` +
    `<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#1b1d21">` +
    `${meta}` +
    `<link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">` +
    `</head><body>` +
    `<noscript><main><h1>Asius CAD</h1><p>${escapeHtml(description)}</p><ul>${links}</ul></main></noscript>` +
    `<script type="module" src="/home.js?v=${escapeHtml(homeRevision)}"></script>` +
    `</body></html>`
  )
}

export function renderProjectHtml(project: Project, viewerRevision: string) {
  const encodedPath = encodeId(project.id)
  const canonicalUrl = `${SITE_ORIGIN}/${encodedPath}`
  const title = `${project.id} - Asius CAD`
  const description = projectDescription(project)
  const isPngThumb = !project.document && Boolean(project.thumbnail?.includes('.png'))
  const imageUrl = isPngThumb ? `${SITE_ORIGIN}${project.thumbnail}` : DEFAULT_OG_IMAGE
  const imageWidth = isPngThumb ? 640 : 1200
  const imageHeight = isPngThumb ? 480 : 630
  const imageAlt = `Asius CAD ${KIND_LABELS[project.kind || 'part']}: ${project.id}`
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'TechArticle',
        headline: project.id,
        description,
        url: canonicalUrl,
        image: imageUrl,
        mainEntityOfPage: { '@type': 'WebPage', '@id': canonicalUrl },
        publisher: organizationSchema(),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Asius CAD', item: `${SITE_ORIGIN}/` },
          { '@type': 'ListItem', position: 2, name: project.id, item: canonicalUrl },
        ],
      },
    ],
  }
  const meta = headMeta({
    title,
    description,
    canonicalUrl,
    imageUrl,
    imageWidth,
    imageHeight,
    imageAlt,
    jsonLd,
  })
  const fileLinks = (project.files || [])
    .map((file) => `<li><a href="${escapeHtml(file.url)}">${escapeHtml(file.name)}</a></li>`)
    .join('')
  return (
    `<!doctype html><html lang="en"><head>` +
    `<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#1b1d21">` +
    `${meta}` +
    `<link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">` +
    `</head><body>` +
    `<noscript><main><p><a href="/">Asius CAD</a></p><h1>${escapeHtml(project.id)}</h1><p>${escapeHtml(description)}</p>${fileLinks ? `<ul>${fileLinks}</ul>` : ''}</main></noscript>` +
    `<script type="module" src="/site.js?v=${escapeHtml(viewerRevision)}"></script>` +
    `</body></html>`
  )
}

export function renderRobotsTxt() {
  return `User-agent: *\nAllow: /\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`
}

export function renderSitemapXml(projects: Project[]) {
  const urls = [
    `${SITE_ORIGIN}/`,
    ...projects.map((project) => `${SITE_ORIGIN}/${encodeId(project.id)}`),
  ]
  const body = urls.map((url) => `  <url><loc>${escapeXml(url)}</loc></url>`).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`
}
