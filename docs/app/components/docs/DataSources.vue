<script setup lang="ts">
const props = defineProps<{
  sources?: string[]
}>()

interface Segment {
  text: string
  href?: string
}

function parseSource(source: string): Segment[] {
  const segments: Segment[] = []
  let last = 0
  for (const match of source.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)) {
    const index = match.index ?? 0
    if (index > last) segments.push({ text: source.slice(last, index) })
    segments.push({ text: match[1]!, href: match[2] })
    last = index + match[0].length
  }
  if (last < source.length) segments.push({ text: source.slice(last) })
  return segments
}

const parsed = computed(() =>
  (props.sources ?? []).map(source => ({
    key: source,
    segments: parseSource(source),
  })),
)
</script>

<template>
  <div v-if="parsed.length">
    <h5 class="text-sm font-semibold mb-2">Fuentes de datos</h5>
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <div
        v-for="source in parsed"
        :key="source.key"
        class="flex items-center gap-2"
      >
        <span class="text-gray-400">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path
              d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"
            />
            <path
              d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"
            />
          </svg>
        </span>
        <span>
          <template v-for="(segment, index) in source.segments" :key="index">
            <a
              v-if="segment.href"
              :href="segment.href"
              target="_blank"
              rel="noopener noreferrer"
              class="underline"
              >{{ segment.text }}</a
            >
            <template v-else>{{ segment.text }}</template>
          </template>
        </span>
      </div>
    </div>
  </div>
</template>
