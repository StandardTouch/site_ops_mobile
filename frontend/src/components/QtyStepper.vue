<template>
	<div>
		<div class="flex items-center gap-4">
			<button
				type="button"
				class="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-lg border-[1.5px] border-line-strong text-ink disabled:opacity-40"
				aria-label="Less"
				:disabled="modelValue <= min"
				@click="set(modelValue - step)"
			>
				<Icon name="minus" class="h-5 w-5" />
			</button>
			<input
				:value="modelValue"
				type="number"
				inputmode="decimal"
				:min="min"
				:step="step"
				aria-label="Quantity"
				class="min-w-0 flex-1 border-0 bg-transparent text-center font-display text-6xl font-bold leading-none tracking-tight text-ink focus:outline-none"
				@input="onInput"
			/>
			<button
				type="button"
				class="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-lg border-[1.5px] border-line-strong text-ink"
				aria-label="More"
				@click="set(modelValue + step)"
			>
				<Icon name="plus" class="h-5 w-5" />
			</button>
		</div>
		<div v-if="bumps.length" class="mt-4 flex justify-center gap-2">
			<button
				v-for="n in bumps"
				:key="n"
				type="button"
				class="h-11 rounded-full border border-line-strong px-[18px] text-[15px] text-ink"
				@click="set(modelValue + n)"
			>
				+{{ n }}
			</button>
		</div>
	</div>
</template>

<script setup>
import Icon from './Icon.vue'

const props = defineProps({
	modelValue: { type: Number, default: 1 },
	min: { type: Number, default: 1 },
	step: { type: Number, default: 1 },
	bumps: { type: Array, default: () => [5, 10, 50] },
})
const emit = defineEmits(['update:modelValue'])

function set(v) {
	emit('update:modelValue', Math.max(props.min, Math.round(v * 100) / 100))
}
function onInput(e) {
	const v = parseFloat(e.target.value)
	if (Number.isFinite(v) && v > 0) emit('update:modelValue', v)
}
</script>
