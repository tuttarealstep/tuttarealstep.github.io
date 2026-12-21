<script setup lang="ts">
import type { VisualEffect } from '~/shared/atmosphere'

const props = defineProps<{ layers: VisualEffect[] }>()

const durationByEffect: Record<VisualEffect['type'], number> = {
  stars: 5,
  snow: 13,
  fireflies: 7,
  meteors: 9,
  leaves: 12,
  petals: 12,
  rain: 1.6,
  bubbles: 11,
  embers: 8,
}

const fallingEffects = new Set<VisualEffect['type']>(['snow', 'petals', 'leaves', 'rain'])
const risingEffects = new Set<VisualEffect['type']>(['bubbles', 'embers'])

function startingTop(effect: VisualEffect, particle: number, layer: number) {
  if (fallingEffects.has(effect.type)) return '-3%'
  if (risingEffects.has(effect.type)) return '103%'
  return `${(particle * 67 + layer * 11) % 100}%`
}

/** Every flake has its own size, speed and sway. The big ones look closer, so they fall faster. */
function flakeStyle(particle: number, duration: number) {
  const closeness = ((particle * 0.618) % 1) ** 2
  const variation = (particle * 0.414) % 1
  const fall = duration * (1.35 - closeness * 0.6 + variation * 0.3)
  return {
    '--size': `${4 + closeness * 13}px`,
    '--drift': `${-50 + variation * 130}px`,
    '--sway': `${8 + variation * 26}px`,
    '--turn': `${30 + variation * 90}deg`,
    'opacity': 0.6 + variation * 0.4,
    'animationDuration': `${fall}s, ${3 + variation * 4}s`,
  }
}

function particleStyle(effect: VisualEffect, particle: number, layer: number) {
  const duration = durationByEffect[effect.type] * (0.85 + (particle % 5) * 0.08) / Math.max(effect.speed, 0.1)
  const start = (particle * 0.618 + layer * 0.29) % 1

  return {
    'left': `${(particle * 37 + layer * 17) % 100}%`,
    'top': startingTop(effect, particle, layer),
    'animationDuration': `${duration}s`,
    'animationDelay': `${-duration * start}s`,
    '--particle-scale': 0.7 + (particle % 4) * 0.2,
    ...(effect.type === 'snow' && flakeStyle(particle, duration)),
  }
}
</script>

<template>
  <div
    v-for="(effect, layer) in props.layers"
    :key="effect.type"
    class="weather fixed pointer-events-none inset-0 overflow-hidden"
    :class="effect.type"
    :style="{ opacity: effect.intensity }"
    aria-hidden="true"
  >
    <i
      v-for="particle in Math.round(36 * effect.density)"
      :key="particle"
      :style="particleStyle(effect, particle, layer)"
    />
  </div>
</template>

<style scoped>
.weather i {
  position: absolute;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--color-accent);
  animation: twinkle 5s infinite;
  scale: var(--particle-scale);
}

.stars i, .fireflies i { animation-direction: alternate; }

.stars i {
  width: 7px;
  height: 7px;
  clip-path: polygon(50% 0, 60% 40%, 100% 50%, 60% 60%, 50% 100%, 40% 60%, 0 50%, 40% 40%);
}

/* Three shapes: small round flakes, crystals and soft ones out of focus. */
.snow i {
  --flake: light-dark(color-mix(in srgb, var(--color-accent) 50%, white), color-mix(in srgb, var(--color-accent) 25%, white));

  width: calc(var(--size) * 0.55);
  height: calc(var(--size) * 0.55);
  scale: 1;
  background: var(--flake);
  animation-name: drift, sway;
  animation-timing-function: linear, ease-in-out;
  animation-direction: normal, alternate;
}

.snow i:is(:nth-child(4n + 1), :nth-child(4n + 2)) {
  width: calc(var(--size) + 7px);
  height: calc(var(--size) + 7px);
  border-radius: 0;
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='1.6' stroke-linecap='round'%3E%3Cg id='a'%3E%3Cpath id='b' d='M12 12V2M9 3.5l3 3 3-3'/%3E%3Cuse href='%23b' transform='rotate(60 12 12)'/%3E%3Cuse href='%23b' transform='rotate(120 12 12)'/%3E%3C/g%3E%3Cuse href='%23a' transform='rotate(180 12 12)'/%3E%3C/svg%3E") center / contain no-repeat;
}

.snow i:nth-child(5n) {
  filter: blur(1.5px);
}

.snow + .stars i {
  background: #e6a739;
}

.fireflies i {
  animation-name: float;
  box-shadow: 0 0 7px var(--color-accent);
}

.meteors i {
  width: 88px;
  height: 1.5px;
  background: linear-gradient(90deg, transparent, var(--color-accent));
  animation-name: meteor;
}

.leaves i,
.petals i {
  width: 12px;
  height: 7px;
  border-radius: 95% 0 95% 0;
  opacity: 0.46;
  animation-name: fall;
}

.petals i {
  border-radius: 100% 20% 65% 40%;
  background: #df7597;
}

.leaves i:nth-child(odd) {
  background: #cf722b;
}

.rain i {
  width: 1px;
  height: 26px;
  border-radius: 0;
  background: linear-gradient(transparent, var(--color-accent));
  opacity: 0.5;
  animation-name: pour;
  animation-timing-function: linear;
}

.bubbles i {
  width: 9px;
  height: 9px;
  border: 1px solid var(--color-accent);
  background: none;
  animation-name: rise;
}

.embers i {
  width: 3px;
  height: 3px;
  background: #ff8a3c;
  box-shadow: 0 0 6px #ff8a3c;
  animation-name: rise;
}

@keyframes pour {
  to { transform: translate3d(-24px, 110vh, 0); }
}

@keyframes rise {
  0% { transform: translate3d(0, 0, 0); opacity: 0; }
  12% { opacity: 0.7; }
  50% { transform: translate3d(26px, -52vh, 0); }
  100% { transform: translate3d(-8px, -108vh, 0); opacity: 0; }
}

@keyframes twinkle {
  from { opacity: 0; scale: calc(var(--particle-scale) * 0.4); }
  to { opacity: 0.9; scale: calc(var(--particle-scale) * 1.2); }
}

@keyframes drift {
  to { translate: var(--drift) 108vh; }
}

@keyframes sway {
  from { transform: translateX(calc(-1 * var(--sway))) rotate(calc(-1 * var(--turn))); }
  to { transform: translateX(var(--sway)) rotate(var(--turn)); }
}

@keyframes float {
  from { opacity: 0.05; }
  to { translate: 23px -60px; opacity: 0.58; }
}

@keyframes meteor {
  0%, 26%, 100% { opacity: 0; transform: rotate(32deg) translateX(-180px); }
  4% { opacity: 0.55; }
  20% { opacity: 0; transform: rotate(32deg) translateX(390px); }
}

@keyframes fall {
  0% { transform: translate(-20px, -5vh) rotate(0); }
  40% { transform: translate(38px, 42vh) rotate(155deg); }
  100% { transform: translate(-15px, 104vh) rotate(420deg); }
}

@media (max-width: 640px) {
  .weather i:nth-child(even) { display: none; }
}
</style>
