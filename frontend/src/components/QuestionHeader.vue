<template>
	<div class="mb-6">
		<p v-if="number" class="mb-3.5 font-mono text-sm text-accent-ink">{{ number }} &rarr;</p>
		<h1 class="font-display text-4xl font-bold leading-[1.06] tracking-tight text-ink">{{ title }}</h1>
		<p v-if="helper" class="mt-2.5 text-base text-muted">{{ helper }}</p>
	</div>
</template>

<script setup>
defineProps({
	number: { type: String, default: '' },
	title: { type: String, required: true },
	helper: { type: String, default: '' },
})
</script>
