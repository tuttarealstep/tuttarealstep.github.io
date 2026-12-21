<script setup lang="ts">
defineProps<{
  to: string
  title: string
  post?: boolean
}>()
</script>

<template>
  <NuxtLink
    :to="to"
    class="portfolio-row reveal grid grid-cols-[1fr_auto] items-center gap-3 border-t border-line py-8"
    :class="post ? 'post md:grid-cols-[minmax(170px,20%)_1fr_auto]' : 'md:grid-cols-[30%_1fr_15%_auto]'"
  >
    <slot name="meta" />
    <strong class="text-[clamp(24px,3vw,40px)] tracking-[-0.05em]">{{ title }}</strong>
    <slot />
    <Icon
      :name="post ? 'lucide:arrow-right' : 'lucide:arrow-up-right'"
      size="25"
      class="arrow col-start-2 md:col-auto"
      :class="post ? 'row-start-2 md:row-auto' : 'row-start-1 md:row-auto'"
    />
  </NuxtLink>
</template>

<style scoped>
.portfolio-row {
  position: relative;
  isolation: isolate;
}

@media (prefers-reduced-motion: no-preference) {
  .portfolio-row {
    transition: color 250ms, padding 460ms;
  }

  .portfolio-row::before {
    content: "";
    position: absolute;
    inset: 0 -1.5%;
    z-index: -1;
    background: var(--color-accent);
    clip-path: ellipse(0% 160% at -5% 50%);
    transition: clip-path 600ms cubic-bezier(0.2, 0.75, 0.25, 1);
  }

  .portfolio-row:not(.post) > :not(.arrow) {
    transform: skewY(var(--bend, 0deg));
  }

  strong {
    translate: 0 var(--my, 0px);
    transition: translate 400ms;
  }

  .arrow {
    transition: rotate 500ms, scale 550ms cubic-bezier(0.15, 1.8, 0.4, 1);
  }

  .portfolio-row:is(:hover, :focus-visible) {
    color: var(--color-paper);
    padding-inline: 1.5%;
    transition-delay: 90ms, 0s;

    &::before { clip-path: ellipse(145% 300% at -5% 50%); }
    & .arrow { rotate: 45deg; scale: 1.55; }
    &.post .arrow { rotate: -35deg; }
  }
}

@media (hover: none) {
  .portfolio-row:hover:not(:focus-visible) {
    padding-inline: 0;
    color: inherit;

    &::before { display: none; }
    & .arrow { rotate: none; scale: none; }
  }
}
</style>
