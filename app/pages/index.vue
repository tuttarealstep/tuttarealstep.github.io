<script setup lang="ts">
if (import.meta.prerender) {
  const pages = await queryCollection('pages').select('path').all()
  prerenderRoutes(pages.map(page => page.path))
}

const { data: home } = await useAsyncData('home', () => queryCollection('home').first())
if (!home.value) throw createError({ statusCode: 404, statusMessage: 'Home not found' })

usePageSeo(home.value)

const { data: posts } = await useBlogPosts()
</script>

<template>
  <div v-if="home">
    <PaintingHero :name="home.name" />
    <section
      id="projects"
      class="mx-auto w-[85%] max-w-6xl py-15 md:py-25"
    >
      <small class="font-mono text-xs font-normal tracking-[0.11em] text-accent uppercase">01 / Selected work</small>
      <KineticText
        as="h1"
        :text="home.name"
      />
      <p class="mb-15 max-w-[650px] text-[clamp(18px,2vw,24px)] leading-[1.6]">
        {{ home.description }}
      </p>
      <PortfolioRow
        v-for="project in home.projects"
        :key="project.url"
        :to="project.url"
        :title="project.name"
      >
        <span class="max-md:col-start-1">{{ project.description }}</span>
        <small class="font-mono text-xs font-normal tracking-[0.11em] uppercase max-md:col-start-1">{{ project.language }}</small>
      </PortfolioRow>
    </section>
    <section class="mx-auto w-[85%] max-w-6xl py-15 md:py-25">
      <small class="font-mono text-xs font-normal tracking-[0.11em] text-accent uppercase">02 / Blog</small>
      <KineticText
        as="h2"
        text="Field notes"
      />
      <BlogPosts :posts="posts ?? []" />
    </section>
  </div>
</template>
