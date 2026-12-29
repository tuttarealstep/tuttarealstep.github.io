<!--
  ::painting-sketch in an article. The reader chooses some activity and sees what the
  painter could be asked for. The words come from the same code that runs every evening.
-->
<script setup lang="ts">
import { describeActivity, type GitHubEvent } from '~~/scripts/painting/activity'

const MAX_COUNT = 3

const releases = ref(1)
const merges = ref(2)
const pushes = ref(1)
const hour = ref(19)
const language = ref('Rust')

const counters = [
  { label: 'Releases', count: releases },
  { label: 'Merged pull requests', count: merges },
  { label: 'Pushes', count: pushes },
]

/** Sketch colours for the materials in activity.ts. */
const materialColors: Record<string, string> = {
  Rust: '#b4623a',
  TypeScript: '#3c78c0',
  JavaScript: '#e0ac35',
  Vue: '#4b9d69',
  Python: '#a99a5b',
}

const skies: Record<string, [string, string]> = {
  night: ['#101a3a', '#33406f'],
  morning: ['#8fc3de', '#f6dcb8'],
  afternoon: ['#5da7d6', '#cfe6ee'],
  evening: ['#4a3a72', '#ee9568'],
}

function eventsOf(type: string, count: number, action?: string): GitHubEvent[] {
  // Italy is one hour ahead of UTC on this winter day.
  const createdAt = new Date(Date.UTC(2026, 11, 21, hour.value - 1)).toISOString()
  return Array.from({ length: count }, (_, number) => ({
    id: type + number, type, public: true, created_at: createdAt, repo: { name: 'example' }, payload: { action, number },
  }))
}

const activity = computed(() => describeActivity([
  ...eventsOf('ReleaseEvent', releases.value),
  ...eventsOf('PullRequestEvent', merges.value, 'merged'),
  ...eventsOf('PushEvent', pushes.value),
], [{ language: language.value }]))

const light = computed(() => activity.value.light ?? 'afternoon')
const sky = computed(() => skies[light.value]!)
const color = computed(() => materialColors[language.value])

const shipPositions = computed(() => [430, 520, 360].slice(0, releases.value))

/** A bridge with one arch for each merged pull request. */
const bridge = computed(() => {
  const arch = 74
  const width = merges.value * arch
  const arches = Array.from({ length: merges.value }, (_, i) =>
    `M${50 + i * arch} 226 v-14 a27 30 0 0 1 54 0 v14 z`).join(' ')
  return `M30 226 V172 Q${40 + width / 2} 150 ${50 + width} 172 V226 Z ${arches}`
})
</script>

<template>
  <figure class="sketch">
    <svg
      viewBox="0 0 600 300"
      role="img"
      :aria-label="`Sketch of a ${light} scene: ${activity.elements.map(element => element.what).join(', ') || 'an empty sea'}`"
    >
      <defs>
        <linearGradient
          id="sketch-sky"
          x2="0"
          y2="1"
        >
          <stop :stop-color="sky[0]" />
          <stop
            offset="1"
            :stop-color="sky[1]"
          />
        </linearGradient>
      </defs>
      <rect
        width="600"
        height="300"
        fill="url(#sketch-sky)"
      />
      <circle
        cx="500"
        :cy="light === 'afternoon' ? 55 : light === 'night' ? 70 : 150"
        r="24"
        :fill="light === 'night' ? '#f1eedc' : '#ffe2a0'"
      />
      <path
        d="M0 205 L90 130 L165 190 L260 110 L350 195 L450 150 L600 210 V300 H0Z"
        fill="#1f2b47"
        opacity=".45"
      />
      <path
        v-for="i in pushes"
        :key="'push' + i"
        class="wind"
        :d="`M-20 ${30 + i * 30} C120 ${i * 30} 210 ${75 + i * 30} 340 ${38 + i * 30} S520 ${10 + i * 30} 620 ${45 + i * 30}`"
      />
      <rect
        y="215"
        width="600"
        height="85"
        fill="#1d4662"
      />
      <path
        d="M20 245 H190 M260 262 H470 M90 280 H300 M400 238 H560"
        stroke="#fff"
        stroke-width="2"
        opacity=".25"
      />
      <path
        v-if="merges"
        :d="bridge"
        :fill="releases ? '#8d8a86' : color"
        fill-rule="evenodd"
      />
      <g
        v-for="x in shipPositions"
        :key="x"
        class="ship"
      >
        <path
          :d="`M${x - 38} 222 h76 l-13 22 h-50 z`"
          :fill="color"
        />
        <path
          :d="`M${x} 218 V148 l34 58 z M${x - 5} 210 V160 l-25 46 z`"
          fill="#f5efe0"
        />
      </g>
    </svg>

    <div class="controls">
      <div
        v-for="{ label, count } in counters"
        :key="label"
        class="counter"
        role="group"
        :aria-label="label"
      >
        <span>{{ label }}</span>
        <button
          type="button"
          :aria-label="`Fewer: ${label}`"
          :disabled="count.value === 0"
          @click="count.value--"
        >
          -
        </button>
        <output>{{ count.value }}</output>
        <button
          type="button"
          :aria-label="`More: ${label}`"
          :disabled="count.value === MAX_COUNT"
          @click="count.value++"
        >
          +
        </button>
      </div>
      <label>
        <span>Language</span>
        <select v-model="language">
          <option
            v-for="(_, name) in materialColors"
            :key="name"
          >{{ name }}</option>
        </select>
      </label>
      <label>
        <span>Hour: {{ hour }}:00</span>
        <input
          v-model.number="hour"
          type="range"
          min="0"
          max="23"
        >
      </label>
    </div>

    <dl aria-live="polite">
      <div
        v-for="element in activity.elements"
        :key="element.what"
      >
        <dt>{{ element.what }}</dt>
        <dd>{{ element.idea }}, for example {{ element.subjects[0] }}</dd>
      </div>
      <div>
        <dt>{{ language }}</dt>
        <dd>{{ activity.material }}</dd>
      </div>
      <div v-if="activity.light">
        <dt>{{ hour }}:00</dt>
        <dd>{{ activity.light }} light</dd>
      </div>
    </dl>
  </figure>
</template>

<style scoped>
.sketch { font-size: 15px; }

svg {
  display: block;
  width: 100%;
  border-radius: 2px;
}

.wind {
  fill: none;
  stroke: #fff;
  stroke-width: 3;
  stroke-linecap: round;
  opacity: 0.6;
}

.controls {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 28px;
  padding: 18px 0;
  border-bottom: 1px solid var(--color-line);
}

.counter,
label {
  display: flex;
  align-items: center;
  gap: 8px;
}

output {
  min-width: 1ch;
  text-align: center;
}

button,
select {
  min-width: 34px;
  height: 34px;
  border: 1px solid var(--color-line);
  border-radius: 4px;
  background: var(--color-paper);
}

select { padding-inline: 8px; }
button { cursor: pointer; }

button:disabled {
  opacity: 0.35;
  cursor: default;
}

input { accent-color: var(--color-accent); }

dl > div {
  display: grid;
  grid-template-columns: minmax(130px, 30%) 1fr;
  gap: 16px;
  padding: 10px 0;
  border-bottom: 1px solid var(--color-line);
}

dt { font-weight: 700; }

@media (prefers-reduced-motion: no-preference) {
  .ship { animation: float 4s ease-in-out infinite alternate; }

  .wind {
    stroke-dasharray: 160 60;
    animation: blow 6s linear infinite;
  }
}

@keyframes float {
  to { transform: translateY(5px); }
}

@keyframes blow {
  to { stroke-dashoffset: -220; }
}
</style>
