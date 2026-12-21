<script setup lang="ts">
import { useMonitor } from './monitor'
import { duration } from './evolution'

const { evolution: stats, speed, selected, sample } = useMonitor()

const traits = [
  'Curiosity',
  'Timidity',
  'Sociality',
  'Sight',
  'Agility',
  'Speed',
]

const history = computed(() => stats.value?.history ?? [])
const latest = computed(() => history.value.at(-1))

const percent = (value: number) => (100 * value).toFixed(1) + '%'

/** X coordinate of a generation inside the 400-wide plot. */
const horizontal = (index: number) => 5 + (390 * index) / Math.max(1, history.value.length - 1)

const metrics = ['mean', 'best'] as const

function line(key: (typeof metrics)[number]) {
  return history.value
    .map((row, index) => horizontal(index) + ',' + (89 - 84 * row[key]))
    .join(' ')
}
</script>

<template>
  <div
    v-if="stats"
    class="evo"
  >
    <div class="heading">
      <strong>Generation {{ Math.floor(stats.steps / duration) + 1 }}</strong>
      <div
        role="group"
        aria-label="Simulation speed"
      >
        <button
          v-for="n in [1, 5, 20]"
          :key="n"
          :aria-pressed="speed === n"
          @click="speed = n"
        >
          x{{ n }}
        </button>
      </div>
    </div>
    <progress
      :value="stats.steps % duration"
      :max="duration"
      aria-label="Generation progress"
    />
    <div class="summary">
      <span>{{ stats.steps % duration }} / 3,000 steps</span><span>{{ stats.mutations }} mutations · 30 fish</span>
    </div>
    <div
      v-if="latest"
      class="plot"
    >
      <div class="summary">
        <span>Generation {{ latest.generation }} · Visible school</span><span class="best">Best {{ percent(latest.best) }}</span><span>Mean {{ percent(latest.mean) }}</span>
      </div>
      <svg
        viewBox="0 0 400 94"
        role="img"
        aria-label="Best and mean fitness by completed generation"
      >
        <path
          d="M5 5H395M5 47H395M5 89H395"
          stroke="var(--color-line)"
        />
        <g
          v-for="key in metrics"
          :key="key"
          :class="key"
        >
          <polyline
            :points="line(key)"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          />
          <circle
            v-for="(row, index) in history"
            :key="index"
            :cx="horizontal(index)"
            :cy="89 - 84 * row[key]"
            r="2.5"
            fill="currentColor"
          >
            <title>
              Gen {{ row.generation }} · {{ key }} {{ percent(row[key]) }}
            </title>
          </circle>
        </g>
      </svg>
    </div>
    <div
      v-else
      class="hint"
    >
      The first fitness chart appears at 3,000 steps. Choose x20 to reach it
      faster.
    </div>
    <template v-if="selected >= 0 && sample?.genes">
      <div class="summary">
        <strong>DNA · #{{ sample.id }}</strong><span>{{ sample.changes }} mutations at birth</span>
      </div>
      <div class="traits">
        <div
          v-for="(trait, index) in traits"
          :key="trait"
        >
          {{ trait }}
          <b>{{
            index === 3
              ? sample.range + " px"
              : Math.round((sample.genes[index] ?? 0) * 100) + "%"
          }}</b>
          <div class="track">
            <div :style="{ width: percent(sample.genes[index] ?? 0) }" />
          </div>
        </div>
      </div>
      <div
        v-if="sample.parents?.length"
        class="tree"
      >
        <div
          v-for="(parent, index) in sample.parents"
          :key="parent"
        >
          <span>{{
            sample.ancestry?.[index]?.map((id) => "#" + id).join(" + ") || "Founder"
          }}</span><br>↓ #{{ parent }}
        </div>
        <strong>↘ &nbsp; #{{ sample.id }} &nbsp; ↙</strong>
      </div>
      <div
        v-else
        class="hint"
      >
        Founder · No parents in this population.
      </div>
    </template>
  </div>
</template>

<style scoped>
.evo {
  margin-top: 20px;
  padding: 18px 0;
  border-block: 1px solid var(--color-line);
  font-size: 13px;
}
.heading,
.summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.heading strong {
  font-size: 19px;
  letter-spacing: -0.04em;
}
button {
  border: none;
  background: none;
  color: inherit;
  padding: 8px;
  cursor: pointer;
  font: inherit;
  border-radius: 4px;
}
button[aria-pressed="true"] {
  color: var(--color-paper);
  background: var(--color-accent);
}
progress {
  width: 100%;
  height: 7px;
  accent-color: var(--color-accent);
  margin: 12px 0;
}
.summary,
.tree {
  font:
    12px "IBM Plex Mono",
    monospace;
}
.plot,
.hint {
  margin: 18px 0;
  line-height: 1.55;
}
.plot svg {
  display: block;
  width: 100%;
  margin-top: 10px;
}
.best {
  color: var(--color-accent);
}
.traits,
.tree {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px 22px;
  margin-top: 14px;
}
.traits b {
  float: right;
}
.track {
  background: var(--color-line);
  margin-top: 6px;
}
.track div {
  height: 3px;
  background: var(--color-accent);
}
.tree {
  grid-template-columns: 1fr 1fr;
  text-align: center;
  line-height: 1.6;
}
.tree strong {
  grid-column: 1/-1;
  color: var(--color-accent);
}
.hint:last-child {
  margin-bottom: 0;
}
@media (max-width: 600px) {
  .traits {
    grid-template-columns: 1fr 1fr;
  }
  .summary {
    font-size: 11px;
  }
}
</style>
