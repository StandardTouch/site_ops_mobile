<template>
	<button
		:type="type"
		:disabled="disabled || loading"
		class="inline-flex h-14 w-full items-center justify-center gap-2.5 rounded-lg px-5 font-body text-[17px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed"
		:class="classes"
	>
		<svg v-if="loading" class="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
			<path d="M12 3a9 9 0 1 0 9 9" />
		</svg>
		<slot />
	</button>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
	type: { type: String, default: 'button' },
	variant: { type: String, default: 'primary' }, // primary | secondary
	disabled: Boolean,
	loading: Boolean,
})

const classes = computed(() => {
	if (props.variant === 'secondary') {
		return 'border-[1.5px] border-ink bg-transparent text-ink disabled:opacity-40'
	}
	return 'bg-accent text-on-accent disabled:bg-soft disabled:text-muted'
})
</script>
