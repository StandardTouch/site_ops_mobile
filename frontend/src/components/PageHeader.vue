<template>
	<div class="mb-5 flex items-center justify-between gap-3">
		<div class="flex min-w-0 items-center gap-1">
			<router-link
				v-if="back"
				:to="back"
				class="-ml-3 flex h-11 w-11 flex-shrink-0 items-center justify-center text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
				aria-label="Back"
			>
				<Icon name="chevron-left" class="h-6 w-6" />
			</router-link>
			<h2 class="truncate font-display text-[32px] font-bold leading-tight tracking-tight text-ink">{{ title }}</h2>
		</div>
		<slot name="action" />
	</div>
</template>

<script setup>
import Icon from './Icon.vue'

defineProps({
	title: { type: String, required: true },
	back: { type: String, default: '' },
})
</script>
