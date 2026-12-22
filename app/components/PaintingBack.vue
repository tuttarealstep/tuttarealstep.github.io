<script setup lang="ts">
import type { Painting } from '~/data/paintings'

defineProps<{ painting: Painting }>()
</script>

<template>
  <!-- Linen, wood and paper keep their colours in the dark theme too. -->
  <div
    data-painting-back
    class="linen grid place-items-center overflow-hidden text-ink"
  >
    <!-- The canvas folds over the wooden bars and is stapled to them. -->
    <div
      class="absolute inset-0"
      aria-hidden="true"
    >
      <i class="hollow" />
      <i class="bar middle" />
      <i class="bar top" />
      <i class="bar bottom" />
      <i class="bar left" />
      <i class="bar right" />
      <div class="fold">
        <i />
      </div>
      <i class="staples" />
      <svg
        width="0"
        height="0"
      >
        <filter id="frayed">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.018"
            numOctaves="2"
            seed="4"
          />
          <feDisplacementMap
            in="SourceGraphic"
            scale="11"
          />
        </filter>
      </svg>
    </div>

    <div
      data-painting-label
      class="paper relative cursor-auto max-h-[92%] w-[min(84%,460px)] -rotate-[1.2deg] overflow-y-auto px-5 py-4 text-left md:px-8 md:py-7"
    >
      <PaintingLabel :painting="painting" />
      <p class="mt-3 text-sm leading-normal md:mt-5 md:text-[15px] md:leading-relaxed">
        {{ painting.note }}
      </p>
      <template v-if="painting.inspiration?.length">
        <p class="mt-3 border-t border-ink/20 pt-3 font-mono text-[11px] text-ink/70 md:mt-5 md:pt-4">
          Painted from
        </p>
        <p class="mt-1 font-mono text-xs leading-relaxed">
          {{ painting.inspiration.join(' · ') }}
        </p>
      </template>
    </div>
  </div>
</template>

<style scoped>
.linen {
  --color-ink: #161615;
  --bar: clamp(26px, 5vw, 62px);
  --fold: calc(var(--bar) * 0.46);
  background:
    radial-gradient(circle at 30% 20%, #fff2, transparent 55%, #2a1b0833),
    url("~/assets/painting/linen.webp") 0 0 / 320px;
}

.linen i {
  position: absolute;
}

/* The shadow of the bars on the canvas. */
.hollow {
  inset: var(--bar);
  box-shadow: inset 5px 9px 16px -2px #1f1303b3, inset -2px -2px 9px #1f130380;
}

/* Four bars cut at 45 degrees, each catching the light from its own side. */
.bar {
  --light: linear-gradient(#fff3, transparent 14%, transparent 80%, #0003);
  background: var(--light), url("~/assets/painting/pine.webp") 0 0 / 760px;
}

.top, .bottom { inset-inline: 0; height: var(--bar); }
.top { top: 0; clip-path: polygon(0 0, 100% 0, calc(100% - var(--bar)) 100%, var(--bar) 100%); }

.bottom {
  bottom: 0;
  background-position: 0 0, 310px 38px;
  clip-path: polygon(var(--bar) 0, calc(100% - var(--bar)) 0, 100% 100%, 0 100%);
  filter: brightness(0.95);
}

.left, .right, .middle {
  --light: linear-gradient(90deg, #fff3, transparent 14%, transparent 80%, #0003);
  inset-block: 0;
  width: var(--bar);
  background-image: var(--light), url("~/assets/painting/pine-vertical.webp");
  background-size: auto, auto 760px;
}

.left { left: 0; clip-path: polygon(0 0, 100% var(--bar), 100% calc(100% - var(--bar)), 0 100%); filter: brightness(0.9); }

.right {
  right: 0;
  background-position: 0 0, 40px 260px;
  clip-path: polygon(0 var(--bar), 100% 0, 100% 100%, 0 calc(100% - var(--bar)));
  filter: brightness(0.86);
}

.middle {
  left: calc(50% - var(--bar) / 2);
  background-position: 0 0, 24px 120px;
  box-shadow: 7px 3px 13px -1px #1f130399, -1px 0 4px #1f130366;
}

.fold {
  position: absolute;
  inset: 0;
  filter: url(#frayed) drop-shadow(0 1px 1px #1f1303b3) drop-shadow(1px 2px 3px #1f130380);
}

/* A strip of canvas along the edges, with a corner tucked under the other. */
.fold i {
  --corner: calc(var(--fold) + 12px);
  --crease: transparent 48%, #1f1303a6 50%, #fff3 53%, transparent 62%;
  inset: -12px;
  padding: var(--corner);
  background:
    linear-gradient(45deg, var(--crease)) 0 0 / var(--corner) var(--corner) no-repeat border-box,
    linear-gradient(-45deg, var(--crease)) 100% 0 / var(--corner) var(--corner) no-repeat border-box,
    linear-gradient(135deg, var(--crease)) 0 100% / var(--corner) var(--corner) no-repeat border-box,
    linear-gradient(-135deg, var(--crease)) 100% 100% / var(--corner) var(--corner) no-repeat border-box,
    linear-gradient(#fff2, #0000 30%),
    url("~/assets/painting/linen.webp") 70px 40px / 320px;
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
}

.staples {
  --metal: #c9c5bc 43%, #f4f2ec 50%, #c9c5bc;
  --gap: 88px;
  inset: calc(var(--fold) / 2);
  background:
    linear-gradient(90deg, transparent 43%, var(--metal) 57%, transparent 57%) 0 0 / var(--gap) 2px round no-repeat,
    linear-gradient(90deg, transparent 43%, var(--metal) 57%, transparent 57%) 0 100% / var(--gap) 2px round no-repeat,
    linear-gradient(transparent 43%, var(--metal) 57%, transparent 57%) 0 0 / 2px var(--gap) no-repeat round,
    linear-gradient(transparent 43%, var(--metal) 57%, transparent 57%) 100% 0 / 2px var(--gap) no-repeat round;
  filter: drop-shadow(1px 1px 0.5px #1f1303cc);
}

.paper {
  background:
    linear-gradient(155deg, #fffdf580, transparent 45%, #b89f6b40),
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.7' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .4 0 0 0 0 .3 0 0 0 0 .15 0 0 0 .28 0'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)'/%3E%3C/svg%3E"),
    #f7f0de;
  box-shadow: 0 1px 1px #1f130380, 2px 4px 6px -1px #1f130373, 6px 16px 26px -10px #1f1303b3;
}
</style>
