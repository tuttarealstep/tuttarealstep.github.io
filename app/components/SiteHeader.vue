<script setup lang="ts">
const route = useRoute()
// The first segment also covers articles and the trailing slash added by static hosting.
const activeLink = computed(() => '/' + route.path.split('/')[1])

const links = [
  { to: '/', label: 'Home' },
  { to: '/blog', label: 'Blog' },
]
</script>

<template>
  <header class="mx-[4.4%] flex h-20 items-center justify-between text-[13px] font-[650] md:h-24 md:text-[15px]">
    <NuxtLink
      to="/"
      aria-label="Stefano Valenzano home"
      class="magnetic text-[28px] font-extrabold tracking-[-0.09em] md:text-[36px]"
    >
      SV<span class="text-accent">.</span>
    </NuxtLink>
    <nav
      aria-label="Main"
      class="absolute left-1/2 flex -translate-x-1/2 items-center gap-6 md:gap-10"
    >
      <NuxtLink
        v-for="link in links"
        :key="link.to"
        :to="link.to"
        class="magnetic relative"
        :aria-current="activeLink === link.to ? 'location' : 'false'"
      >
        <span
          v-if="activeLink === link.to"
          class="absolute top-1/2 -left-2.5 size-1.5 -translate-y-1/2 rounded-full bg-accent"
        />
        {{ link.label }}
      </NuxtLink>
    </nav>
    <div class="flex items-center gap-0.5 sm:gap-4">
      <ColorModeToggle />
      <a
        href="https://x.com/tuttarealstep"
        class="magnetic hidden items-center gap-1 sm:flex"
      >
        X <Icon
          name="lucide:arrow-up-right"
          size="20"
        />
      </a>
      <a
        href="https://github.com/tuttarealstep"
        class="magnetic hidden items-center gap-1 sm:flex"
      >
        GitHub <Icon
          name="lucide:arrow-up-right"
          size="20"
        />
      </a>
    </div>
  </header>
</template>
