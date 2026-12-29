# stefanovalenzano.info

The personal website of [Stefano Valenzano](https://stefanovalenzano.info) (tuttarealstep). *Code is art.*

- The painting on the home page follows my GitHub activity and the calendar. It also sets the colours and effects of the site. [How it works](https://stefanovalenzano.info/blog/ai-generated-painting/)
- Ten fish swim on every page, each with its own neural network running in the browser. [What they learn](https://stefanovalenzano.info/blog/neural-fish/)
- Every page also exists as Markdown, with `llms.txt` and an RSS feed.

Built with Nuxt 4, Nuxt Content and Tailwind CSS. The site is static and runs on GitHub Pages.

## Contents

- [Getting started](#getting-started)
- [Project structure](#project-structure)
- [Writing](#writing)
- [The painting](#the-painting)
- [The fish](#the-fish)
- [Look and motion](#look-and-motion)
- [Metadata and Markdown](#metadata-and-markdown)
- [Deployment](#deployment)

## Getting started

You need Node.js 24 or later. Nuxt Content uses the SQLite built into Node.

```sh
npm ci
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm run generate` | Builds the static site in `.output/public`. The first build downloads the fonts |
| `npm run lint` | Checks the code style. `npm run lint:fix` fixes what it can |
| `npm run typecheck` | Checks the types of the site and the scripts |
| `npm test` | Runs the tests |

The deployment runs lint, typecheck, tests and generate, so run them before pushing.

## Project structure

| Path | Contents |
| --- | --- |
| `content/` | Home page data, pages and articles |
| `app/` | Pages, components, styles and the data of the paintings |
| `modules/articles/` | The interactive parts of the articles, one folder per article |
| `modules/fish/` | The fish: simulation, drawing and the monitor used in the article |
| `modules/build-images.ts` | AVIF versions and the social image, made during the build |
| `scripts/painting/` | The code that plans, paints and reviews a painting |
| `server/` | RSS, sitemap, search index and Markdown version of the home page |
| `tests/` | Tests for the fish, the painting and the search |

## Writing

- **Home page:** edit the name, introduction and projects in `content/index.yml`.
- **Page:** `content/name.md` becomes `/name`. It needs a `title` and a `description`.
- **Article:** `content/blog/slug.md` becomes `/blog/slug`. The newest comes first.

```md
---
title: Title
description: One or two sentences, also used in search results and link previews.
date: '2026-12-21'
tags: [ai, creative-coding]
---

The article starts here. The title is already on the page.
```

Two more fields are optional:

- `interactive: true` shows a label in the list of articles.
- `image`, with `src` and `alt`, replaces the current painting in link previews.

The schemas are in `content.config.ts`.

### Interactive articles

1. Create a component in a folder with the slug of the article, for example `modules/articles/runtime/my-article/WaveDemo.vue`. The folder is not part of the name, so two articles can't use the same component name.
2. Write `::wave-demo` followed by `::` where it should appear. Props go in braces: `::wave-demo{speed="2"}`.
3. Add `interactive: true` to the article.

Images go in `public/articles/my-article/`. The fish are in `modules/fish/` because the whole site uses them.

There is nothing to register, and only the articles that use a component load its code. If it works only in the browser, wrap it in `<ClientOnly>` as `modules/fish/runtime/FishMonitorEmbed.vue` does.

### Search and related articles

`BlogSearch.vue` downloads `/search.json` the first time someone uses the search. The logic is in `app/utils/searchPosts.ts`. `RelatedPosts.vue` shows the two articles closest by date.

## The painting

One step writes the scene, a second one paints it and a third reviews the result. A rejected painting is repainted once. All the models run through [OpenRouter](https://openrouter.ai).

To paint locally, copy `.env.example` to `.env` and add your `OPENROUTER_API_KEY`.

Private activity needs a fine-grained personal token with access to all repositories and only the "Metadata: read" permission. It cannot read the code. It is `ACTIVITY_TOKEN`, a secret in the workflow and a line of `.env` locally. If it is missing or GitHub refuses it, the painting follows public activity only. From private repositories come the kind, number and time of the events, and the languages. Their releases and creation are left out, and `state.json` never contains the ids of their events.

| Command | What it does | Cost |
| --- | --- | --- |
| `npm run paint` | Shows today's plan | Free |
| `npm run paint -- --date 2026-12-25` | Shows the plan for a date | Free |
| `npm run paint -- --preview` | Paints a trial in `output/` from the last active day on GitHub | Paid |
| `npm run paint -- --preview --date 2026-12-25` | Paints a trial for a date, without activity | Paid |
| `npm run paint -- --publish` | Updates the painting of the site, if today needs one | Paid |
| `npm run paint:examples -- christmas` | Repaints the named examples, or all of them without names | Paid |

### How it is made

The files in `scripts/painting/`, in the order they are used:

1. `calendar.ts` chooses the holiday, technique, moon phase, colours and view, and proposes three places. Add dates and places here.
2. `github.ts` reads the events, and `activity.ts` turns them into things to paint. Each kind of activity has a list of subjects and each language a material. Repository names never reach the models.
3. `plan.ts` decides whether today needs a new painting and picks its subject. It remembers the last eight in `state.json` to avoid repeating itself.
4. `direction.ts` holds the prompt, where the model also chooses one of the places, and checks the answer before the image is paid for.
5. `review.ts` checks the finished painting. The model that describes it also chooses the colour and the effects of the site, and `style.ts` takes the exact shade from the image. First a model describes it without knowing what was asked, then the description is compared with the request. The title, the caption, the alternative text and the crop on phones (`focus`) come from here.
6. `createPainting.ts` puts the steps together and converts the image to WebP.

The models are in `models.json`. `byDate` can change them for a single day.

### Where it goes

The current painting is `public/painting.webp`, with its data in `app/art.json`. Each published one also leaves a copy in `public/gallery/` and an entry in `app/data/gallery.json`, with its number in the collection.

Any painting can be opened on the home page with its own style, for example `/?preview=2026-12-21`. The examples have names: `earth`, `perseids`, `halloween` and `christmas`.

## The fish

`modules/fish/runtime/flock.ts` holds the two versions that learn from a target, and `evolution.ts` the one that evolves in a Web Worker. `useFishSimulation.ts` runs them on the page.

The numbers in the article come from a script with fixed seeds:

```sh
node scripts/fish-experiment.ts learning
node scripts/fish-experiment.ts evolution
```

The second one takes about a minute.

## Look and motion

**Colours.** In `app/assets/style/main.css` each `light-dark()` pair sets a light and a dark colour. In components use the Tailwind classes `text-accent`, `bg-paper`, `text-ink` and `border-line`.

To add a palette, extend `colorsPalette` in `app/shared/atmosphere.ts` and add its `[data-palette]` selector to the CSS and its hue to `scripts/painting/style.ts`. To add an effect, extend `effectNames` in the same file and draw it in `AmbientEffects.vue`.

**Effects.** They start after the page has loaded and follow the system's reduced motion setting. With reduced motion, the still painting and its label remain. A click on either turns the painting around and shows its back (`PaintingBack.vue`).

| File | Effect |
| --- | --- |
| `PaintingSurface.vue`, `createRippleEffect.ts` | Ripples on the painting. WebGL draws only while a wave is moving |
| `PaintingContours.vue` | Lines beside the painting. They stop when off screen |
| `AmbientEffects.vue` | Particles such as snow or stars |
| `PointerFlow.vue`, `pointer/flow.ts` | Pointer trail and click rings, softer on the blog |

## Metadata and Markdown

`usePageSeo.ts` writes the canonical link, social metadata, structured data and the link to the Markdown version of each page. The site address defaults to `https://stefanovalenzano.info`. Set `NUXT_PUBLIC_SITE_ORIGIN` before `npm run generate` to change it.

The build also writes `robots.txt`, `sitemap.xml`, `rss.xml`, `llms.txt`, `llms-full.txt` and the `raw/` folder.

## Deployment

- `pages.yml` checks, builds and publishes every push to `master`.
- `painting.yml` paints in the evening when there is new GitHub activity, and after midnight for holidays. Then it publishes the site.

Before the first deployment:

1. In **Settings → Pages**, choose **GitHub Actions** as the source.
2. In **Settings → Secrets and variables → Actions**, add `OPENROUTER_API_KEY`.
