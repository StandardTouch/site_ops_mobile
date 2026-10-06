<template>
	<button
		type="button"
		class="flex min-h-14 w-full items-center gap-3.5 rounded-lg border-[1.5px] py-0 pl-2.5 pr-4 text-left font-body text-lg text-ink transition-colors hover:border-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
		:class="selected ? 'border-accent bg-selected' : 'border-line-strong bg-transparent'"
		:aria-pressed="selected"
	>
		<span
			v-if="letter"
			class="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded border border-line-strong font-mono text-xs text-muted"
		>
			{{ letter }}
		</span>
		<span class="flex-1">{{ label }}</span>
		<span v-if="hint" class="text-sm text-muted">{{ hint }}</span>
	</button>
</template>

<script setup>
defineProps({
	label: { type: String, required: true },
	letter: { type: String, default: '' },
	hint: { type: String, default: '' },
	selected: Boolean,
})
</script>
