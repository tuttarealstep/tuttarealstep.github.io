<template>
  <svg
    class="fold pointer-events-none absolute right-0 bottom-0"
    viewBox="0 0 100 100"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient
        id="curl"
        gradientUnits="userSpaceOnUse"
        x1="11"
        y1="11"
        x2="50"
        y2="50"
      >
        <stop stop-color="var(--edge)" />
        <stop
          offset=".18"
          stop-color="var(--shade)"
        />
        <stop
          offset=".52"
          stop-color="var(--color-paper)"
        />
        <stop
          offset=".76"
          stop-color="var(--shade)"
        />
        <stop
          offset=".96"
          stop-color="var(--edge)"
        />
        <stop
          offset="1"
          stop-color="var(--color-paper)"
        />
      </linearGradient>
    </defs>
    <path
      d="M0 100 Q29 74 28 31 Q66 36 100 0 L0 100Z"
      fill="url(#curl)"
      stroke="var(--shade)"
      stroke-width=".6"
    />
  </svg>
</template>

<style scoped>
.fold {
  --shade: color-mix(in srgb, var(--color-paper), var(--color-ink) 15%);
  --edge: color-mix(in srgb, var(--color-paper), var(--color-ink) 32%);
  width: var(--lift-x);
  height: var(--lift-y);
  transition: width var(--turn), height var(--turn);
  filter: drop-shadow(-2px -3px 4px #0004);
}

.fold path { transition: d var(--turn); }
:global(.fish-controls:not(.expanded) .fold path) {
  d: path("M0 100 Q22 57 13 14 Q55 24 100 0 L0 100Z");
}
</style>
