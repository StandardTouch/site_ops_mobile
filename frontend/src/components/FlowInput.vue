<template>
	<div>
		<input
			:value="modelValue"
			:type="type"
			:placeholder="placeholder"
			:aria-label="label || placeholder"
			class="w-full rounded-none border-0 border-b-2 bg-transparent pb-3 pt-2 text-ink placeholder:text-muted focus:border-accent focus:outline-none"
			:class="[large ? 'font-display text-3xl font-medium' : 'font-body text-lg', error ? 'border-danger' : 'border-line-strong']"
			@input="$emit('update:modelValue', $event.target.value)"
		/>
		<p v-if="error" class="mt-1.5 text-sm text-danger">{{ error }}</p>
	</div>
</template>

<script setup>
defineProps({
	modelValue: { type: String, default: '' },
	type: { type: String, default: 'text' },
	placeholder: { type: String, default: '' },
	label: { type: String, default: '' },
	error: { type: String, default: '' },
	large: Boolean,
})
defineEmits(['update:modelValue'])
</script>
