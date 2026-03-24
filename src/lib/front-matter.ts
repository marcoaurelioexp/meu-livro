import 'server-only'

export interface TitlePageData {
  title: string
  subtitle?: string
  author?: string
  publisher?: string
  year: number
  city?: string
  edition?: string
}

export function generateTitlePage(book: {
  title: string
  config: string
}): TitlePageData {
  let config: Record<string, unknown> = {}
  try {
    config = JSON.parse(book.config) as Record<string, unknown>
  } catch {
    // invalid JSON — use empty config
  }

  // Read metadata from config.abnt (where AbntSettings saves them)
  const abnt = (config.abnt ?? {}) as Record<string, unknown>

  return {
    title: book.title,
    subtitle: (abnt.subtitle as string) || undefined,
    author: (abnt.author as string) || undefined,
    publisher: (abnt.publisher as string) || 'Edicao do Autor',
    year: new Date().getFullYear(),
    city: (abnt.city as string) || undefined,
    edition: (abnt.edition as string) || '1. ed.',
  }
}

export function generateCatalogCard(titlePage: TitlePageData): string {
  return [
    `${titlePage.author ?? 'Autor'}.`,
    `${titlePage.title}${titlePage.subtitle ? ` : ${titlePage.subtitle}` : ''} / ${titlePage.author ?? 'Autor'}. \u2013 ${titlePage.edition ?? '1. ed.'} \u2013 ${titlePage.city ?? 'S.l.'} : ${titlePage.publisher}, ${titlePage.year}.`,
    'ISBN: [a preencher]',
    'CDU: [a preencher]',
  ].join('\n\n')
}
