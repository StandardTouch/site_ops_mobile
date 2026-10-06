<template>
	<div>
		<button
			v-if="!open"
			type="button"
			class="flex min-h-14 w-full items-center gap-3.5 rounded-lg border-[1.5px] border-dashed border-line-strong pl-2.5 pr-4 text-left text-base text-muted"
			@click="open = true"
		>
			<span class="flex h-7 w-7 items-center justify-center"><Icon name="plus" class="h-4 w-4" /></span>
			{{ label }}
		</button>
		<div v-else class="rounded-lg border-[1.5px] border-line-strong p-3.5">
			<FlowInput v-model="value" :placeholder="placeholder" :error="error" />
			<div class="mt-3 flex gap-2">
				<BigButton class="!h-12 flex-1 !text-base" :disabled="!value.trim()" :loading="busy" @click="create">Add</BigButton>
				<BigButton variant="secondary" class="!h-12 !w-auto !text-base" @click="cancel">Cancel</BigButton>
			</div>
		</div>
	</div>
</template>

<script setup>
import { ref } from 'vue'
import { insertDoc } from '../utils/frappeApi'
import BigButton from './BigButton.vue'
import FlowInput from './FlowInput.vue'
import Icon from './Icon.vue'

const props = defineProps({
	label: { type: String, required: true },
	placeholder: { type: String, default: '' },
	doctype: { type: String, required: true },
	nameField: { type: String, required: true },
	extraFields: { type: Object, default: () => ({}) },
})
const emit = defineEmits(['created'])

const open = ref(false)
const value = ref('')
const busy = ref(false)
const error = ref('')

function cancel() {
	open.value = false
	value.value = ''
	error.value = ''
}

async function create() {
	error.value = ''
	busy.value = true
	try {
		const doc = await insertDoc({
			doctype: props.doctype,
			[props.nameField]: value.value.trim(),
			...props.extraFields,
		})
		emit('created', doc)
		cancel()
	} catch (e) {
		error.value = e.messages?.[0] || e.message || 'Could not create it.'
	} finally {
		busy.value = false
	}
}
</script>
