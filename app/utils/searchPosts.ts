export interface SearchSection {
  id: string
  title: string
  content: string
}

export interface SearchResult {
  path: string
  excerpt: string
}

const EXCERPT_LENGTH = 140

function fold(text: string) {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

// Cuts about EXCERPT_LENGTH characters around `at`, without splitting words.
function excerptAround(text: string, at: number) {
  let start = Math.max(0, at - 40)
  let end = Math.min(text.length, start + EXCERPT_LENGTH)
  if (start > 0 && text[start - 1] !== ' ') {
    const space = text.indexOf(' ', start)
    start = space === -1 || space > at ? start : space + 1
  }
  if (end < text.length && text[end] !== ' ') {
    const space = text.lastIndexOf(' ', end)
    end = space > at ? space : end
  }
  return (start > 0 ? '... ' : '') + text.slice(start, end).trim() + (end < text.length ? ' ...' : '')
}

export function searchPosts(sections: SearchSection[], query: string): SearchResult[] {
  const words = [...new Set(fold(query).split(/\s+/).filter(Boolean))]
  if (!words.length) return []

  const articles = new Map<string, SearchSection[]>()
  for (const section of sections) {
    const path = section.id.split('#')[0]!
    articles.set(path, [...articles.get(path) ?? [], section])
  }

  const results: SearchResult[] = []
  for (const [path, parts] of articles) {
    const texts = parts.map(part => fold(`${part.title} ${part.content}`))
    if (!words.every(word => texts.some(text => text.includes(word)))) continue

    const scores = texts.map(text => words.filter(word => text.includes(word)).length)
    const best = parts[scores.indexOf(Math.max(...scores))]!
    // Folding keeps string length for NFC text, so indexes match the original.
    const content = best.content.normalize('NFC').replace(/\s+/g, ' ').trim()
    const folded = fold(content)
    const hits = words.map(word => folded.indexOf(word)).filter(index => index !== -1)
    results.push({ path, excerpt: excerptAround(content, hits.length ? Math.min(...hits) : 0) })
  }
  return results
}
