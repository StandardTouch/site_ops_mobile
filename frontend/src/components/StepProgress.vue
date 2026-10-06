<template>
	<div>
		<div class="flex gap-1.5" role="progressbar" :aria-valuemin="1" :aria-valuemax="total" :aria-valuenow="current + 1">
			<div
				v-for="i in total"
				:key="i"
				class="h-1 flex-1 rounded-sm transition-colors"
				:class="i - 1 <= current ? 'bg-accent' : 'bg-line'"
			/>
		</div>
		<p v-if="label" class="mt-3 font-mono text-xs uppercase tracking-[0.14em] text-muted">{{ label }}</p>
	</div>
</template>

<script setup>
defineProps({
	total: { type: Number, required: true },
	current: { type: Number, required: true }, // zero-based
	label: { type: String, default: '' },
})
</script>
