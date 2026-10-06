<template>
	<div class="px-1 py-14">
		<p class="font-display text-3xl font-bold leading-tight tracking-tight text-ink">{{ title }}</p>
		<p v-if="subtitle" class="mt-2 text-[17px] text-muted">{{ subtitle }}</p>
		<div v-if="$slots.default" class="mt-5">
			<slot />
		</div>
	</div>
</template>

<script setup>
defineProps({
	icon: { type: String, default: 'inbox' },
	title: { type: String, required: true },
	subtitle: { type: String, default: '' },
})
</script>
