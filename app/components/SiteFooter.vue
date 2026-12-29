<template>
  <footer class="mx-[4.4%] flex h-24 flex-wrap items-center justify-between border-t border-line pr-10 text-[13px] font-[650] md:text-[15px]">
    <a
      href="https://github.com/tuttarealstep"
      class="magnetic inline-flex items-center gap-1 sm:hidden"
    >
      GitHub <Icon name="lucide:arrow-up-right" />
    </a>
    <span class="max-sm:order-4 max-sm:basis-full">© Stefano Valenzano · tuttarealstep</span>
    <NuxtLink
      to="/about"
      class="magnetic"
    >
      About
    </NuxtLink>
    <NuxtLink
      to="/privacy"
      class="magnetic max-sm:order-5"
    >
      Privacy
    </NuxtLink>
    <a
      href="https://x.com/tuttarealstep"
      class="magnetic inline-flex items-center gap-1"
    >
      X <Icon name="lucide:arrow-up-right" />
    </a>
    <a
      href="mailto:valenzano.stefano99@gmail.com"
      class="magnetic inline-flex items-center gap-1"
    >
      Get in touch <Icon name="lucide:arrow-up-right" />
    </a>
  </footer>
</template>
