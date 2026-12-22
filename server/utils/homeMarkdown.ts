import type { H3Event } from 'h3'
import { queryCollection } from '@nuxt/content/server'
import art from '../../app/art.json'

export async function homeMarkdown(event: H3Event) {
  const home = await queryCollection(event, 'home').first()
  if (!home) throw createError({ statusCode: 404, statusMessage: 'Home not found' })
  const { siteUrl } = useRuntimeConfig(event).public

  return [
    '# ' + home.title,
    home.description,
    `[Portfolio](${siteUrl}) · [GitHub](https://github.com/tuttarealstep) · [X](https://x.com/tuttarealstep)`,
    `## Current painting: ${art.title} · ${art.date}`,
    `![${art.alt}](${siteUrl}painting.webp)`,
    art.note,
    '## Selected projects',
    home.projects.map(project =>
      `- [${project.name}](${project.url}) (${project.language}) - ${project.description}`,
    ).join('\n'),
  ].join('\n\n')
}
