<template>
	<button
		:type="type"
		:disabled="disabled || loading"
		class="inline-flex items-center justify-center gap-2 rounded-lg font-body font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:opacity-50"
		:class="[sizeClasses, variantClasses]"
	>
		<svg
			v-if="loading"
			class="h-4 w-4 animate-spin"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2.5"
			stroke-linecap="round"
		>
			<path d="M12 3a9 9 0 1 0 9 9" />
		</svg>
		<slot />
	</button>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
	type: { type: String, default: 'button' },
	variant: { type: String, default: 'primary' }, // primary | secondary | danger | ghost
	size: { type: String, default: 'md' }, // sm | md | lg
	disabled: Boolean,
	loading: Boolean,
	block: Boolean,
})

const sizeClasses = computed(() => {
	const sizes = {
		sm: 'min-h-11 px-4 text-[15px]',
		md: 'h-12 px-5 text-base',
		lg: 'h-14 px-5 text-[17px]',
	}
	return [sizes[props.size], props.block ? 'w-full' : '']
})

const variantClasses = computed(() => {
	const variants = {
		primary: 'bg-accent text-on-accent',
		secondary: 'border-[1.5px] border-ink bg-transparent text-ink',
		danger: 'bg-danger text-white',
		ghost: 'text-muted hover:bg-soft',
	}
	return variants[props.variant]
})
</script>
